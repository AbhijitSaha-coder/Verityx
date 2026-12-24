import { useRef, useState } from 'react';
import { verifyClaim } from '../api/claims.js';

const VERDICT_LABELS = {
  verified: 'Verified',
  uncertain: 'Uncertain',
  false: 'False',
  pending: 'Pending',
};

function createRequestId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function ClaimSubmitForm({ token, onClaimSubmitted }) {
  const [claimText, setClaimText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [result, setResult] = useState(null);
  const requestIdRef = useRef(createRequestId());

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setFieldError('');
    setSubmitting(true);

    try {
      const data = await verifyClaim({
        token,
        claimText,
        requestId: requestIdRef.current,
      });
      setResult(data);
      setClaimText('');
      requestIdRef.current = createRequestId();
      if (onClaimSubmitted) {
        onClaimSubmitted(data);
      }
    } catch (err) {
      setError(err.message || 'Could not verify claim.');
      setFieldError(err.fieldErrors?.claimText || '');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="verify-heading">
      <h2 id="verify-heading">Check a claim</h2>
      <p>
        Verityx checks already-verified claims first. If a new check is needed,
        your identity is stripped before verification.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="claim-text">Claim or link</label>
          <textarea
            id="claim-text"
            name="claimText"
            rows={3}
            value={claimText}
            onChange={(e) => setClaimText(e.target.value)}
            aria-invalid={Boolean(fieldError)}
            disabled={submitting}
            placeholder="Paste a claim, headline, or link to check..."
          />
          {fieldError ? <p role="alert">Error: {fieldError}</p> : null}
        </div>

        {error && !fieldError ? <p role="alert">Error: {error}</p> : null}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Checking claim...' : 'Check claim'}
        </button>
      </form>

      {result?.claim ? (
        <article aria-live="polite">
          <h3>
            Verdict:{' '}
            {VERDICT_LABELS[result.claim.verdict] || result.claim.verdict}
          </h3>
          {result.cacheHit ? (
            <p>Matched an already-checked claim (no new external check).</p>
          ) : null}
          <p>{result.claim.claimText}</p>
          {result.claim.summary ? <p>{result.claim.summary}</p> : null}
          {result.claim.citations && result.claim.citations.length > 0 ? (
            <ul>
              {result.claim.citations.map((citation) => (
                <li key={citation.citationId || citation.url}>
                  <a href={citation.url} target="_blank" rel="noreferrer">
                    {citation.title}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </article>
      ) : null}
    </section>
  );
}
