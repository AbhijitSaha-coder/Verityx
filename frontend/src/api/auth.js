const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function registerUser({ username, password }) {
  const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const err = new Error(data?.error || 'Could not create account.');
    err.fieldErrors = data?.fieldErrors || {};
    throw err;
  }
  return data;
}

export async function loginUser({ username, password }) {
  const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    const err = new Error(data?.error || 'Invalid username or password.');
    err.fieldErrors = data?.fieldErrors || {};
    throw err;
  }
  return data;
}

export async function logoutUser(token) {
  if (!token) return;
  await fetch(`${API_BASE_URL}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchCurrentUser(token) {
  const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    return null;
  }
  const data = await parseJsonSafe(res);
  return data?.user || null;
}
