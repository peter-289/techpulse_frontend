import { useQuery } from '@tanstack/react-query';
import { httpClient as api } from '@/shared/api/http-client';
import { queryKeys } from '../../../shared/lib/query/query-keys';
import {
  securityScanListWireSchema,
  securitySummaryWireSchema,
  toSecurityScan,
  type SecurityBucket,
  type SecurityScan,
} from '../model/security.schema';

export type SecurityScanList = {
  items: SecurityScan[];
  total: number;
  limit: number;
  offset: number;
};

export type SecuritySummary = {
  total: number;
  needsAction: number;
  inProgress: number;
  passed: number;
};

/** How long to wait between refreshes while a scan is still moving. */
const IN_PROGRESS_POLL_MS = 5_000;

export type UseSecurityScansOptions = {
  limit?: number;
  offset?: number;
  bucket?: SecurityBucket | null;
};

export function useSecurityScans(options: UseSecurityScansOptions = {}) {
  const { limit = 50, offset = 0, bucket = null } = options;
  return useQuery({
    queryKey: [
      ...queryKeys.software.all,
      'security-scans',
      { limit, offset, bucket },
    ] as const,
    queryFn: async (): Promise<SecurityScanList> => {
      const response = await api.get('/api/v1/security/scans', {
        params: { limit, offset, ...(bucket ? { bucket } : {}) },
      });
      const list = securityScanListWireSchema.parse(response.data);
      return {
        items: list.items.map(toSecurityScan),
        total: list.total,
        limit: list.limit,
        offset: list.offset,
      };
    },
    // While anything is waiting or scanning, keep the view current; once
    // every record has settled, stop polling.
    refetchInterval: (query) =>
      query.state.data?.items.some((item) => item.bucket === 'in_progress')
        ? IN_PROGRESS_POLL_MS
        : false,
  });
}

export function useSecuritySummary() {
  return useQuery({
    queryKey: [...queryKeys.software.all, 'security-summary'] as const,
    queryFn: async (): Promise<SecuritySummary> => {
      const response = await api.get('/api/v1/security/summary');
      const wire = securitySummaryWireSchema.parse(response.data);
      return {
        total: wire.total,
        needsAction: wire.needs_action,
        inProgress: wire.in_progress,
        passed: wire.passed,
      };
    },
    refetchInterval: (query) =>
      query.state.data && query.state.data.inProgress > 0
        ? IN_PROGRESS_POLL_MS
        : false,
  });
}