import { useCallback, useEffect, useState } from 'react';
import { deleteHistoryItem, fetchHistory } from '../api/history.js';
import { submitFeedback } from '../api/reviews.js';

const VERDICT_LABELS = {
  verified: 'Verified',
  uncertain: 'Uncertain',
  false: 'False',
  pending: 'Pending',
};

export default function HistoryView({ token }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [feedbackSent, setFeedbackSent] = useState({});

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const nextItems = await fetchHistory(token);
      setItems(nextItems);
    } catch (err) {
      setError(err.message || 'Could not load your verification history.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  async function handleDelete(submissionId) {
    setError('');
    setDeletingId(submissionId);
    try {
      await deleteHistoryItem(token, submissionId);
      setItems((prev) =>
        prev.filter((item) => item.submissionId !== submissionId)
      );
    } catch (err) {
      setError(err.message || 'Could not delete this history entry.');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleFeedback(claimId, rating) {
    setError('');
    try {
      await submitFeedback({ token, claimId, rating });
      setFeedbackSent((prev) => ({ ...prev, [claimId]: rating }));
    } catch (err) {
      setError(err.message || 'Could not submit feedback.');
    }
  }

  return (
    <section aria-labelledby="history-heading">
      <h2 id="history-heading">Your private verification history</h2>
      <p>
        Only you can see this list. Deleting an entry removes it from your
        history immediately without deleting anonymized, approved claims.
      </p>

      {error ? (
        <div role="alert">
          <p>Error: {error}</p>
          <button type="button" onClick={loadHistory}>
            Retry
          </button>
        </div>
      ) : null}

      {loading ? <p>Loading your history...</p> : null}

      {!loading && !error && items.length === 0 ? (
        <p>No saved checks yet.</p>
      ) : null}

      {!loading && items.length > 0 ? (
        <ul>
          {items.map((item) => (
            <li key={item.submissionId}>
              <p>
                <strong>Verdict:</strong>{' '}
                {VERDICT_LABELS[item.verdict] || item.verdict}
              </p>
              <p>{item.claimText}</p>
              {item.summary ? <p>{item.summary}</p> : null}
              {item.citations && item.citations.length > 0 ? (
                <ul>
                  {item.citations.map((citation) => (
                    <li key={citation.citationId || citation.url}>
                      <a href={citation.url} target="_blank" rel="noreferrer">
                        {citation.title}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div aria-label="Anonymous feedback">
                {feedbackSent[item.claimId] ? (
                  <span>Feedback recorded ({feedbackSent[item.claimId]}).</span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleFeedback(item.claimId, 'helpful')}
                    >
                      Helpful
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFeedback(item.claimId, 'unclear')}
                    >
                      Unclear
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFeedback(item.claimId, 'disputed')}
                    >
                      Dispute
                    </button>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDelete(item.submissionId)}
                disabled={deletingId === item.submissionId}
              >
                {deletingId === item.submissionId ? 'Deleting...' : 'Delete'}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
