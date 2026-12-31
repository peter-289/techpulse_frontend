import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../../mocks/server';
import { createWrapper, renderHook } from '../../../test/render';
import { useSecurityScans, useSecuritySummary } from './security.queries';

function envelope(items: unknown[] = [], total = items.length) {
  return { items, total, limit: 50, offset: 0, bucket: null };
}

function scanRecord(overrides: Record<string, unknown> = {}) {
  return {
    artifact_id: 'a-1',
    scan_job_id: 'j-1',
    software_id: 's-1',
    software_name: 'Aurora CLI',
    version: '1.2.0',
    file_name: 'aurora.tar.gz',
    sha256: 'f'.repeat(64),
    size_bytes: 2048,
    display_state: 'passed',
    bucket: 'passed',
    next_action: 'none',
    uploaded_at: '2026-12-20T09:00:00Z',
    last_activity_at: '2026-12-28T16:30:00Z',
    scan_completed_at: '2026-12-28T16:00:00Z',
    ...overrides,
  };
}

describe('useSecurityScans', () => {
  it('parses the paged envelope into scan records', async () => {
    server.use(
      http.get('/api/v1/security/scans', () =>
        HttpResponse.json(envelope([scanRecord(), scanRecord({ artifact_id: 'a-2', bucket: 'needs_action', display_state: 'blocked', next_action: 'contact_support' })], 2)),
      ),
    );
    const { result } = renderHook(() => useSecurityScans(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.total).toBe(2);
    expect(result.current.data?.items).toHaveLength(2);
    expect(result.current.data?.items[0]).toMatchObject({
      artifactId: 'a-1',
      displayState: 'passed',
    });
  });

  it('sends the bucket filter to the server', async () => {
    let seenBucket: string | null = 'unset';
    server.use(
      http.get('/api/v1/security/scans', ({ request }) => {
        seenBucket = new URL(request.url).searchParams.get('bucket');
        return HttpResponse.json(envelope());
      }),
    );
    const { result } = renderHook(() => useSecurityScans({ bucket: 'needs_action' }), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(seenBucket).toBe('needs_action');
  });

  it('surfaces a failure instead of reporting zero records', async () => {
    server.use(
      http.get('/api/v1/security/scans', () => new HttpResponse(null, { status: 500 })),
    );
    const { result } = renderHook(() => useSecurityScans(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });
});

describe('useSecuritySummary', () => {
  it('parses the bucket counts', async () => {
    server.use(
      http.get('/api/v1/security/summary', () =>
        HttpResponse.json({ total: 8, needs_action: 4, in_progress: 2, passed: 2 }),
      ),
    );
    const { result } = renderHook(() => useSecuritySummary(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({
      total: 8,
      needsAction: 4,
      inProgress: 2,
      passed: 2,
    });
  });

  it('surfaces a failure instead of reporting zero counts', async () => {
    server.use(
      http.get('/api/v1/security/summary', () => new HttpResponse(null, { status: 503 })),
    );
    const { result } = renderHook(() => useSecuritySummary(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });
});