const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

export async function submitFeedback({ token, claimId, rating, note }) {
  const res = await fetch(`${API_BASE_URL}/api/claims/${claimId}/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ rating, ...(note ? { note } : {}) }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || 'Could not submit feedback.');
  }
  return data.feedback;
}

export async function fetchReviewQueue(token, status = '') {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const res = await fetch(`${API_BASE_URL}/api/reviews/queue${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || 'Could not load review queue.');
  }
  return data.items || [];
}

export async function fetchAssignedClaims(token) {
  const res = await fetch(`${API_BASE_URL}/api/reviews/assigned`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || 'Could not load assigned claims.');
  }
  return data.items || [];
}

export async function approveClaimForIndex(token, claimId) {
  const res = await fetch(
    `${API_BASE_URL}/api/reviews/claims/${claimId}/approve`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || 'Could not approve claim.');
  }
  return data;
}
