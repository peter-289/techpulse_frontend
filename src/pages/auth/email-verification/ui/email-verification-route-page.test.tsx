import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { server } from '@/mocks/server';
import { EmailVerificationRoutePage } from './email-verification-route-page';

function setup(token?: string) {
  const handlers = { onBack: vi.fn(), onLogin: vi.fn(), onRequestNewLink: vi.fn() };
  render(<EmailVerificationRoutePage token={token} {...handlers} />);
  return handlers;
}

describe('EmailVerificationRoutePage', () => {
  it('shows the invalid state when the token is missing', () => {
    setup(undefined);
    expect(screen.getByRole('heading', { name: 'Verification failed' })).toBeInTheDocument();
    expect(screen.getByText('This verification link is missing its token.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /request a new verification email/i }),
    ).toBeInTheDocument();
  });

  it('waits for the user to click before consuming the token', async () => {
    let calls = 0;
    server.use(
      http.post('/api/v1/auth/verify', async () => {
        calls += 1;
        return HttpResponse.json({ message: 'Account verified' });
      }),
    );

    setup('valid-token');

    // The link is NOT spent on load: the confirm button is shown and no request
    // has been made yet.
    const button = await screen.findByRole('button', {
      name: /verify email address/i,
    });
    expect(button).toBeInTheDocument();
    await waitFor(() => expect(calls).toBe(0));

    fireEvent.click(button);
    await waitFor(() => expect(calls).toBe(1));
  });

  it('posts the token in the body and shows success', async () => {
    let requestBody: unknown = null;
    server.use(
      http.post('/api/v1/auth/verify', async ({ request }) => {
        requestBody = await request.json();
        return HttpResponse.json({ message: 'Account verified' });
      }),
    );

    setup('valid-token');
    fireEvent.click(await screen.findByRole('button', { name: /verify email address/i }));

    expect(await screen.findByRole('heading', { name: 'Email verified' })).toBeInTheDocument();
    expect(requestBody).toEqual({ token: 'valid-token' });
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('shows the expired state for an expired token', async () => {
    server.use(
      http.post('/api/v1/auth/verify', () =>
        HttpResponse.json(
          { detail: 'This link has expired. Request a new one.', code: 'expired_token' },
          { status: 410 },
        ),
      ),
    );

    setup('expired-token');
    fireEvent.click(await screen.findByRole('button', { name: /verify email address/i }));

    expect(await screen.findByRole('heading', { name: 'Link expired' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /request a new verification email/i }),
    ).toBeInTheDocument();
  });

  it('shows the used state for an already-used token', async () => {
    server.use(
      http.post('/api/v1/auth/verify', () =>
        HttpResponse.json(
          { detail: 'This link has already been used.', code: 'token_used' },
          { status: 409 },
        ),
      ),
    );

    setup('used-token');
    fireEvent.click(await screen.findByRole('button', { name: /verify email address/i }));

    expect(
      await screen.findByRole('heading', { name: 'Link already used' }),
    ).toBeInTheDocument();
  });

  it('shows the invalid state for an invalid token', async () => {
    server.use(
      http.post('/api/v1/auth/verify', () =>
        HttpResponse.json(
          { detail: 'This link is not valid. Request a new one.', code: 'invalid_token' },
          { status: 400 },
        ),
      ),
    );

    setup('bad-token');
    fireEvent.click(await screen.findByRole('button', { name: /verify email address/i }));

    expect(
      await screen.findByRole('heading', { name: 'Verification failed' }),
    ).toBeInTheDocument();
  });

  it('falls back to the invalid state when the error carries no code', async () => {
    server.use(
      http.post('/api/v1/auth/verify', () =>
        HttpResponse.json({ detail: 'Token invalid' }, { status: 400 }),
      ),
    );

    setup('bad-token');
    fireEvent.click(await screen.findByRole('button', { name: /verify email address/i }));

    expect(await screen.findByRole('heading', { name: 'Verification failed' })).toBeInTheDocument();
    expect(screen.getByText('Token invalid')).toBeInTheDocument();
  });

  it('navigates to request a new link and back to login', async () => {
    const { onRequestNewLink, onBack } = setup('valid-token');
    await screen.findByRole('button', { name: /verify email address/i });

    // Switch to an error state to reach the request-new-link affordance.
    server.use(
      http.post('/api/v1/auth/verify', () =>
        HttpResponse.json({ code: 'expired_token' }, { status: 410 }),
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: /verify email address/i }));
    await screen.findByRole('heading', { name: 'Link expired' });

    fireEvent.click(screen.getByRole('button', { name: /request a new verification email/i }));
    expect(onRequestNewLink).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /back to sign in/i }));
    expect(onBack).toHaveBeenCalled();
  });
});
