import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { readEmailToken } from '../../../app/router/route-paths';
import { EmailVerificationRoute, PasswordResetRoute } from './auth-route-components';

function LocationHash() {
  const location = useLocation();
  return <div data-testid="hash">{location.hash || '(none)'}</div>;
}

describe('readEmailToken', () => {
  it('reads the token from a fragment, with or without the leading hash', () => {
    expect(readEmailToken('#token=abc.def')).toBe('abc.def');
    expect(readEmailToken('token=abc.def')).toBe('abc.def');
  });

  it('URL-decodes the token', () => {
    expect(readEmailToken('#token=a%2Bb')).toBe('a+b');
  });

  it('returns undefined when there is no token', () => {
    expect(readEmailToken('')).toBeUndefined();
    expect(readEmailToken('#')).toBeUndefined();
    expect(readEmailToken('#other=1')).toBeUndefined();
  });
});

describe('email token routes read the fragment and strip it from the address bar', () => {
  it('EmailVerificationRoute reads the token, then removes it from the URL', async () => {
    render(
      <MemoryRouter initialEntries={['/email-verification#token=secret-token']}>
        <EmailVerificationRoute />
        <LocationHash />
      </MemoryRouter>,
    );

    // The token was read: the pre-click "ready" state is shown (nothing consumed).
    expect(
      await screen.findByRole('button', { name: /verify email address/i }),
    ).toBeInTheDocument();

    // The fragment has been stripped from the address bar.
    await waitFor(() => expect(screen.getByTestId('hash')).toHaveTextContent('(none)'));
  });

  it('PasswordResetRoute reads the token, then removes it from the URL', async () => {
    render(
      <MemoryRouter initialEntries={['/password-reset#token=secret-token']}>
        <PasswordResetRoute />
        <LocationHash />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Choose a new password' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('hash')).toHaveTextContent('(none)'));
  });
});
