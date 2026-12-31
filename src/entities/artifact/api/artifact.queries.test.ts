import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../../mocks/server';
import { createWrapper, renderHook } from '../../../test/render';
import { useArtifacts } from './artifact.queries';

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

describe('useArtifacts', () => {
  it('reads the scan-decided state from the security list endpoint', async () => {
    server.use(
      http.get('/api/v1/security/scans', () =>
        HttpResponse.json({
          items: [
            scanRecord(),
            scanRecord({
              artifact_id: 'a-2',
              display_state: 'blocked',
              bucket: 'needs_action',
              next_action: 'contact_support',
            }),
          ],
          total: 2,
          limit: 50,
          offset: 0,
          bucket: null,
        }),
      ),
    );
    const { result } = renderHook(() => useArtifacts(4), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(2);
    expect(result.current.data?.[0]).toMatchObject({
      id: 'a-1',
      softwareName: 'Aurora CLI',
      displayState: 'passed',
    });
    expect(result.current.data?.[1]).toMatchObject({
      id: 'a-2',
      displayState: 'blocked',
    });
  });

  it('no longer invents rows from the software catalogue when the endpoint fails', async () => {
    // The old fallback derived fake artifacts from the catalogue on any
    // failure; a failed request must surface as an error instead.
    server.use(
      http.get('/api/v1/security/scans', () => new HttpResponse(null, { status: 500 })),
    );
    const { result } = renderHook(() => useArtifacts(4), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });

  it('reports an empty list as empty, not as fallback rows', async () => {
    server.use(
      http.get('/api/v1/security/scans', () =>
        HttpResponse.json({ items: [], total: 0, limit: 50, offset: 0, bucket: null }),
      ),
    );
    const { result } = renderHook(() => useArtifacts(4), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });
});