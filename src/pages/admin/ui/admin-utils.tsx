import type { ReactNode } from 'react';
import { StatusBadge } from './components/status-badge';

export const toDate = (value: string | number | Date): string =>
  new Date(value).toLocaleString();

export function Pill({ value }: { value: ReactNode }) {
  return <StatusBadge value={value} />;
}
