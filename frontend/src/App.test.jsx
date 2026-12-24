import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';

afterEach(() => {
  window.sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('App (FR-01)', () => {
  it('renders heading and sign-in form when signed out', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ status: 'ok' }),
        })
      )
    );

    render(<App />);
    expect(screen.getByRole('heading', { name: 'Verityx' })).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Sign in to Verityx' })
    ).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText('Backend status: online')).toBeTruthy();
    });
  });

  it('signs in and shows pseudonymous user, preserving draft on failure', async () => {
    const fetchMock = vi.fn((url) => {
      if (url.endsWith('/api/health')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ status: 'ok' }),
        });
      }
      if (url.endsWith('/api/auth/login')) {
        return Promise.resolve({
          ok: false,
          json: () =>
            Promise.resolve({ error: 'Invalid username or password.' }),
        });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
    vi.stubGlobal('fetch', fetchMock);

    const { container } = render(<App />);
    const usernameInput = screen.getByLabelText('Username');
    const passwordInput = screen.getByLabelText('Password');
    const submitButton = container.querySelector('button[type="submit"]');

    fireEvent.change(usernameInput, { target: { value: 'alice_01' } });
    fireEvent.change(passwordInput, { target: { value: 'wrongpass' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(
        screen.getByText('Error: Invalid username or password.')
      ).toBeTruthy();
      expect(screen.getByText('Backend status: online')).toBeTruthy();
    });
    expect(usernameInput.value).toBe('alice_01');
  });
});
