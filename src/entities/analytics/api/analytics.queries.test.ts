import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { queryKeys } from '../../../shared/lib/query/query-keys';
import { server } from '../../../mocks/server';
import { createTestQueryClient, createWrapper, renderHook } from '../../../test/render';
import { useAnalytics } from './analytics.queries';

const validPayload = {
  range_days: 90,
  generated_at: '2027-01-02T12:00:00+00:00',
  totals: {
    downloads: 3,
    all_time_downloads: 42,
    active_software: 2,
    catalogue_size: 5,
  },
  series: [
    { date: '2026-12-31', downloads: 1 },
    { date: '2027-01-01', downloads: 2 },
  ],
  top_software: [{ software_id: 'pkg-1', name: 'Sonic Booster', downloads: 3 }],
};

describe('useAnalytics', () => {
  it('requests the selected range and parses the analytics payload under a dedicated key', async () => {
    let requestedDays: string | null = null;
    server.use(
      http.get('/api/v1/analytics', ({ request }) => {
        requestedDays = new URL(request.url).searchParams.get('days');
        return HttpResponse.json(validPayload);
      }),
    );
    const queryClient = createTestQueryClient();
    const { result } = renderHook(() => useAnalytics(90), {
      wrapper: createWrapper(queryClient),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(requestedDays).toBe('90');
    expect(result.current.data).toEqual(validPayload);
    expect(queryKeys.analytics.report(90)).toEqual(['analytics', 'report', { days: 90 }]);
    expect(
      queryClient.getQueryCache().find({ queryKey: queryKeys.analytics.report(90) }),
    ).toBeDefined();
  });

  it('defaults to the last 30 days and returns the endpoint contract from the mock handler', async () => {
    const { result } = renderHook(() => useAnalytics(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.range_days).toBe(30);
    expect(result.current.data?.series).toHaveLength(30);
    expect(
      result.current.data?.series.reduce((sum, point) => sum + point.downloads, 0),
    ).toBe(result.current.data?.totals.downloads);
  });

  it('rejects an empty payload instead of parsing it as zeros', async () => {
    server.use(http.get('/api/v1/analytics', () => HttpResponse.json({})));
    const { result } = renderHook(() => useAnalytics(7), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });

  it.each([
    ['a missing totals object', { ...validPayload, totals: undefined }],
    [
      'a negative count',
      {
        ...validPayload,
        totals: { ...validPayload.totals, downloads: -1 },
      },
    ],
    ['an unsupported range', { ...validPayload, range_days: 12 }],
    [
      'a malformed date',
      {
        ...validPayload,
        series: [{ date: 'not-a-date', downloads: 1 }],
      },
    ],
  ])('rejects %s', async (_label, invalidPayload) => {
    server.use(
      http.get('/api/v1/analytics', () => HttpResponse.json(invalidPayload)),
    );
    const { result } = renderHook(() => useAnalytics(90), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });

  it('surfaces a request failure as an error without falling back to the catalogue', async () => {
    server.use(
      http.get('/api/v1/analytics', () =>
        HttpResponse.json({ detail: 'Server error' }, { status: 500 }),
      ),
    );
    const { result } = renderHook(() => useAnalytics(7), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });
});
