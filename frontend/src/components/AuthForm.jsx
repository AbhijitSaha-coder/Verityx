import { useState } from 'react';
import { loginUser, registerUser } from '../api/auth.js';

export default function AuthForm({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    try {
      const action = mode === 'register' ? registerUser : loginUser;
      const result = await action({ username, password });
      onAuthenticated(result);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
      setFieldErrors(err.fieldErrors || {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="vx-auth-wrap">
      <div className="vx-hero-copy">
        <p className="vx-hero-title">Verify before you trust.</p>
        <p className="vx-hero-desc">
          Separate fact from viral noise with live cited evidence—without
          exposing who asked.
        </p>
        <div className="vx-trust-row">
          <span className="vx-trust-chip">Identity stripped outbound</span>
          <span className="vx-trust-chip">Cited verdicts only</span>
          <span className="vx-trust-chip">Hard-deletable history</span>
        </div>
      </div>

      <section className="vx-card" aria-labelledby="auth-heading">
        <h2 id="auth-heading">
          {mode === 'register'
            ? 'Create private account'
            : 'Sign in to Verityx'}
        </h2>
        <p className="vx-subtitle">
          Use a pseudonymous username—no email, phone number, or real name is
          required.
        </p>

        <div role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setFieldErrors({});
            }}
            aria-pressed={mode === 'login'}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setFieldErrors({});
            }}
            aria-pressed={mode === 'register'}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="e.g. reader_01"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-invalid={Boolean(fieldErrors.username)}
              disabled={submitting}
            />
            {fieldErrors.username ? (
              <p role="alert">Error: {fieldErrors.username}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={
                mode === 'register' ? 'new-password' : 'current-password'
              }
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              disabled={submitting}
            />
            {fieldErrors.password ? (
              <p role="alert">Error: {fieldErrors.password}</p>
            ) : null}
          </div>

          {error ? <p role="alert">Error: {error}</p> : null}

          <button type="submit" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'register'
                ? 'Create account'
                : 'Sign in'}
          </button>
        </form>
      </section>
    </div>
  );
}
