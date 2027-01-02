import { expect, test } from '@playwright/test';
import { installApiMocks } from '../fixtures';

test.describe('account recovery', () => {
  test('requests a reset link and lands on the check-email page', async ({ page }) => {
    await installApiMocks(page);
    await page.goto('/forgot-password');

    await expect(page.getByRole('heading', { name: 'Forgot your password?' })).toBeVisible();
    await page.fill('#forgot-email', 'ada@example.test');
    await page.getByRole('button', { name: 'Send reset link' }).click();

    await expect(page).toHaveURL(/\/check-email$/);
  });

  test('resets the password from a token link', async ({ page }) => {
    await installApiMocks(page);
    // The emailed link carries the token in the URL fragment, never the query.
    await page.goto('/password-reset#token=token-123');

    await expect(page.getByRole('heading', { name: 'Choose a new password' })).toBeVisible();
    await page.fill('#new-password', 'NewPass123');
    await page.fill('#confirm-new-password', 'NewPass123');
    await page.getByRole('button', { name: 'Reset password' }).click();

    await expect(page.getByRole('heading', { name: 'Password updated' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });

  test('shows an invalid state for a reset link with no token', async ({ page }) => {
    await installApiMocks(page);
    await page.goto('/password-reset');

    // The route matches without a token segment; with no token in the fragment
    // the page renders its invalid state instead of the password form.
    await expect(
      page.getByText('This password reset link is missing its token.'),
    ).toBeVisible();
  });

  test('verifies an email from a token link', async ({ page }) => {
    await installApiMocks(page);
    // The token is read from the fragment; nothing is consumed until the user
    // clicks, so the confirm button appears before verification happens.
    await page.goto('/email-verification#token=verify-me');

    await page.getByRole('button', { name: /verify email address/i }).click();
    await expect(page.getByRole('heading', { name: 'Email verified' })).toBeVisible();
  });
});
