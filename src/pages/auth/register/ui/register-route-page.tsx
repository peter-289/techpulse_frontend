import { AlertCircle, Check, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { httpClient as api } from '@/shared/api/http-client';
import { getErrorStatus } from '@/shared/lib/api/api-error';
import { AuthLayout } from '@/features/auth/ui/auth-layout';

const schema = z.object({ fullname: z.string().trim().min(2, 'Full name is required').max(80, 'Full name is too long'), username: z.string().trim().min(1, 'Username is required'), email: z.string().trim().email('Enter a valid email address'), password: z.string().min(8, 'Password must be at least 8 characters').refine((value) => /\d/.test(value), 'Password must contain at least one digit').refine((value) => /[A-Z]/.test(value), 'Password must contain at least one uppercase letter').refine((value) => /[a-z]/.test(value), 'Password must contain at least one lowercase letter'), confirm_password: z.string().min(1, 'Please confirm your password') }).refine((values) => values.password === values.confirm_password, { path: ['confirm_password'], message: 'Passwords do not match.' });
type Values = z.infer<typeof schema>;
type Props = { onBack: () => void; onLogin: () => void };

const requirements = [['8+ characters', (value: string) => value.length >= 8], ['One uppercase letter', (value: string) => /[A-Z]/.test(value)], ['One lowercase letter', (value: string) => /[a-z]/.test(value)], ['One digit', (value: string) => /\d/.test(value)]] as const;

function registrationError(error: unknown) {
  const status = getErrorStatus(error);
  if (status === 409) return 'An account with these details already exists.';
  if (status === 429) return 'Too many attempts. Try again in a few minutes.';
  return 'Something went wrong. Please try again.';
}

export function RegisterRoutePage({ onLogin }: Props) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { fullname: '', username: '', email: '', password: '', confirm_password: '' }, mode: 'onTouched' });
  useEffect(() => { document.title = 'Create an account — Techpulse'; }, []);
  const password = form.watch('password');
  const submit = form.handleSubmit(async (values) => {
    setFeedback(null);
    try {
      const response = await api.post('/api/v1/users', { full_name: values.fullname.trim(), username: values.username.trim(), email: values.email.trim().toLowerCase(), password: values.password });
      setSuccess(response.data?.message || 'Account created. Check your inbox to verify your email before signing in.');
      form.reset();
    } catch (error) { setFeedback(registrationError(error)); }
  });
  const field = (name: keyof Values) => form.formState.errors[name]?.message;
  if (success) return <AuthLayout><div><p className="text-xs font-medium uppercase tracking-wider text-admin-success">Account created</p><h1 className="mt-3 text-2xl font-semibold leading-8 tracking-tight">Check your inbox</h1><p className="mt-4 text-sm leading-6 text-admin-text-secondary">{success}</p><button type="button" onClick={onLogin} className="mt-8 inline-flex h-11 w-full items-center justify-center rounded-admin-control bg-admin-primary px-4 text-sm font-medium text-white hover:bg-admin-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary">Sign in</button></div></AuthLayout>;
  return <AuthLayout><div><p className="text-xs font-medium uppercase tracking-wider text-admin-primary">Create an account</p><h1 className="mt-3 text-2xl font-semibold leading-8 tracking-tight">Create your Techpulse account</h1><p className="mt-2 text-sm leading-5 text-admin-text-secondary">Buy verified software or sell your own.</p>{feedback && <div role="alert" className="mt-6 flex gap-3 rounded-admin-panel border border-admin-danger bg-admin-danger-bg p-4 text-sm text-admin-danger"><AlertCircle size={18} className="shrink-0" />{feedback}</div>}<form className="mt-8 grid gap-4" onSubmit={submit} noValidate>{[['fullname', 'Full name', 'name'], ['username', 'Username', 'username'], ['email', 'Email address', 'email']].map(([name, label, autocomplete]) => <div key={name}><label htmlFor={name} className="text-sm font-medium">{label}</label><input id={name} type={name === 'email' ? 'email' : 'text'} autoComplete={autocomplete} {...form.register(name as keyof Values)} aria-invalid={Boolean(field(name as keyof Values))} className="mt-2 h-10 w-full rounded-admin-control border border-admin-border-strong bg-admin-surface px-3 text-sm outline-none focus:border-admin-primary focus:ring-2 focus:ring-admin-primary/40" />{field(name as keyof Values) && <p className="mt-1 text-xs text-admin-danger">{field(name as keyof Values)}</p>}</div>)}<div><label htmlFor="register-password" className="text-sm font-medium">Password</label><div className="relative mt-2"><input id="register-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" {...form.register('password')} className="h-10 w-full rounded-admin-control border border-admin-border-strong bg-admin-surface px-3 pr-11 text-sm outline-none focus:border-admin-primary focus:ring-2 focus:ring-admin-primary/40" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-admin-control text-admin-text-muted hover:bg-admin-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div><ul className="mt-2 grid gap-1 text-xs text-admin-text-muted" aria-label="Password requirements">{requirements.map(([label, test]) => <li key={label} className="flex gap-2"><Check size={14} className={test(password) ? 'text-admin-success' : 'text-admin-text-muted'} />{label}</li>)}</ul>{field('password') && <p className="mt-1 text-xs text-admin-danger">{field('password')}</p>}</div><div><label htmlFor="confirm-password" className="text-sm font-medium">Confirm password</label><div className="relative mt-2"><input id="confirm-password" type={showConfirm ? 'text' : 'password'} autoComplete="new-password" {...form.register('confirm_password')} className="h-10 w-full rounded-admin-control border border-admin-border-strong bg-admin-surface px-3 pr-11 text-sm outline-none focus:border-admin-primary focus:ring-2 focus:ring-admin-primary/40" /><button type="button" onClick={() => setShowConfirm((value) => !value)} aria-label={showConfirm ? 'Hide password confirmation' : 'Show password confirmation'} aria-pressed={showConfirm} className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-admin-control text-admin-text-muted hover:bg-admin-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary">{showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>{field('confirm_password') && <p className="mt-1 text-xs text-admin-danger">{field('confirm_password')}</p>}</div><button type="submit" disabled={form.formState.isSubmitting} className="mt-3 inline-flex h-11 items-center justify-center gap-2 rounded-admin-control bg-admin-primary px-4 text-sm font-medium text-white hover:bg-admin-primary-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary">{form.formState.isSubmitting && <LoaderCircle size={16} className="animate-spin" />}{form.formState.isSubmitting ? 'Creating account' : 'Create account'}</button></form><p className="mt-6 text-sm text-admin-text-secondary">Already have an account? <button type="button" onClick={onLogin} className="font-medium text-admin-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary">Sign in</button></p></div></AuthLayout>;
}
