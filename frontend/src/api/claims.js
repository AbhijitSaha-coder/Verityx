const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

export async function verifyClaim({
  token,
  claimText,
  requestId,
  attachmentRef,
}) {
  const res = await fetch(`${API_BASE_URL}/api/claims/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      claimText,
      requestId,
      ...(attachmentRef ? { attachmentRef } : {}),
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error || 'Could not verify claim.');
    err.fieldErrors = data?.fieldErrors || {};
    throw err;
  }
  return data;
}
