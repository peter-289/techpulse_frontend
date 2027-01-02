import { useQuery } from '@tanstack/react-query';
import { httpClient as api } from '@/shared/api/http-client';
import { queryKeys } from '@/shared/lib/query/query-keys';
import {
  analyticsSummarySchema,
  type AnalyticsDays,
  type AnalyticsSummary,
} from '../model/analytics.schema';

async function fetchAnalytics(days: AnalyticsDays): Promise<AnalyticsSummary> {
  const response = await api.get('/api/v1/analytics', { params: { days } });
  return analyticsSummarySchema.parse(response.data);
}

export function useAnalytics(days: AnalyticsDays = 30) {
  return useQuery({
    queryKey: queryKeys.analytics.report(days),
    queryFn: () => fetchAnalytics(days),
  });
}
