import crypto from 'node:crypto';
import { hashClaimText, normalizeClaimText } from './claimText.js';
import { createDefaultVerifier } from './verifier.js';

const MIN_CLAIM_LENGTH = 5;
const MAX_CLAIM_LENGTH = 1000;
const VALID_VERDICTS = new Set(['verified', 'uncertain', 'false', 'pending']);

export class ClaimError extends Error {
  constructor(status, message, fieldErrors = undefined) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function createClaimsService({
  claimsRepo,
  verifier = createDefaultVerifier(),
}) {
  return {
    async submitClaim({ userId, claimText, requestId, attachmentRef }) {
      const normalizedText = normalizeClaimText(claimText);
      const fieldErrors = {};

      if (!normalizedText) {
        fieldErrors.claimText = 'Enter a claim or link to verify.';
      } else if (normalizedText.length < MIN_CLAIM_LENGTH) {
        fieldErrors.claimText = `Claim must be at least ${MIN_CLAIM_LENGTH} characters.`;
      } else if (normalizedText.length > MAX_CLAIM_LENGTH) {
        fieldErrors.claimText = `Claim must be ${MAX_CLAIM_LENGTH} characters or fewer.`;
      }

      if (Object.keys(fieldErrors).length > 0) {
        throw new ClaimError(
          400,
          'Please fix the highlighted fields.',
          fieldErrors
        );
      }

      const stableRequestId =
        typeof requestId === 'string' && requestId.trim()
          ? requestId.trim()
          : crypto.randomUUID();

      // 1. Idempotency check: return existing submission for repeated requestId
      const existingSubmission = await claimsRepo.findSubmissionByRequestId(
        userId,
        stableRequestId
      );
      if (existingSubmission) {
        return {
          ...existingSubmission,
          requestId: stableRequestId,
          cacheHit: true,
          duplicateRequest: true,
        };
      }

      // 2. Check already-verified claim index before calling external verifier (D03, D08)
      const claimHash = hashClaimText(normalizedText);
      const exactClaim = await claimsRepo.findClaimByHash(claimHash);
      if (exactClaim) {
        const submission = await claimsRepo.createSubmissionForExistingClaim({
          userId,
          claimId: exactClaim.claimId,
          requestId: stableRequestId,
          attachmentRef: attachmentRef || null,
        });
        return {
          ...submission,
          claim: exactClaim,
          requestId: stableRequestId,
          cacheHit: true,
          matchType: 'exact',
          duplicateRequest: false,
        };
      }

      if (typeof claimsRepo.findSimilarClaim === 'function') {
        const similarClaim = await claimsRepo.findSimilarClaim(normalizedText);
        if (similarClaim) {
          const submission = await claimsRepo.createSubmissionForExistingClaim({
            userId,
            claimId: similarClaim.claimId,
            requestId: stableRequestId,
            attachmentRef: attachmentRef || null,
          });
          return {
            ...submission,
            claim: similarClaim,
            requestId: stableRequestId,
            cacheHit: true,
            matchType: 'full_text',
            duplicateRequest: false,
          };
        }
      }

      // 3. Cache miss: strip ALL user identity & metadata before calling verifier (D01, D05)
      let result;
      try {
        result = await verifier.verifyClaim({ normalizedText });
      } catch {
        throw new ClaimError(
          503,
          'Verification failed temporarily. Your claim was preserved—please retry.'
        );
      }

      const verdict = VALID_VERDICTS.has(result?.verdict)
        ? result.verdict
        : 'uncertain';
      const citations = Array.isArray(result?.citations)
        ? result.citations
        : [];

      // Never allow definite verified/false verdicts without at least one citation (D02)
      const safeVerdict =
        (verdict === 'verified' || verdict === 'false') &&
        citations.length === 0
          ? 'uncertain'
          : verdict;

      const created = await claimsRepo.createClaimWithSubmission({
        userId,
        requestId: stableRequestId,
        normalizedText,
        claimHash,
        verdict: safeVerdict,
        summary: result?.summary || null,
        citations,
        attachmentRef: attachmentRef || null,
      });

      return {
        ...created,
        requestId: stableRequestId,
        cacheHit: false,
        duplicateRequest: false,
      };
    },

    async getClaimStatus(claimId) {
      const claim = await claimsRepo.findClaimById(claimId);
      if (!claim) {
        throw new ClaimError(404, 'Claim not found.');
      }
      return claim;
    },
  };
}
