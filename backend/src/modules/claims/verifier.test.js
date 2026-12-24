import assert from 'node:assert/strict';
import test from 'node:test';
import { createHybridVerifier } from './verifier.js';

test('hybrid verifier retrieves Wikipedia citations without LLM key and stays uncertain', async () => {
  const fetchMock = async (url) => {
    if (url.includes('wikipedia.org')) {
      return {
        ok: true,
        json: async () => ({
          query: {
            search: [
              {
                title: 'Solar eclipse',
                snippet:
                  'A <span>solar eclipse</span> occurs when the Moon passes between Earth and the Sun.',
              },
            ],
          },
        }),
      };
    }
    return { ok: false };
  };

  const verifier = createHybridVerifier({
    fetchImpl: fetchMock,
    geminiApiKey: '',
  });
  const result = await verifier.verifyClaim({
    normalizedText: 'solar eclipse earth moon',
  });

  assert.equal(result.verdict, 'uncertain');
  assert.equal(result.citations.length, 1);
  assert.equal(result.citations[0].title, 'Wikipedia — Solar eclipse');
  assert.equal(
    result.citations[0].excerpt,
    'A solar eclipse occurs when the Moon passes between Earth and the Sun.'
  );
});

test('hybrid verifier uses Gemini synthesis when API key is configured and grounded', async () => {
  const fetchMock = async (url) => {
    if (url.includes('wikipedia.org')) {
      return {
        ok: true,
        json: async () => ({
          query: {
            search: [
              {
                title: 'Earth',
                snippet: 'Earth orbits the Sun.',
              },
            ],
          },
        }),
      };
    }
    if (url.includes('eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch')) {
      return {
        ok: true,
        json: async () => ({ esearchresult: { idlist: ['12345'] } }),
      };
    }
    if (url.includes('eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary')) {
      return {
        ok: true,
        json: async () => ({
          result: {
            12345: {
              uid: '12345',
              title: 'Vitamin D clinical review',
              fulljournalname: 'Medical Journal',
              pubdate: '2025',
            },
          },
        }),
      };
    }
    if (url.includes('generativelanguage.googleapis.com')) {
      return {
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      verdict: 'verified',
                      summary: 'Supported by peer-reviewed clinical review.',
                      usedIndices: [0],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      };
    }
    return { ok: false };
  };

  const verifier = createHybridVerifier({
    fetchImpl: fetchMock,
    geminiApiKey: 'test-key',
    geminiModel: 'gemini-2.5-flash',
  });
  const result = await verifier.verifyClaim({
    normalizedText: 'vitamin D health deficiency review',
  });

  assert.equal(result.verdict, 'verified');
  assert.equal(result.citations.length, 1);
  assert.equal(result.citations[0].sourceTier, 'peer_reviewed_literature');
});

test('hybrid verifier downgrades ungrounded Gemini verdict to uncertain', async () => {
  const fetchMock = async (url) => {
    if (url.includes('wikipedia.org')) {
      return {
        ok: true,
        json: async () => ({
          query: {
            search: [{ title: 'Tea', snippet: 'Tea is a beverage.' }],
          },
        }),
      };
    }
    if (url.includes('generativelanguage.googleapis.com')) {
      return {
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      verdict: 'false',
                      summary: 'No citation index provided.',
                      usedIndices: [],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      };
    }
    return { ok: false };
  };

  const verifier = createHybridVerifier({
    fetchImpl: fetchMock,
    geminiApiKey: 'test-key',
  });
  const result = await verifier.verifyClaim({
    normalizedText: 'purple tea folklore',
  });

  assert.equal(result.verdict, 'uncertain');
  assert.equal(result.citations.length, 1);
});
