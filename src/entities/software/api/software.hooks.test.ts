import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { server } from '../../../mocks/server';
import { createWrapper, renderHook } from '../../../test/render';
import {
  buildSoftwareDownloadUrl,
  downloadSoftwareVersion,
  useSoftwareAdminSummary,
  useSoftwareSummary,
  useSoftwareDetail,
  useSoftwareList,
  useSoftwareVersion,
  useSoftwareVersions,
  useSoftwareVersionsFeed,
} from './software.queries';

describe('software query hooks', () => {
  it('loads and parses the software list', async () => {
    const { result } = renderHook(() => useSoftwareList(5), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(5);
    expect(result.current.data?.[0]).toMatchObject({ id: 'pkg-1', name: 'Package 1' });
  });

  it('loads a software detail by id', async () => {
    const { result } = renderHook(() => useSoftwareDetail('pkg-1'), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.id).toBe('pkg-1');
  });

  it('does not run detail queries without an id', () => {
    const { result } = renderHook(() => useSoftwareDetail(null), { wrapper: createWrapper() });
    expect(result.current.fetchStatus).toBe('idle');
  });

  it('unwraps tuple and data-wrapped detail payloads', async () => {
    server.use(
      http.get('/api/v1/software-management/pkg-1', () =>
        HttpResponse.json([{ id: 'pkg-1', name: 'Tuple Detail' }, 1]),
      ),
    );
    const { result } = renderHook(() => useSoftwareDetail('pkg-1'), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({ id: 'pkg-1', name: 'Tuple Detail' });

    server.use(
      http.get('/api/v1/software-management/pkg-2', () =>
        HttpResponse.json({ data: { id: 'pkg-2', name: 'Wrapped Detail' } }),
      ),
    );
    const { result: wrapped } = renderHook(() => useSoftwareDetail('pkg-2'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(wrapped.current.isSuccess).toBe(true));
    expect(wrapped.current.data).toMatchObject({ id: 'pkg-2', name: 'Wrapped Detail' });
  });

  it('loads versions for a software package', async () => {
    const { result } = renderHook(() => useSoftwareVersions('pkg-1'), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(3);
    expect(result.current.data?.[2]?.artifact_status).toBe('quarantined');
  });

  it('returns no versions for a non-array payload and skips queries without an id', async () => {
    server.use(
      http.get('/api/v1/software-management/pkg-1/versions', () =>
        HttpResponse.json({ items: [{ id: 'v1', software_id: 'pkg-1', version: '1.0.0' }] }),
      ),
    );
    const { result } = renderHook(() => useSoftwareVersions('pkg-1'), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);

    const { result: idle } = renderHook(() => useSoftwareVersions(null), {
      wrapper: createWrapper(),
    });
    expect(idle.current.fetchStatus).toBe('idle');
  });

  it('builds a flat versions feed', async () => {
    const { result } = renderHook(() => useSoftwareVersionsFeed(3), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.length).toBeGreaterThan(0);
    expect(result.current.data?.[0]?.softwareName).toBeDefined();
  });

  it('omits feed entries whose version lookup failed', async () => {
    server.use(
      http.get('/api/v1/software-management', () =>
        HttpResponse.json([
          { id: 'pkg-a', name: 'Alpha' },
          { id: 'pkg-b', name: 'Beta' },
        ]),
      ),
      http.get('/api/v1/software-management/:id/versions', ({ params }) => {
        if (params.id === 'pkg-a') {
          return HttpResponse.json([
            { id: 'v1', software_id: 'pkg-a', version: '1.0.0', is_published: true },
          ]);
        }
        return HttpResponse.json({ detail: 'Version storage unavailable' }, { status: 500 });
      }),
    );

    const { result } = renderHook(() => useSoftwareVersionsFeed(2), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([
      expect.objectContaining({ id: 'v1', version: '1.0.0', softwareName: 'Alpha' }),
    ]);
  });

  it('resolves a single version from the versions collection', async () => {
    const { result } = renderHook(() => useSoftwareVersion('pkg-1', '1.1.0'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.versionData?.version).toBe('1.1.0');

    const { result: missing } = renderHook(() => useSoftwareVersion('pkg-1', '9.9.9'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(missing.current.isSuccess).toBe(true));
    expect(missing.current.versionData).toBeNull();
  });

  it('skips the single version lookup unless both id and version are present', () => {
    const { result } = renderHook(() => useSoftwareVersion('pkg-1', null), {
      wrapper: createWrapper(),
    });
    expect(result.current.fetchStatus).toBe('idle');
  });

  it('surfaces non-404 errors from the single version lookup', async () => {
    server.use(
      http.get('/api/v1/software-management/:id/versions/:version', () =>
        HttpResponse.json({ detail: 'Version lookup failed' }, { status: 500 }),
      ),
    );
    const { result } = renderHook(() => useSoftwareVersion('pkg-1', '1.1.0'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ status: 500, message: 'Version lookup failed' });
    expect(result.current.versionData).toBeNull();
  });

  it('loads the admin summary', async () => {
    const { result } = renderHook(() => useSoftwareAdminSummary(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({ total_packages: 4, total_downloads: 1234 });
  });

  it('loads the authenticated user summary', async () => {
    const { result } = renderHook(() => useSoftwareSummary(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({ total_packages: 4, total_downloads: 1234 });
  });

  it('builds an encoded download url', () => {
    expect(buildSoftwareDownloadUrl('pkg-1', '1.0.0')).toBe(
      '/api/v1/software-management/pkg-1/versions/1.0.0/download',
    );
    expect(buildSoftwareDownloadUrl('pkg 1', 'v/1')).toContain('v%2F1');
  });

  it('triggers a browser download and cleans up the object URL', async () => {
    server.use(
      http.get('/api/v1/software-management/pkg-1/versions/1.2.0/download', () =>
        HttpResponse.text('artifact bytes'),
      ),
    );
    const createDescriptor = Object.getOwnPropertyDescriptor(window.URL, 'createObjectURL');
    const revokeDescriptor = Object.getOwnPropertyDescriptor(window.URL, 'revokeObjectURL');
    const createObjectURL = vi.fn((_blob: Blob) => 'blob:mock-download');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(window.URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURL,
    });
    Object.defineProperty(window.URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    });
    const clickedLinks: HTMLAnchorElement[] = [];
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function captureClickedLink(this: HTMLAnchorElement) {
        clickedLinks.push(this);
      });

    try {
      await downloadSoftwareVersion('pkg-1', '1.2.0');

      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(createObjectURL.mock.calls[0]?.[0]).toBeInstanceOf(Blob);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(clickedLinks).toHaveLength(1);
      const link = clickedLinks[0];
      expect(link?.href).toBe('blob:mock-download');
      expect(link?.download).toBe('pkg-1-1.2.0');
      expect(link?.isConnected).toBe(false);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-download');
    } finally {
      clickSpy.mockRestore();
      if (createDescriptor) {
        Object.defineProperty(window.URL, 'createObjectURL', createDescriptor);
      } else {
        delete (window.URL as unknown as Record<string, unknown>).createObjectURL;
      }
      if (revokeDescriptor) {
        Object.defineProperty(window.URL, 'revokeObjectURL', revokeDescriptor);
      } else {
        delete (window.URL as unknown as Record<string, unknown>).revokeObjectURL;
      }
    }
  });
});
