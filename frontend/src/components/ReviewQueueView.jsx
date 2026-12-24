import { useCallback, useEffect, useState } from 'react';
import {
  approveClaimForIndex,
  fetchAssignedClaims,
  fetchReviewQueue,
} from '../api/reviews.js';

export default function ReviewQueueView({ token, role }) {
  const isLead = role === 'reviewer_lead';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const next = isLead
        ? await fetchReviewQueue(token, statusFilter)
        : await fetchAssignedClaims(token);
      setItems(next);
    } catch (err) {
      setError(err.message || 'Could not load review items.');
    } finally {
      setLoading(false);
    }
  }, [isLead, statusFilter, token]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  async function handleApprove(claimId) {
    setError('');
    try {
      await approveClaimForIndex(token, claimId);
      setItems((prev) =>
        prev.map((item) =>
          item.claimId === claimId ? { ...item, indexed: true } : item
        )
      );
    } catch (err) {
      setError(err.message || 'Could not approve claim.');
    }
  }

  return (
    <section aria-labelledby="review-heading">
      <h2 id="review-heading">
        {isLead ? 'Anonymized domain review queue' : 'Assigned claims'}
      </h2>
      <p>Submitting user identity is stripped from all review records.</p>

      {isLead ? (
        <div>
          <label htmlFor="status-filter">Filter by verdict</label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All</option>
            <option value="uncertain">Uncertain</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="false">False</option>
          </select>
        </div>
      ) : null}

      {error ? (
        <div role="alert">
          <p>Error: {error}</p>
          <button type="button" onClick={loadItems}>
            Retry
          </button>
        </div>
      ) : null}

      {loading ? <p>Loading claims...</p> : null}
      {!loading && !error && items.length === 0 ? (
        <p>No claims awaiting review.</p>
      ) : null}

      {!loading && items.length > 0 ? (
        <ul>
          {items.map((item) => (
            <li key={item.claimId}>
              <p>
                <strong>Verdict:</strong> {item.verdict} (
                {item.assignmentStatus})
              </p>
              <p>{item.claimText}</p>
              {isLead && !item.indexed ? (
                <button
                  type="button"
                  onClick={() => handleApprove(item.claimId)}
                >
                  Approve for index
                </button>
              ) : null}
              {isLead && item.indexed ? <p>Approved for index</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
