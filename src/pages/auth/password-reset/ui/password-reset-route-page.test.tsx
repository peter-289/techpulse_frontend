import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { server } from '@/mocks/server';
import { PasswordResetRoutePage } from './password-reset-route-page';

function setup(token?: string) {
  const handlers = { onBack: vi.fn(), onSuccess: vi.fn(), onRequestNewLink: vi.fn() };
  render(<PasswordResetRoutePage token={token} {...handlers} />);
  return handlers;
}

function fillPasswords(password = 'NewPass123', confirm = password) {
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: password } });
  fireEvent.change(screen.getByLabelText('Confirm new password'), { target: { value: confirm } });
}

describe('PasswordResetRoutePage', () => {
  it('shows the invalid state when the token is missing', () => {
    setup(undefined);
    expect(screen.getByRole('heading', { name: "This link can't be used" })).toBeInTheDocument();
    expect(screen.getByText('This password reset link is missing its token.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /request a new reset link/i }),
    ).toBeInTheDocument();
  });

  it('resets the password, sends the confirm password, and confirms success', async () => {
    let requestBody: Record<string, string> | null = null;
    server.use(
      http.post('/api/v1/auth/password-reset/confirm', async ({ request }) => {
        requestBody = (await request.json()) as Record<string, string>;
        return HttpResponse.json({ detail: 'Password updated' });
      }),
    );

    const { onSuccess } = setup('token-123');
    fillPasswords();
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByRole('heading', { name: 'Password updated' })).toBeInTheDocument();
    expect(requestBody).toEqual({
      token: 'token-123',
      new_password: 'NewPass123',
      confirm_password: 'NewPass123',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(onSuccess).toHaveBeenCalled();
  });

  it('validates weak and mismatched passwords without calling the API', async () => {
    let calls = 0;
    server.use(
      http.post('/api/v1/auth/password-reset/confirm', () => {
        calls += 1;
        return HttpResponse.json({ detail: 'Password updated' });
      }),
    );

    setup('token-123');
    fillPasswords('weak', 'different');
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByText('Password must be at least 8 characters')).toBeInTheDocument();
    await waitFor(() => expect(calls).toBe(0));
  });

  it('shows the expired state for an expired token', async () => {
    server.use(
      http.post('/api/v1/auth/password-reset/confirm', () =>
        HttpResponse.json(
          { detail: 'This link has expired. Request a new one.', code: 'expired_token' },
          { status: 410 },
        ),
      ),
    );

    setup('expired-token');
    fillPasswords();
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByRole('heading', { name: 'Link expired' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /request a new reset link/i }),
    ).toBeInTheDocument();
  });

  it('shows the used state for an already-used token', async () => {
    server.use(
      http.post('/api/v1/auth/password-reset/confirm', () =>
        HttpResponse.json(
          { detail: 'This link has already been used.', code: 'token_used' },
          { status: 409 },
        ),
      ),
    );

    setup('used-token');
    fillPasswords();
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));

    expect(
      await screen.findByRole('heading', { name: 'Link already used' }),
    ).toBeInTheDocument();
  });

  it('shows the invalid state for an invalid token', async () => {
    server.use(
      http.post('/api/v1/auth/password-reset/confirm', () =>
        HttpResponse.json(
          { detail: 'This link is not valid.', code: 'invalid_token' },
          { status: 400 },
        ),
      ),
    );

    setup('bad-token');
    fillPasswords();
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));

    expect(
      await screen.findByRole('heading', { name: "This link can't be used" }),
    ).toBeInTheDocument();
  });

  it('keeps the form and shows feedback when the password itself is rejected', async () => {
    server.use(
      http.post('/api/v1/auth/password-reset/confirm', () =>
        HttpResponse.json(
          { detail: 'Password must contain at least one digit' },
          { status: 422 },
        ),
      ),
    );

    setup('token-123');
    fillPasswords();
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));

    // No token code: the form stays so the user can correct the password.
    expect(screen.getByRole('heading', { name: 'Choose a new password' })).toBeInTheDocument();
    expect(await screen.findByText('Reset failed')).toBeInTheDocument();
    expect(
      screen.getByText('Password must contain at least one digit'),
    ).toBeInTheDocument();
  });

  it('navigates to request a new link from an error state', async () => {
    const { onRequestNewLink } = setup('token-123');
    server.use(
      http.post('/api/v1/auth/password-reset/confirm', () =>
        HttpResponse.json({ code: 'expired_token' }, { status: 410 }),
      ),
    );
    fillPasswords();
    fireEvent.click(screen.getByRole('button', { name: /reset password/i }));
    await screen.findByRole('heading', { name: 'Link expired' });

    fireEvent.click(screen.getByRole('button', { name: /request a new reset link/i }));
    expect(onRequestNewLink).toHaveBeenCalled();
  });
});
