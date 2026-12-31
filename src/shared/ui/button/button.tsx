import { cn } from '../../lib/cn';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'border border-admin-primary bg-admin-primary text-white hover:bg-admin-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary/40 focus-visible:ring-offset-2',
  secondary: 'border border-admin-border-strong bg-admin-surface text-admin-text hover:bg-admin-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary/40 focus-visible:ring-offset-2',
  ghost: 'border border-transparent bg-transparent text-admin-text-secondary hover:bg-admin-surface-muted hover:text-admin-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary/40 focus-visible:ring-offset-2',
  danger: 'border border-admin-danger bg-admin-danger text-white hover:bg-admin-danger/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-danger/40 focus-visible:ring-offset-2',
};

const sizes: Record<Size, string> = {
  sm: 'min-h-8 px-3 py-1.5 text-xs rounded-admin-control',
  md: 'min-h-9 px-3 py-2 text-sm rounded-admin-control',
  lg: 'min-h-11 px-5 py-3 text-sm rounded-admin-control',
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium leading-none transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        sizes[size],
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
