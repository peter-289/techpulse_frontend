import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, MailWarning } from 'lucide-react';
import { httpClient as api } from '@/shared/api/http-client';
import { getErrorCode, getErrorDetail } from '@/shared/lib/api/api-error';
import FeedbackMessage from '@/shared/ui/feedback-message/feedback-message';
import { Button, Card } from '../../../../shared/ui';
import '@/pages/auth/ui/auth.css';

const resetSchema = z
  .object({
    new_password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .refine((value) => /\d/.test(value), 'Password must contain at least one digit')
      .refine((value) => /[A-Z]/.test(value), 'Password must contain at least one uppercase letter')
      .refine((value) => /[a-z]/.test(value), 'Password must contain at least one lowercase letter'),
    confirm_password: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((values) => values.new_password === values.confirm_password, {
    message: 'Passwords do not match.',
    path: ['confirm_password'],
  });

type ResetValues = z.infer<typeof resetSchema>;

/**
 * `form` is the pre-submit state: the token sits in memory (already stripped
 * from the address bar) and the single-use link is only spent when the user
 * submits a new password. `invalid` / `expired` / `used` map onto the backend's
 * stable token error codes.
 */
type Status = 'form' | 'success' | 'invalid' | 'expired' | 'used';

type Props = {
  token?: string | undefined;
  onBack: () => void;
  onSuccess: () => void;
  onRequestNewLink: () => void;
};

const TOKEN_ERROR_COPY: Record<'invalid' | 'expired' | 'used', { title: string; body: string }> = {
  invalid: {
    title: "This link can't be used",
    body: 'The reset link is not valid.',
  },
  expired: {
    title: 'Link expired',
    body: 'The reset link has expired.',
  },
  used: {
    title: 'Link already used',
    body: 'The reset link has already been used.',
  },
};

function isTokenError(status: Status): status is 'invalid' | 'expired' | 'used' {
  return status === 'invalid' || status === 'expired' || status === 'used';
}

export function PasswordResetRoutePage({ token, onBack, onSuccess, onRequestNewLink }: Props) {
  const [status, setStatus] = useState<Status>(token ? 'form' : 'invalid');
  const [message, setMessage] = useState<string | undefined>(
    token ? undefined : 'This password reset link is missing its token.',
  );
  const [feedback, setFeedback] = useState<{ variant: 'success' | 'error' | 'warning'; title: string; message: string } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { new_password: '', confirm_password: '' },
    mode: 'onTouched',
  });

  const submit = form.handleSubmit(async (values) => {
    if (!token) return;
    setFeedback(null);
    try {
      await api.post('/api/v1/auth/password-reset/confirm', {
        token,
        new_password: values.new_password,
        confirm_password: values.confirm_password,
      });
      setStatus('success');
    } catch (err: unknown) {
      const code = getErrorCode(err);
      const detail = getErrorDetail(err);
      if (code === 'expired_token') {
        setStatus('expired');
        setMessage(detail);
      } else if (code === 'token_used') {
        setStatus('used');
        setMessage(detail);
      } else if (code === 'invalid_token') {
        setStatus('invalid');
        setMessage(detail);
      } else {
        // Not a token failure (e.g. the password was rejected): keep the form so
        // the user can correct it instead of dead-ending them.
        setFeedback({
          variant: 'error',
          title: 'Reset failed',
          message: detail || 'This reset link may be invalid or expired. Request a new one.',
        });
      }
    }
  });

  if (isTokenError(status)) {
    const copy = TOKEN_ERROR_COPY[status];
    return (
      <div className="tp-auth-page">
        <div className="tp-auth-shell tp-auth-shell-simple">
          <Card className="tp-auth-card">
            <div className="tp-auth-card-top">
              <span className="tp-auth-lock">Encrypted connection</span>
              <button className="tp-auth-back tp-auth-back-inline" type="button" onClick={onBack}>
                Back to login
              </button>
            </div>
            <div className="tp-auth-heading">
              <p className="tp-auth-kicker">Account recovery</p>
              <h1>{copy.title}</h1>
              <p>{message ?? copy.body}</p>
            </div>
            <div className="tp-auth-verification" role="status" aria-live="polite">
              <MailWarning className="h-8 w-8 text-amber-600" aria-hidden="true" />
            </div>
            <div className="tp-auth-success-actions">
              <Button className="tp-auth-submit" type="button" onClick={onRequestNewLink}>
                Request a new reset link
              </Button>
              <Button type="button" variant="secondary" onClick={onBack}>
                Back to sign in
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="tp-auth-page">
        <div className="tp-auth-shell tp-auth-shell-simple">
          <Card className="tp-auth-card">
            <div className="tp-auth-card-top">
              <span className="tp-auth-lock">Encrypted connection</span>
            </div>
            <div className="tp-auth-heading">
              <p className="tp-auth-kicker">Account recovery</p>
              <h1>Password updated</h1>
              <p>You can now sign in with your new password.</p>
            </div>
            <div className="tp-auth-verification" role="status" aria-live="polite">
              <CheckCircle2 className="h-8 w-8 text-green-600" aria-hidden="true" />
            </div>
            <div className="tp-auth-success-actions">
              <Button className="tp-auth-submit" type="button" onClick={onSuccess}>
                Sign in
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="tp-auth-page">
      <div className="tp-auth-shell tp-auth-shell-simple">
        <Card className="tp-auth-card">
          <div className="tp-auth-card-top">
            <span className="tp-auth-lock">Encrypted connection</span>
            <button className="tp-auth-back tp-auth-back-inline" type="button" onClick={onBack}>
              Back to login
            </button>
          </div>

          <div className="tp-auth-heading">
            <p className="tp-auth-kicker">Account recovery</p>
            <h1>Choose a new password</h1>
            <p>Set a strong password for your account, then sign in with it.</p>
          </div>

          <form className="tp-auth-form" onSubmit={submit} noValidate>
            <div className="tp-auth-field">
              <label htmlFor="new-password">New password</label>
              <div className="tp-input-with-toggle">
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  aria-invalid={Boolean(form.formState.errors.new_password)}
                  {...form.register('new_password')}
                />
                <button
                  className="tp-toggle-password"
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {form.formState.errors.new_password ? (
                <p className="tp-auth-field-error">{form.formState.errors.new_password.message}</p>
              ) : (
                <p className="tp-auth-field-hint">Use at least 8 characters with upper and lower case and a digit.</p>
              )}
            </div>

            <div className="tp-auth-field">
              <label htmlFor="confirm-new-password">Confirm new password</label>
              <input
                id="confirm-new-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                autoComplete="new-password"
                aria-invalid={Boolean(form.formState.errors.confirm_password)}
                {...form.register('confirm_password')}
              />
              {form.formState.errors.confirm_password ? (
                <p className="tp-auth-field-error">{form.formState.errors.confirm_password.message}</p>
              ) : null}
            </div>

            <div className="flex gap-2">
              <Button className="tp-auth-submit" type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Resetting...' : 'Reset password'}
              </Button>
              <Button type="button" variant="secondary" onClick={onBack}>
                Back
              </Button>
            </div>
          </form>

          {feedback && (
            <div className="mt-3">
              <FeedbackMessage {...feedback} onClose={() => setFeedback(null)} />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
