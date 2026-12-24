/**
 * Default pluggable verifier (D01, D05).
 * Receives ONLY normalized, identity-stripped claim text—never userId or session metadata.
 * When no external LLM/search provider is configured, safely returns `uncertain`
 * rather than fabricating a definite `verified` or `false` verdict (NFR-07).
 */
export function createDefaultVerifier() {
  return {
    async verifyClaim({ normalizedText }) {
      if (!normalizedText) {
        throw new Error('Claim text is required for verification.');
      }
      return {
        verdict: 'uncertain',
        summary:
          'Automated verification provider is not configured yet. This claim has been recorded as Uncertain for review.',
        citations: [],
      };
    },
  };
}
