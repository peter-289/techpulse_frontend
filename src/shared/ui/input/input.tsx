import { cn } from '../../lib/cn';
import type { InputHTMLAttributes } from 'react';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-9 w-full rounded-admin-control border border-admin-border-strong bg-admin-surface px-3 text-sm text-admin-text placeholder:text-admin-text-muted transition-colors duration-150 focus:border-admin-primary focus:outline-none focus:ring-2 focus:ring-admin-primary/40 disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
      {...props}
    />
  );
}
