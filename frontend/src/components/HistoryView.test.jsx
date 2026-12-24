import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HistoryView from './HistoryView.jsx';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('HistoryView (FR-04)', () => {
  it('shows empty state when there are no submissions', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ items: [] }),
        })
      )
    );

    render(<HistoryView token="test-token" />);
    await waitFor(() => {
      expect(screen.getByText('No saved checks yet.')).toBeTruthy();
    });
  });

  it('deletes item after API succeeds', async () => {
    const fetchMock = vi.fn((_url, options) => {
      if (options?.method === 'DELETE') {
        return Promise.resolve({ ok: true });
      }
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            items: [
              {
                submissionId: '11111111-1111-1111-1111-111111111111',
                claimText: 'Trendy soup cures indigestion',
                verdict: 'false',
                summary: 'Not supported by clinical evidence.',
                citations: [
                  {
                    citationId: 'c1',
                    url: 'https://example.org/review',
                    title: 'Clinical Review',
                  },
                ],
              },
            ],
          }),
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<HistoryView token="test-token" />);
    await waitFor(() => {
      expect(screen.getByText('Trendy soup cures indigestion')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => {
      expect(screen.queryByText('Trendy soup cures indigestion')).toBeNull();
    });
  });

  it('keeps item visible and shows error when delete fails', async () => {
    const fetchMock = vi.fn((_url, options) => {
      if (options?.method === 'DELETE') {
        return Promise.resolve({
          ok: false,
          json: () => Promise.resolve({ error: 'History entry not found.' }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            items: [
              {
                submissionId: '11111111-1111-1111-1111-111111111111',
                claimText: 'Persistent claim',
                verdict: 'uncertain',
                summary: null,
                citations: [],
              },
            ],
          }),
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<HistoryView token="test-token" />);
    await waitFor(() => {
      expect(screen.getByText('Persistent claim')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => {
      expect(screen.getByText('Error: History entry not found.')).toBeTruthy();
    });
    expect(screen.getByText('Persistent claim')).toBeTruthy();
  });
});
