import { useState } from 'react';
import { CheckCircle2, Loader2, Mail, MailWarning } from 'lucide-react';
import { httpClient as api } from '@/shared/api/http-client';
import { getErrorCode, getErrorDetail } from '@/shared/lib/api/api-error';
import { Button, Card } from '../../../../shared/ui';
import '@/pages/auth/ui/auth.css';

/**
 * `ready` is the pre-click state: the token has been read from the URL but the
 * single-use link is deliberately NOT consumed until the user presses the
 * button, so a prefetcher or an accidental reload cannot spend it. The other
 * states map one-to-one onto the backend's stable error codes.
 */
type Status = 'ready' | 'verifying' | 'success' | 'invalid' | 'expired' | 'used';

type Props = {
  token?: string | undefined;
  onBack: () => void;
  onLogin: () => void;
  onRequestNewLink: () => void;
};

const ERROR_COPY: Record<'invalid' | 'expired' | 'used', { title: string; body: string }> = {
  invalid: {
    title: 'Verification failed',
    body: 'This verification link is not valid.',
  },
  expired: {
    title: 'Link expired',
    body: 'This verification link has expired.',
  },
  used: {
    title: 'Link already used',
    body: 'This verification link has already been used.',
  },
};

function isError(status: Status): status is 'invalid' | 'expired' | 'used' {
  return status === 'invalid' || status === 'expired' || status === 'used';
}

export function EmailVerificationRoutePage({ token, onBack, onLogin, onRequestNewLink }: Props) {
  const [status, setStatus] = useState<Status>(token ? 'ready' : 'invalid');
  const [message, setMessage] = useState<string | undefined>(
    token ? undefined : 'This verification link is missing its token.',
  );

  const verify = async () => {
    if (!token) return;
    setStatus('verifying');
    setMessage(undefined);
    try {
      const res = await api.post('/api/v1/auth/verify', { token });
      setStatus('success');
      setMessage(res.data?.detail ?? res.data?.message);
    } catch (err: unknown) {
      const code = getErrorCode(err);
      setStatus(code === 'expired_token' ? 'expired' : code === 'token_used' ? 'used' : 'invalid');
      setMessage(getErrorDetail(err));
    }
  };

  const heading =
    status === 'ready'
      ? 'Verify your email'
      : status === 'verifying'
        ? 'Verifying your email'
        : status === 'success'
          ? 'Email verified'
          : ERROR_COPY[status].title;

  const body =
    status === 'ready'
      ? 'Confirm your email address to activate your account. You can sign in once it is verified.'
      : status === 'verifying'
        ? 'We are confirming your email address…'
        : status === 'success'
          ? (message ?? 'Your account is active. You can now sign in.')
          : (message ?? ERROR_COPY[status].body);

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
            <p className="tp-auth-kicker">Email verification</p>
            <h1>{heading}</h1>
            <p>{body}</p>
          </div>

          <div className="tp-auth-verification" role="status" aria-live="polite">
            {status === 'ready' && <Mail className="h-8 w-8 text-blue-600" aria-hidden="true" />}
            {status === 'verifying' && (
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" aria-hidden="true" />
            )}
            {status === 'success' && (
              <CheckCircle2 className="h-8 w-8 text-green-600" aria-hidden="true" />
            )}
            {isError(status) && (
              <MailWarning className="h-8 w-8 text-amber-600" aria-hidden="true" />
            )}
          </div>

          <div className="tp-auth-success-actions">
            {status === 'ready' && (
              <Button className="tp-auth-submit" type="button" onClick={verify}>
                Verify email address
              </Button>
            )}
            {status === 'verifying' && (
              <Button className="tp-auth-submit" type="button" disabled>
                Verifying…
              </Button>
            )}
            {status === 'success' && (
              <Button className="tp-auth-submit" type="button" onClick={onLogin}>
                Sign in
              </Button>
            )}
            {isError(status) && (
              <>
                <Button className="tp-auth-submit" type="button" onClick={onRequestNewLink}>
                  Request a new verification email
                </Button>
                <Button type="button" variant="secondary" onClick={onBack}>
                  Back to sign in
                </Button>
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
