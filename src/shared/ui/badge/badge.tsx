import { cn } from '../../lib/cn';
import type { HTMLAttributes } from 'react';

type Variant = 'default' | 'success' | 'warning' | 'danger' | 'info';

const variantMap: Record<Variant, string> = {
  default: 'border-admin-border bg-admin-neutral-bg text-admin-neutral',
  success: 'border-admin-success bg-admin-success-bg text-admin-success',
  warning: 'border-admin-warning bg-admin-warning-bg text-admin-warning',
  danger: 'border-admin-danger bg-admin-danger-bg text-admin-danger',
  info: 'border-admin-info bg-admin-info-bg text-admin-info',
};

export function Badge({
  className,
  children,
  variant = 'default',
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-admin-control border px-2 py-0.5 text-xs font-medium',
        variantMap[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
