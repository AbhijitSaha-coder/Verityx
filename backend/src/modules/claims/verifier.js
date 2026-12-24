/**
 * Local pluggable verifier (D01, D05).
 * Receives ONLY normalized, identity-stripped claim text—never userId or session metadata.
 *
 * Uses a small curated local reference list for end-to-end local validation without
 * requiring paid external API keys yet. Any unrecognized or inconclusive claim safely
 * returns `uncertain` so it routes to the anonymized human review queue (FR-07).
 */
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

export function createDefaultVerifier() {
  return {
    async verifyClaim(payload) {
      // Defensive identity-strip check: only normalizedText is used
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

      return {
        verdict: 'uncertain',
        summary:
          'Evidence is inconclusive in the local verifier. This claim has been routed to the anonymized human review queue.',
        citations: [],
      };
    },
  };
}
