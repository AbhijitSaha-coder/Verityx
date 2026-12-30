import { useRef, useState } from 'react';
import { verifyClaim } from '../api/claims.js';

const VERDICT_LABELS = {
  verified: 'Verified',
  uncertain: 'Uncertain',
  false: 'False',
  pending: 'Pending',
};

const SOURCE_TIER_LABELS = {
  medical_authority: 'Medical authority',
  public_health_authority: 'Public health authority',
  peer_reviewed_literature: 'Peer-reviewed paper',
  encyclopedia: 'Encyclopedia',
};

const SAMPLE_CLAIMS = [
  'Garlic soup cures indigestion overnight',
  'Handwashing reduces the spread of infection',
  'Vitamin C cures the common cold',
];

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_CLAIM_LENGTH = 1000;

function createRequestId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function ClaimSubmitForm({ token, onClaimSubmitted }) {
  const [claimText, setClaimText] = useState('');
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [attachmentError, setAttachmentError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [result, setResult] = useState(null);
  const requestIdRef = useRef(createRequestId());

  function handleFileChange(event) {
    setAttachmentError('');
    const file = event.target.files?.[0] || null;
    if (!file) {
      setAttachmentFile(null);
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setAttachmentFile(null);
      setAttachmentError(
        'Unsupported file type. Upload a PNG, JPEG, or WebP image.'
      );
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setAttachmentFile(null);
      setAttachmentError('Image must be 5 MB or smaller.');
      return;
    }

    setAttachmentFile(file);
  }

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
        attachmentRef: attachmentFile ? attachmentFile.name : undefined,
      });
      setResult(data);
      setClaimText('');
      setAttachmentFile(null);
      setAttachmentError('');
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
    <section className="vx-card" aria-labelledby="verify-heading">
      <div className="vx-card-head">
        <h2 id="verify-heading">Check a claim</h2>
        <span className="vx-card-badge">Zero ID sent</span>
      </div>
      <p className="vx-subtitle">
        Verityx checks already-verified claims first. If a new check is needed,
        your identity is stripped before verification.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div>
          <div className="vx-label-row">
            <label htmlFor="claim-text">Claim or link</label>
            <span className="vx-char-count">
              {claimText.length}/{MAX_CLAIM_LENGTH}
            </span>
          </div>
          <textarea
            id="claim-text"
            name="claimText"
            rows={3}
            maxLength={MAX_CLAIM_LENGTH}
            value={claimText}
            onChange={(e) => setClaimText(e.target.value)}
            aria-invalid={Boolean(fieldError)}
            disabled={submitting}
            placeholder="Paste a viral claim, headline, health tip, or link..."
          />
          <div className="vx-samples" aria-label="Sample claims">
            <span className="vx-samples-label">Try:</span>
            {SAMPLE_CLAIMS.map((sample) => (
              <button
                key={sample}
                type="button"
                className="vx-sample-chip"
                onClick={() => {
                  setClaimText(sample);
                  setFieldError('');
                  setError('');
                }}
                disabled={submitting}
              >
                {sample}
              </button>
            ))}
          </div>
          {fieldError ? <p role="alert">Error: {fieldError}</p> : null}
        </div>

        <div className="vx-file-drop">
          <label htmlFor="claim-attachment">
            Optional evidence image (PNG, JPEG, or WebP, max 5 MB)
          </label>
          <input
            id="claim-attachment"
            name="attachment"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            disabled={submitting}
          />
          {attachmentError ? (
            <p role="alert">Error: {attachmentError}</p>
          ) : null}
          {attachmentFile ? (
            <p className="vx-file-name">Attached: {attachmentFile.name}</p>
          ) : null}
        </div>

        {submitting ? (
          <div className="vx-pipeline" aria-live="polite">
            <span className="vx-pipe-step">1. Strip identity</span>
            <span className="vx-pipe-step">2. Check index &amp; sources</span>
            <span className="vx-pipe-step">3. Build verdict</span>
          </div>
        ) : null}

        {error && !fieldError ? <p role="alert">Error: {error}</p> : null}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Checking claim...' : 'Check claim'}
        </button>
      </form>

      {result?.claim ? (
        <article
          className={`vx-verdict-card is-${result.claim.verdict}`}
          aria-live="polite"
        >
          <div className="vx-verdict-head">
            <h3>
              Verdict:{' '}
              {VERDICT_LABELS[result.claim.verdict] || result.claim.verdict}
            </h3>
            <span className={`vx-verdict-badge is-${result.claim.verdict}`}>
              {VERDICT_LABELS[result.claim.verdict] || result.claim.verdict}
            </span>
          </div>
          {result.cacheHit ? (
            <p className="vx-cache-note">
              {result.matchType === 'full_text'
                ? 'Matched a similar already-checked claim (no new external check).'
                : 'Matched an already-checked claim (no new external check).'}
            </p>
          ) : null}
          <p className="vx-claim-quote">{result.claim.claimText}</p>
          {result.claim.summary ? (
            <p className="vx-summary">{result.claim.summary}</p>
          ) : null}
          {result.claim.citations && result.claim.citations.length > 0 ? (
            <ul className="vx-citations">
              {result.claim.citations.map((citation) => (
                <li key={citation.citationId || citation.url}>
                  <a href={citation.url} target="_blank" rel="noreferrer">
                    <span className="vx-citation-main">
                      <span>{citation.title}</span>
                      {citation.sourceTier ? (
                        <span className="vx-citation-tier">
                          {SOURCE_TIER_LABELS[citation.sourceTier] ||
                            citation.sourceTier}
                        </span>
                      ) : null}
                    </span>
                    <span aria-hidden="true">↗</span>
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
