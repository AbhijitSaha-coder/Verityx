import { useEffect, useState } from 'react';
import { fetchCurrentUser, logoutUser } from './api/auth.js';
import AuthForm from './components/AuthForm.jsx';
import ClaimSubmitForm from './components/ClaimSubmitForm.jsx';
import HistoryView from './components/HistoryView.jsx';
import ReviewQueueView from './components/ReviewQueueView.jsx';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
const TOKEN_STORAGE_KEY = 'verityx_session_token';
const THEME_STORAGE_KEY = 'verityx_theme';

function getInitialTheme() {
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function ShieldIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export default function App() {
  const [status, setStatus] = useState('checking');
  const [token, setToken] = useState(() =>
    window.sessionStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [user, setUser] = useState(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [reviewerTab, setReviewerTab] = useState('queue');
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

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
    setReviewerTab('queue');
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
    <main className="vx-shell">
      <header className="vx-topbar">
        <div className="vx-brand">
          <div className="vx-logo">
            <ShieldIcon />
          </div>
          <div className="vx-brand-text">
            <h1>Verityx</h1>
            <span className="vx-tag">Verification Desk · Privacy-First</span>
          </div>
        </div>

        <div className="vx-topbar-right">
          <p className={`vx-status-pill is-${status}`}>
            <span className="vx-dot" aria-hidden="true" />
            <span>Backend status: {status}</span>
          </p>

          <button
            type="button"
            className="vx-btn-ghost"
            onClick={() =>
              setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
            }
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>

          {user ? (
            <div className="vx-user-bar">
              <p>
                Signed in as <strong>{user.username}</strong> ({user.role}).
              </p>
              <button
                type="button"
                className="vx-btn-ghost"
                onClick={handleLogout}
              >
                Sign out
              </button>
            </div>
          ) : null}
        </div>
      </header>

      {user ? (
        isReviewer ? (
          <>
            <nav className="vx-view-switch" aria-label="Reviewer workspace">
              <button
                type="button"
                aria-pressed={reviewerTab === 'queue'}
                onClick={() => setReviewerTab('queue')}
              >
                Review queue
              </button>
              <button
                type="button"
                aria-pressed={reviewerTab === 'check'}
                onClick={() => setReviewerTab('check')}
              >
                Check a claim
              </button>
            </nav>
            {reviewerTab === 'check' ? (
              <div className="vx-workspace">
                <ClaimSubmitForm
                  token={token}
                  onClaimSubmitted={() => setHistoryRefreshKey((k) => k + 1)}
                />
                <HistoryView key={historyRefreshKey} token={token} />
              </div>
            ) : (
              <ReviewQueueView token={token} role={user.role} />
            )}
          </>
        ) : (
          <div className="vx-workspace">
            <ClaimSubmitForm
              token={token}
              onClaimSubmitted={() => setHistoryRefreshKey((k) => k + 1)}
            />
            <HistoryView key={historyRefreshKey} token={token} />
          </div>
        )
      ) : (
        <AuthForm onAuthenticated={handleAuthenticated} />
      )}
    </main>
  );
}
