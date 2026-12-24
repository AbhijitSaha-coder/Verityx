import { env } from '../../config/env.js';

const LOCAL_REFERENCE_RULES = [
  {
    keywords: ['soup', 'indigestion'],
    verdict: 'false',
    summary:
      'Local evidence check: No clinical evidence supports curing indigestion with viral soup recipes; strong ingredients may worsen reflux or irritation.',
    citations: [
      {
        url: 'https://www.nhs.uk/conditions/indigestion/',
        title: 'NHS — Indigestion guidance',
        sourceTier: 'medical_authority',
        excerpt:
          'Indigestion management relies on dietary triggers and evidence-based treatment.',
      },
    ],
  },
  {
    keywords: ['handwashing', 'infection'],
    verdict: 'verified',
    summary:
      'Local evidence check: Regular handwashing with soap and water is well established to reduce the spread of common infections.',
    citations: [
      {
        url: 'https://www.cdc.gov/clean-hands/about/index.html',
        title: 'CDC — About Handwashing',
        sourceTier: 'public_health_authority',
        excerpt: 'Keeping hands clean helps prevent the spread of germs.',
      },
    ],
  },
];

const HEALTH_KEYWORDS = [
  'health',
  'cure',
  'indigestion',
  'stomach',
  'vitamin',
  'disease',
  'vaccine',
  'remedy',
  'pain',
  'infection',
  'cancer',
  'diabetes',
  'sleep',
  'diet',
  'medicine',
  'symptom',
  'blood',
  'heart',
  'fever',
  'flu',
];

const USER_AGENT = 'VerityxLocalDev/0.1 (privacy-first claim verification)';
const FETCH_TIMEOUT_MS = 6000;

function stripHtml(text) {
  return typeof text === 'string'
    ? text
        .replace(/<[^>]+>/g, '')
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ')
        .trim()
    : '';
}

function isHealthClaim(lowerText) {
  return HEALTH_KEYWORDS.some((kw) => lowerText.includes(kw));
}

async function fetchJsonWithTimeout(fetchImpl, url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      return null;
    }
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function searchWikipedia(fetchImpl, query) {
  const url =
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=3&format=json&utf8=1&srsearch=` +
    encodeURIComponent(query);
  const data = await fetchJsonWithTimeout(fetchImpl, url);
  const results = data?.query?.search;
  if (!Array.isArray(results)) {
    return [];
  }
  return results.map((item) => ({
    url: `https://en.wikipedia.org/wiki/${encodeURIComponent(
      item.title.replace(/ /g, '_')
    )}`,
    title: `Wikipedia — ${item.title}`,
    sourceTier: 'encyclopedia',
    excerpt: stripHtml(item.snippet),
  }));
}

async function searchPubMed(fetchImpl, query) {
  const searchUrl =
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=2&term=` +
    encodeURIComponent(query);
  const searchData = await fetchJsonWithTimeout(fetchImpl, searchUrl);
  const ids = searchData?.esearchresult?.idlist;
  if (!Array.isArray(ids) || ids.length === 0) {
    return [];
  }

  const summaryUrl =
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=` +
    encodeURIComponent(ids.join(','));
  const summaryData = await fetchJsonWithTimeout(fetchImpl, summaryUrl);
  const resultMap = summaryData?.result;
  if (!resultMap) {
    return [];
  }

  return ids
    .map((id) => resultMap[id])
    .filter(Boolean)
    .map((paper) => ({
      url: `https://pubmed.ncbi.nlm.nih.gov/${paper.uid}/`,
      title: `PubMed — ${paper.title || `PMID ${paper.uid}`}`,
      sourceTier: 'peer_reviewed_literature',
      excerpt: [paper.fulljournalname, paper.pubdate]
        .filter(Boolean)
        .join(' · '),
    }));
}

