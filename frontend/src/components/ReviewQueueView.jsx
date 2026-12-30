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

  const uncertainCount = items.filter((i) => i.verdict === 'uncertain').length;
  const indexedCount = items.filter((i) => i.indexed).length;
  const falseCount = items.filter((i) => i.verdict === 'false').length;

  return (
    <section className="vx-card" aria-labelledby="review-heading">
      <div className="vx-card-head">
        <h2 id="review-heading">
          {isLead ? 'Anonymized domain review queue' : 'Assigned claims'}
        </h2>
        <span className="vx-card-badge">Anonymized</span>
      </div>
      <p className="vx-subtitle">
        Submitting user identity is stripped from all review records.
      </p>

      {!loading && items.length > 0 ? (
        <div className="vx-stats" aria-label="Queue summary">
          <div className="vx-stat">
            <span className="vx-stat-label">Total</span>
            <span className="vx-stat-value">{items.length}</span>
          </div>
          <div className="vx-stat is-uncertain">
            <span className="vx-stat-label">Uncertain</span>
            <span className="vx-stat-value">{uncertainCount}</span>
          </div>
          <div className="vx-stat is-false">
            <span className="vx-stat-label">False</span>
            <span className="vx-stat-value">{falseCount}</span>
          </div>
          <div className="vx-stat is-verified">
            <span className="vx-stat-label">Indexed</span>
            <span className="vx-stat-value">{indexedCount}</span>
          </div>
        </div>
      ) : null}

      {isLead ? (
        <div className="vx-filter-bar">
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

      {loading ? <p className="vx-empty">Loading claims...</p> : null}
      {!loading && !error && items.length === 0 ? (
        <p className="vx-empty">No claims awaiting review.</p>
      ) : null}

      {!loading && items.length > 0 ? (
        <ul className="vx-list">
          {items.map((item) => (
            <li className="vx-item" key={item.claimId}>
              <div className="vx-verdict-head">
                <span className={`vx-verdict-badge is-${item.verdict}`}>
                  <strong>Verdict:</strong> {item.verdict} (
                  {item.assignmentStatus})
                </span>
                {isLead && item.indexed ? (
                  <p className="vx-indexed-pill">Approved for index</p>
                ) : null}
              </div>
              <p className="vx-claim-quote">{item.claimText}</p>
              {isLead && !item.indexed ? (
                <div className="vx-item-footer">
                  <button
                    type="button"
                    onClick={() => handleApprove(item.claimId)}
                  >
                    Approve for index
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
