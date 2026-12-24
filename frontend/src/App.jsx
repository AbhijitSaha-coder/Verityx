import { useEffect, useState } from 'react';
import { fetchCurrentUser, logoutUser } from './api/auth.js';
import AuthForm from './components/AuthForm.jsx';
import ClaimSubmitForm from './components/ClaimSubmitForm.jsx';
import HistoryView from './components/HistoryView.jsx';
import ReviewQueueView from './components/ReviewQueueView.jsx';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
const TOKEN_STORAGE_KEY = 'verityx_session_token';

export default function App() {
  const [status, setStatus] = useState('checking');
  const [token, setToken] = useState(() =>
    window.sessionStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [user, setUser] = useState(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/health`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        if (active) {
          setStatus(data.status === 'ok' ? 'online' : 'degraded');
        }
      })
      .catch(() => {
        if (active) {
          setStatus('offline');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!token) {
      return;
    }
    let active = true;
    fetchCurrentUser(token)
      .then((currentUser) => {
        if (!active) return;
        if (currentUser) {
          setUser(currentUser);
        } else {
          window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  function handleAuthenticated({ user: nextUser, token: nextToken }) {
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }

  async function handleLogout() {
    await logoutUser(token).catch(() => {});
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }

  const isReviewer =
    user?.role === 'reviewer_lead' || user?.role === 'fact_checker';

  return (
    <main>
      <h1>Verityx</h1>
      <p>Backend status: {status}</p>

      {user ? (
        <>
          <section>
            <p>
              Signed in as <strong>{user.username}</strong> ({user.role}).
            </p>
            <button type="button" onClick={handleLogout}>
              Sign out
            </button>
          </section>
          {isReviewer ? (
            <ReviewQueueView token={token} role={user.role} />
          ) : (
            <>
              <ClaimSubmitForm
                token={token}
                onClaimSubmitted={() => setHistoryRefreshKey((k) => k + 1)}
              />
              <HistoryView key={historyRefreshKey} token={token} />
            </>
          )}
        </>
      ) : (
        <AuthForm onAuthenticated={handleAuthenticated} />
      )}
    </main>
  );
}