async function synthesizeWithGemini({
  fetchImpl,
  apiKey,
  model,
  normalizedText,
  citations,
}) {
  if (!apiKey || citations.length === 0) {
    return null;
  }

  const evidenceBlock = citations
    .map(
      (c, i) =>
        `[${i}] ${c.title} (${c.sourceTier})\nURL: ${c.url}\nExcerpt: ${c.excerpt || 'N/A'}`
    )
    .join('\n\n');

  const prompt = [
    'You are a strict fact-checking assistant for Verityx.',
    'Evaluate ONLY the claim below against ONLY the provided evidence.',
    'Never guess or claim certainty when evidence is weak, indirect, or missing.',
    'Respond with pure JSON matching: {"verdict":"verified"|"uncertain"|"false","summary":"1-2 concise neutral sentences","usedIndices":[0]}',
    `Claim: ${normalizedText}`,
    `Evidence:\n${evidenceBlock}`,
  ].join('\n\n');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const data = await fetchJsonWithTimeout(fetchImpl, endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawText);
    const verdict = ['verified', 'uncertain', 'false'].includes(parsed?.verdict)
      ? parsed.verdict
      : 'uncertain';
    const indices = Array.isArray(parsed?.usedIndices)
      ? parsed.usedIndices.filter(
          (idx) => Number.isInteger(idx) && idx >= 0 && idx < citations.length
        )
      : [];
    const usedCitations =
      indices.length > 0 ? indices.map((i) => citations[i]) : citations;
    const summary =
      typeof parsed?.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : null;

    if (
      (verdict === 'verified' || verdict === 'false') &&
      indices.length === 0
    ) {
      return {
        verdict: 'uncertain',
        summary:
          summary ||
          'LLM verdict lacked specific citation grounding; downgraded to Uncertain.',
        citations,
      };
    }

    return { verdict, summary, citations: usedCitations };
  } catch {
    return null;
  }
}

/**
 * Hybrid privacy-first verifier (D01, D05):
 * 1. Strips all user identity—uses ONLY `normalizedText`.
 * 2. Retrieves live public evidence from Wikipedia (+ PubMed for health claims).
 * 3. If GEMINI_API_KEY is configured, synthesizes a grounded verdict strictly from retrieved citations.
 * 4. Otherwise keeps verdict as `uncertain` with real clickable evidence attached so nothing is fabricated.
 */
export function createHybridVerifier({
  fetchImpl = globalThis.fetch,
  geminiApiKey = env.geminiApiKey,
  geminiModel = env.geminiModel,
} = {}) {
  return {
    async verifyClaim(payload) {
      const normalizedText =
        typeof payload?.normalizedText === 'string'
          ? payload.normalizedText
          : '';
      if (!normalizedText) {
        throw new Error('Claim text is required for verification.');
      }

      const lower = normalizedText.toLowerCase();
      const matchedRule = LOCAL_REFERENCE_RULES.find((rule) =>
        rule.keywords.every((kw) => lower.includes(kw))
      );
      if (matchedRule) {
        return {
          verdict: matchedRule.verdict,
          summary: matchedRule.summary,
          citations: matchedRule.citations,
        };
      }

      // 1. Live identity-stripped retrieval
      const [wikiCitations, pubmedCitations] = await Promise.all([
        searchWikipedia(fetchImpl, normalizedText),
        isHealthClaim(lower)
          ? searchPubMed(fetchImpl, normalizedText)
          : Promise.resolve([]),
      ]);
      const citations = [...pubmedCitations, ...wikiCitations];

      // 2. Optional grounded LLM synthesis over retrieved citations
      if (geminiApiKey && citations.length > 0) {
        const synthesized = await synthesizeWithGemini({
          fetchImpl,
          apiKey: geminiApiKey,
          model: geminiModel,
          normalizedText,
          citations,
        });
        if (synthesized) {
          return synthesized;
        }
      }

      if (citations.length > 0) {
        return {
          verdict: 'uncertain',
          summary: geminiApiKey
            ? 'Retrieved live sources, but automated verdict synthesis was unavailable. Review the citations below or wait for human review.'
            : 'Retrieved live evidence sources below (no LLM API key configured for automated verdict synthesis). Marked Uncertain and routed to human review.',
          citations,
        };
      }

      return {
        verdict: 'uncertain',
        summary:
          'No matching public sources were found. This claim has been routed to the anonymized human review queue.',
        citations: [],
      };
    },
  };
}

export function createDefaultVerifier() {
  return createHybridVerifier();
}
