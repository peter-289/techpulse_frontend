import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
type Definition = { label: string; tone: Tone };

export const statusMap: Record<string, Definition> = {
  safe: { label: 'Safe', tone: 'success' }, suspicious: { label: 'Suspicious', tone: 'warning' }, malicious: { label: 'Malicious', tone: 'danger' }, scanning: { label: 'Scanning', tone: 'info' }, 'in progress': { label: 'Scanning', tone: 'info' }, failed: { label: 'Scan failed', tone: 'danger' },
  pending: { label: 'Pending review', tone: 'warning' }, 'pending review': { label: 'Pending review', tone: 'warning' }, approved: { label: 'Approved', tone: 'success' }, rejected: { label: 'Rejected', tone: 'danger' }, 'changes requested': { label: 'Changes requested', tone: 'info' }, draft: { label: 'Draft', tone: 'neutral' },
  active: { label: 'Active', tone: 'success' }, verified: { label: 'Active', tone: 'success' }, 'pending verification': { label: 'Pending verification', tone: 'warning' }, suspended: { label: 'Suspended', tone: 'danger' }, deactivated: { label: 'Deactivated', tone: 'neutral' }, completed: { label: 'Completed', tone: 'success' }, refunded: { label: 'Refunded', tone: 'neutral' },
};

const toneClasses: Record<Tone, string> = { success: 'border-admin-success/25 bg-admin-success-bg text-admin-success', warning: 'border-admin-warning/25 bg-admin-warning-bg text-admin-warning', danger: 'border-admin-danger/25 bg-admin-danger-bg text-admin-danger', info: 'border-admin-info/25 bg-admin-info-bg text-admin-info', neutral: 'border-admin-border bg-admin-neutral-bg text-admin-neutral' };

export function StatusBadge({ value, label, className }: { value: ReactNode; label?: string; className?: string }) {
  const definition = statusMap[String(value).trim().toLowerCase()];
  return <span className={cn('inline-flex min-h-6 items-center rounded-admin-control border px-2 text-xs font-medium', toneClasses[definition?.tone ?? 'neutral'], className)}>{label ?? definition?.label ?? String(value)}</span>;
}
