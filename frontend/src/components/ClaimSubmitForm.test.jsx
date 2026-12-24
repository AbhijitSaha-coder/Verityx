import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ClaimSubmitForm from './ClaimSubmitForm.jsx';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ClaimSubmitForm (FR-02 / FR-05)', () => {
  it('submits a claim and displays verdict with citations', async () => {
    const onClaimSubmitted = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              cacheHit: true,
              claim: {
                claimId: 'claim-1',
                claimText: 'Garlic soup cures indigestion',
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
            }),
        })
      )
    );

    render(
      <ClaimSubmitForm token="test-token" onClaimSubmitted={onClaimSubmitted} />
    );

    fireEvent.change(screen.getByLabelText('Claim or link'), {
      target: { value: 'Garlic soup cures indigestion' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check claim' }));

    await waitFor(() => {
      expect(screen.getByText('Verdict: False')).toBeTruthy();
      expect(
        screen.getByText(
          'Matched an already-checked claim (no new external check).'
        )
      ).toBeTruthy();
      expect(
        screen.getByRole('link', { name: 'Clinical Review' })
      ).toBeTruthy();
    });
    expect(onClaimSubmitted).toHaveBeenCalledTimes(1);
  });

  it('preserves entered claim text when submission fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: false,
          json: () =>
            Promise.resolve({
              error: 'Verification failed temporarily.',
            }),
        })
      )
    );

    render(<ClaimSubmitForm token="test-token" />);

    const input = screen.getByLabelText('Claim or link');
    fireEvent.change(input, { target: { value: 'Keep my draft text' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check claim' }));

    await waitFor(() => {
      expect(
        screen.getByText('Error: Verification failed temporarily.')
      ).toBeTruthy();
    });
    expect(input.value).toBe('Keep my draft text');
  });

  it('rejects unsupported image attachment while preserving claim text (FR-03)', () => {
    render(<ClaimSubmitForm token="test-token" />);

    const textInput = screen.getByLabelText('Claim or link');
    fireEvent.change(textInput, { target: { value: 'My claim draft' } });

    const fileInput = screen.getByLabelText(
      'Optional evidence image (PNG, JPEG, or WebP, max 5 MB)'
    );
    const badFile = new File(['hello'], 'notes.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(
      screen.getByText(
        'Error: Unsupported file type. Upload a PNG, JPEG, or WebP image.'
      )
    ).toBeTruthy();
    expect(textInput.value).toBe('My claim draft');
  });
});
