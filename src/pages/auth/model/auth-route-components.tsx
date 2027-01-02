import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { httpClient as authApi } from '@/shared/api/http-client';
import { useSessionStore } from '../../../processes/auth/model/session-store';
import { ROUTE_PATHS, readEmailToken } from '../../../app/router/route-paths';
import { LandingRoutePage } from '../../public/landing/ui/landing-route-page';
import { RegisterRoutePage } from '../register/ui/register-route-page';
import { LoginRoutePage } from '../login/ui/login-route-page';
import { ForgotPasswordRoutePage } from '../forgot-password/ui/forgot-password-route-page';
import { CheckEmailRoutePage } from '../check-email/ui/check-email-route-page';
import { PasswordResetRoutePage } from '../password-reset/ui/password-reset-route-page';
import { EmailVerificationRoutePage } from '../email-verification/ui/email-verification-route-page';

/**
 * Read the emailed token from the URL fragment (`#token=...`) exactly once, then
 * strip the fragment and any query from the address bar so the token does not
 * linger in browser history or get copied along with the page URL.
 *
 * Reading is not consuming: the token is only spent when the user presses the
 * page's action button, so a reload, a prefetcher, or a shared link cannot burn
 * a single-use token.
 */
function useEmailTokenFromFragment(canonicalPath: string): string | undefined {
  const location = useLocation();
  const navigate = useNavigate();
  const [token] = useState(() => readEmailToken(location.hash));
  const stripped = useRef(false);
  useEffect(() => {
    if (stripped.current) return;
    stripped.current = true;
    if (location.hash || location.search) {
      navigate(canonicalPath, { replace: true });
    }
  }, [navigate, location.hash, location.search, canonicalPath]);
  return token;
}

export function LandingRoute() {
  const navigate = useNavigate();
  return <LandingRoutePage onRegister={() => navigate(ROUTE_PATHS.register)} onLogin={() => navigate(ROUTE_PATHS.login)} />;
}

export function RegisterRoute() {
  const navigate = useNavigate();
  return <RegisterRoutePage onBack={() => navigate(ROUTE_PATHS.landing)} onLogin={() => navigate(ROUTE_PATHS.login)} />;
}

export function ForgotPasswordRoute() {
  const navigate = useNavigate();
  return <ForgotPasswordRoutePage onBack={() => navigate(ROUTE_PATHS.login)} onCheckEmail={() => navigate(ROUTE_PATHS.checkEmail)} />;
}

export function CheckEmailRoute() {
  const navigate = useNavigate();
  return <CheckEmailRoutePage onBack={() => navigate(ROUTE_PATHS.login)} />;
}

export function PasswordResetRoute() {
  const navigate = useNavigate();
  const token = useEmailTokenFromFragment(ROUTE_PATHS.passwordReset);
  return (
    <PasswordResetRoutePage
      token={token}
      onBack={() => navigate(ROUTE_PATHS.login)}
      onSuccess={() => navigate(ROUTE_PATHS.login, { replace: true })}
      onRequestNewLink={() => navigate(ROUTE_PATHS.forgotPassword)}
    />
  );
}

export function EmailVerificationRoute() {
  const navigate = useNavigate();
  const token = useEmailTokenFromFragment(ROUTE_PATHS.emailVerification);
  return (
    <EmailVerificationRoutePage
      token={token}
      onBack={() => navigate(ROUTE_PATHS.login)}
      onLogin={() => navigate(ROUTE_PATHS.login)}
      onRequestNewLink={() => navigate(ROUTE_PATHS.register)}
    />
  );
}

export function LoginRoute() {
  const navigate = useNavigate();
  const location = useLocation();
  const isLoggedIn = useSessionStore((s) => s.isLoggedIn);
  const isHydrated = useSessionStore((s) => s.isHydrated);
  const setSession = useSessionStore((s) => s.setSession);

  useEffect(() => {
    if (!isHydrated || !isLoggedIn) return;
    const profile = useSessionStore.getState().user;
    navigate(String(profile?.role || '').toLowerCase() === 'admin' ? ROUTE_PATHS.admin : ROUTE_PATHS.workspaceOverview, { replace: true });
  }, [isHydrated, isLoggedIn, navigate]);

  const onLogin = async () => {
    try {
      const res = await authApi.get('/api/v1/users/me');
      const profile = res.data || null;
      setSession(profile);
      const from = (location.state as { from?: string } | null)?.from;
      if (from) {
        navigate(from, { replace: true });
      } else if (String(profile?.role || '').toLowerCase() === 'admin') {
        navigate(ROUTE_PATHS.admin, { replace: true });
      } else {
        navigate(ROUTE_PATHS.workspaceOverview, { replace: true });
      }
    } catch {
      setSession(null);
      throw new Error('Unable to restore the authenticated session after login.');
    }
  };

  return (
    <LoginRoutePage
      onBack={() => navigate(ROUTE_PATHS.landing)}
      onLogin={onLogin}
      onForgot={() => navigate(ROUTE_PATHS.forgotPassword)}
      onRegister={() => navigate(ROUTE_PATHS.register)}
    />
  );
}
