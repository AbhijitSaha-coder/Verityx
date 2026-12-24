import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ReviewQueueView from './ReviewQueueView.jsx';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ReviewQueueView (FR-07 to FR-11)', () => {
  it('renders anonymized reviewer lead queue', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              items: [
                {
                  claimId: 'claim-1',
                  claimText: 'Viral remedy claim',
                  verdict: 'uncertain',
                  assignmentStatus: 'unassigned',
                  indexed: false,
                },
              ],
            }),
        })
      )
    );

    render(<ReviewQueueView token="lead-token" role="reviewer_lead" />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Anonymized domain review queue' })
      ).toBeTruthy();
      expect(screen.getByText('Viral remedy claim')).toBeTruthy();
      expect(
        screen.getByRole('button', { name: 'Approve for index' })
      ).toBeTruthy();
    });
  });

  it('renders empty state for fact-checker', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ items: [] }),
        })
      )
    );

    render(<ReviewQueueView token="chk-token" role="fact_checker" />);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Assigned claims' })
      ).toBeTruthy();
      expect(screen.getByText('No claims awaiting review.')).toBeTruthy();
    });
  });
});
