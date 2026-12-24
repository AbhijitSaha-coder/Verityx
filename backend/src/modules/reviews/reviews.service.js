const VALID_VERDICTS = new Set(['verified', 'uncertain', 'false']);

export class ReviewError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function createReviewsService({ reviewsRepo }) {
  return {
    async getQueue({ domainId, status }) {
      return reviewsRepo.listQueueByDomain({ domainId, status });
    },

    async getAssignedClaims(checkerId) {
      return reviewsRepo.listAssignedToChecker(checkerId);
    },

    async assignClaim({ claimId, leadId, checkerId }) {
      if (!checkerId) {
        throw new ReviewError(400, 'checkerId is required.');
      }
      const result = await reviewsRepo.assignClaim({
        claimId,
        leadId,
        checkerId,
      });
      if (result.outcome === 'not_found') {
        throw new ReviewError(404, 'Claim not found.');
      }
      if (result.outcome === 'conflict') {
        throw new ReviewError(
          409,
          'This claim has already been assigned to a fact-checker.'
        );
      }
      return result.assignment;
    },

    async resolveClaim({ claimId, checkerId, verdict, remarks, citations }) {
      const normalizedVerdict =
        typeof verdict === 'string' ? verdict.trim().toLowerCase() : '';
      if (!VALID_VERDICTS.has(normalizedVerdict)) {
        throw new ReviewError(
          400,
          'Verdict must be one of: verified, uncertain, or false.'
        );
      }

      const trimmedRemarks = typeof remarks === 'string' ? remarks.trim() : '';
      if (!trimmedRemarks) {
        throw new ReviewError(
          400,
          'Resolution remarks are required to explain the verdict.'
        );
      }

      const safeCitations = Array.isArray(citations) ? citations : [];
      if (
        (normalizedVerdict === 'verified' || normalizedVerdict === 'false') &&
        safeCitations.length === 0
      ) {
        throw new ReviewError(
          400,
          'At least one citation is required before resolving as verified or false.'
        );
      }

      const result = await reviewsRepo.resolveClaim({
        claimId,
        checkerId,
        verdict: normalizedVerdict,
        remarks: trimmedRemarks,
        citations: safeCitations,
      });
      if (result.outcome === 'not_found') {
        throw new ReviewError(404, 'Assigned claim not found.');
      }
      if (result.outcome === 'forbidden') {
        throw new ReviewError(403, 'This claim is not assigned to you.');
      }
      return result;
    },

    async approveForIndex({ claimId, leadId }) {
      const result = await reviewsRepo.approveForIndex({ claimId, leadId });
      if (result.outcome === 'not_found') {
        throw new ReviewError(404, 'Claim not found.');
      }
      if (result.outcome === 'missing_citations') {
        throw new ReviewError(
          400,
          'Cannot approve a verified or false verdict without citations.'
        );
      }
      return result;
    },
  };
}
