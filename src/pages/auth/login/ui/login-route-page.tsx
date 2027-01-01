import { AlertCircle, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import qs from 'qs';
import { httpClient as authApi } from '@/shared/api/http-client';
import { getErrorStatus } from '@/shared/lib/api/api-error';
import { AuthLayout } from '@/features/auth/ui/auth-layout';

const schema = z.object({ username: z.string().trim().min(1, 'Username is required'), password: z.string().min(1, 'Password is required') });
type Values = z.infer<typeof schema>;
type Props = { onBack: () => void; onLogin: () => Promise<void> | void; onForgot: () => void; onRegister: () => void };

function errorMessage(error: unknown) {
  const status = getErrorStatus(error);
  if (status === 401 || status === 403) return 'Incorrect username or password.';
  if (status === 429) return 'Too many attempts. Try again in a few minutes.';
  return 'Something went wrong. Please try again.';
}

export function LoginRoutePage({ onForgot, onLogin, onRegister }: Props) {
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const submitIntentRef = useRef(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { username: '', password: '' }, mode: 'onTouched' });
  const usernameField = form.register('username');

  useEffect(() => { usernameRef.current?.focus(); document.title = 'Sign in — Techpulse'; }, []);

  const submit = form.handleSubmit(async (values) => {
    setNotice(null);
    try {
      await authApi.post('/api/v1/auth/login', qs.stringify(values), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
      await onLogin();
    } catch (error) {
      setNotice(errorMessage(error));
    }
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const submitEvent = event.nativeEvent as SubmitEvent;
    if (!submitIntentRef.current && !submitEvent.submitter) {
      event.preventDefault();
      return;
    }
    submitIntentRef.current = false;
    void submit(event);
  };

  const markSubmitIntent = () => { submitIntentRef.current = true; };
  // Enter-to-submit intent is recorded on the text inputs themselves (interactive
  // elements) rather than on the <form>, so keyboard users keep the behaviour and
  // no non-interactive element carries a keyboard handler.
  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) submitIntentRef.current = true;
  };

  const usernameError = form.formState.errors.username?.message;
  const passwordError = form.formState.errors.password?.message;

  return <AuthLayout>
    <div>
      <p className="text-xs font-medium uppercase tracking-wider text-admin-primary">Welcome back</p>
      <h1 className="mt-3 text-2xl font-semibold leading-8 tracking-tight">Sign in to Techpulse</h1>
      <p className="mt-2 text-sm leading-5 text-admin-text-secondary">Welcome back. Enter your details to continue.</p>
      {notice && <div role="alert" className="mt-6 flex gap-3 rounded-admin-panel border border-admin-danger bg-admin-danger-bg p-4 text-sm text-admin-danger"><AlertCircle size={18} className="shrink-0" /><span>{notice}</span></div>}
      <form className="mt-8 grid gap-5" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="username" className="text-sm font-medium">Username</label>
          <input {...usernameField} ref={(element) => { usernameField.ref(element); usernameRef.current = element; }} id="username" type="text" autoComplete="username" aria-invalid={Boolean(usernameError)} aria-describedby={usernameError ? 'username-error' : undefined} className="mt-2 h-10 w-full rounded-admin-control border border-admin-border-strong bg-admin-surface px-3 text-sm outline-none focus:border-admin-primary focus:ring-2 focus:ring-admin-primary/40" onKeyDown={handleInputKeyDown} />
          {usernameError && <p id="username-error" className="mt-1 text-xs text-admin-danger">{usernameError}</p>}
        </div>
        <div>
          <div className="flex items-center justify-between"><label htmlFor="password" className="text-sm font-medium">Password</label><button type="button" onClick={onForgot} className="text-xs font-medium text-admin-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary">Forgot password?</button></div>
          <div className="relative mt-2">
            <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" {...form.register('password')} aria-invalid={Boolean(passwordError)} aria-describedby={passwordError ? 'password-error' : undefined} className="h-10 w-full rounded-admin-control border border-admin-border-strong bg-admin-surface px-3 pr-11 text-sm outline-none focus:border-admin-primary focus:ring-2 focus:ring-admin-primary/40" onKeyDown={handleInputKeyDown} />
            <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-admin-control text-admin-text-muted hover:bg-admin-surface-muted focus-visible:outline-none focus-visible:ring-2 focus:ring-admin-primary">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
          {passwordError && <p id="password-error" className="mt-1 text-xs text-admin-danger">{passwordError}</p>}
        </div>
        <button type="submit" onClick={markSubmitIntent} disabled={form.formState.isSubmitting} className="mt-3 inline-flex h-11 items-center justify-center gap-2 rounded-admin-control bg-admin-primary px-4 text-sm font-medium text-white hover:bg-admin-primary-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary focus-visible:ring-offset-2">{form.formState.isSubmitting && <LoaderCircle size={16} />}{form.formState.isSubmitting ? 'Signing in' : 'Sign in'}</button>
      </form>
      <p className="mt-6 text-sm text-admin-text-secondary">New to Techpulse? <button type="button" onClick={onRegister} className="font-medium text-admin-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary">Create an account</button></p>
    </div>
  </AuthLayout>;
}
