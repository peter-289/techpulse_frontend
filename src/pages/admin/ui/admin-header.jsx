import React from 'react';
import { Bell, Search } from 'lucide-react';
import { toDate } from './admin-utils';

export default function AdminHeader({
  isSuperAdmin,
  unread,
  lastSyncAt,
  title,
  description,
  search,
  onSearchChange,
  onOpenAlerts,
}) {
  return (
    <header className="sticky top-0 z-10 flex min-h-14 flex-wrap items-end justify-between gap-4 border-b border-admin-border bg-admin-bg py-4">
      <div className="min-w-0">
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-admin-primary">Administration</p>
        <h1 className="text-2xl font-semibold leading-8 tracking-tight text-admin-text">{title || 'Admin Dashboard'}</h1>
        <p className="mt-1 max-w-2xl text-sm leading-5 text-admin-text-secondary">{description || 'Operate and monitor the TechPulse marketplace.'}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-admin-text-muted">
          <span>{isSuperAdmin ? 'Super Admin privileges' : 'Admin privileges'}</span>
          <span className={`rounded-admin-control border px-2 py-1 font-medium ${unread > 0 ? 'border-admin-warning/30 bg-admin-warning-bg text-admin-warning' : 'border-admin-success/30 bg-admin-success-bg text-admin-success'}`}>
            {unread > 0 ? 'Incident mode' : 'Operational mode'}
          </span>
          <span>Last sync: {lastSyncAt ? toDate(lastSyncAt) : 'syncing...'}</span>
        </div>
      </div>
      <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
        <label htmlFor="admin-search" className="text-xs font-medium text-admin-text-secondary">Search workspace</label>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="adm-shared-search relative min-w-0 flex-1 sm:w-72">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-admin-text-muted" aria-hidden="true" />
            <input id="admin-search" type="search" value={search} onChange={(e) => onSearchChange(e.target.value)} placeholder="Users, software, logs" className="adm-shared-search-input h-9 w-full rounded-admin-control border border-admin-border-strong bg-admin-surface pl-9 pr-3 text-sm text-admin-text outline-none placeholder:text-admin-text-muted focus:border-admin-primary focus:ring-2 focus:ring-admin-primary/40" />
          </div>
          <button type="button" className="inline-flex h-9 items-center gap-2 rounded-admin-control border border-admin-border-strong bg-admin-surface px-3 text-sm font-medium text-admin-text transition-colors duration-150 hover:border-admin-primary hover:text-admin-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-primary" onClick={onOpenAlerts}>
            <Bell size={15} aria-hidden="true" /> <span>Alerts</span>{unread > 0 && <strong className="grid min-w-5 place-items-center rounded-full bg-admin-danger px-1 text-xs text-white">{unread}</strong>}
          </button>
        </div>
      </div>
    </header>
  );
}
