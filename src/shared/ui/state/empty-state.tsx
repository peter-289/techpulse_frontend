import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({
  title = 'Nothing here yet',
  message = 'There is no data to display at the moment.',
  icon,
  action,
}: {
  title?: string;
  message?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
      <span className="flex h-9 w-9 items-center justify-center border border-admin-border bg-admin-surface-muted text-admin-text-secondary" aria-hidden="true">
        {icon ?? <Inbox size={18} />}
      </span>
      <div>
        <p className="text-sm font-semibold text-admin-text">{title}</p>
        <p className="mt-1 max-w-sm text-sm text-admin-text-secondary">{message}</p>
      </div>
      {action}
    </div>
  );
}
