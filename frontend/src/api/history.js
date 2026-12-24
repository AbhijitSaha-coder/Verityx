const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

export async function fetchHistory(token) {
  const res = await fetch(`${API_BASE_URL}/api/history`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error('Could not load your verification history.');
  }
  const data = await res.json();
  return data.items || [];
}

export async function deleteHistoryItem(token, submissionId) {
  const res = await fetch(`${API_BASE_URL}/api/history/${submissionId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error || 'Could not delete this history entry.');
  }
}
