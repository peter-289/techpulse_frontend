import { act, waitFor } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { server } from '../../../mocks/server';
import { createTestQueryClient, createWrapper, renderHook } from '../../../test/render';
import { useAdminDashboardData } from './admin-dashboard.queries';

const dayKey = (value: string) => new Date(value).toISOString().slice(0, 10);
const lastNDays = (n: number) =>
  Array.from({ length: n }).map((_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (n - 1 - i));
    return dayKey(date.toISOString());
  });

function waitForDashboardSettled(queryClient: QueryClient) {
  return new Promise<void>((resolve) => {
    const cache = queryClient.getQueryCache();
    const check = () => {
      const state = cache.find({ queryKey: ['admin', 'dashboard'] })?.state;
      if (state && state.status !== 'pending') {
        unsubscribe();
        resolve();
      }
    };
    const unsubscribe = cache.subscribe(check);
    check();
  });
}

async function renderDashboard() {
  const queryClient = createTestQueryClient();
  const rendered = renderHook(() => useAdminDashboardData(), {
    wrapper: createWrapper(queryClient),
  });
  await act(async () => {
    await waitForDashboardSettled(queryClient);
  });
  return rendered;
}

describe('useAdminDashboardData', () => {
  it('assembles the dashboard from server data', async () => {
    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.users).toHaveLength(1);
    });
    expect(result.current.users).toHaveLength(1);
    expect(result.current.software).toHaveLength(2);
    expect(result.current.summary).toMatchObject({ total_packages: 4 });
    expect(result.current.lastSyncAt).toBeTruthy();
    expect(result.current.feedback).toBeNull();
  });

  it('applies optimistic user and software updates', async () => {
    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.users).toHaveLength(1);
      expect(result.current.software).toHaveLength(2);
    });

    await act(async () => {
      await result.current.updateUserStatus('user-1', 'Suspended');
    });
    await act(async () => {
      await result.current.assignUserRole('user-1', 'admin');
    });
    await act(async () => {
      await result.current.approveSoftware('pkg-1');
      await result.current.rejectSoftware('pkg-1');
      await result.current.quarantineSoftware('pkg-1');
    });
    expect(result.current.feedback).toBeNull();
  });

  it('surfaces a feedback error and refetches when an action fails', async () => {
    server.use(
      http.patch('/api/v1/admin/users/:id', () =>
        HttpResponse.json({ detail: 'Nope' }, { status: 500 }),
      ),
    );
    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.users).toHaveLength(1);
    });

    await act(async () => {
      await result.current.updateUserStatus('user-1', 'Suspended');
    });
    await waitFor(() => expect(result.current.feedback).not.toBeNull());
    expect(result.current.feedback).toMatchObject({
      variant: 'error',
      title: 'Action failed',
      message: 'Nope',
    });
  });

  it('acknowledges a notification', async () => {
    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.notifications).toHaveLength(2);
    });

    await act(async () => {
      await result.current.markNotificationRead({ id: 'n1', apiId: 'a1', unread: true });
    });
    expect(result.current.feedback).toBeNull();
  });

  it('maps sparse admin records, event categories and daily series', async () => {
    const days = lastNDays(12);
    const today = days[days.length - 1];
    const old = '2020-01-05T12:00:00.000Z';
    const eventTypeCases: Array<[string, string]> = [
      ['software.updated', 'domain'],
      ['version.created', 'domain'],
      ['artifact.uploaded', 'domain'],
      ['download.completed', 'domain'],
      ['publish.requested', 'domain'],
      ['scan.started', 'domain'],
      ['auth.challenge', 'security'],
      ['access.granted', 'security'],
      ['login.attempt', 'security'],
      ['failed.job', 'security'],
      ['denied.request', 'security'],
      ['cookie.saved', 'system'],
      ['consent.updated', 'system'],
      ['misc.event', 'audit'],
      ['', 'audit'],
    ];
    const mappedEvents = eventTypeCases.map(([eventType], index) => ({
      id: `ev-type-${index}`,
      event_type: eventType,
      method: 'GET',
      path: `/api/v1/misc/${index}`,
      actor_username: 'ada',
      success: true,
      occurred_at: old,
    }));

    server.use(
      http.get('/api/v1/admin/users', () =>
        HttpResponse.json([
          { id: 'u-username', username: 'ghost' },
          { id: 'u-id-only' },
          {
            id: 'u-rich',
            full_name: 'Ada',
            email: 'ada@example.test',
            role: 'ADMIN',
            status: 'VERIFIED',
            created_at: `${today}T08:00:00.000Z`,
          },
        ]),
      ),
      http.get('/api/v1/admin/software/packages', () =>
        HttpResponse.json([
          { id: 42 },
          {
            package_id: 'pkg-b',
            name: 'Beta',
            latest_version: '2.0.0',
            owner_id: 'owner-b',
            created_at: `${today}T09:00:00.000Z`,
            status: 'ACTIVE',
            download_count: 5,
            is_flagged: true,
          },
          { package_id: 'pkg-c', updated_at: `${today}T10:00:00.000Z` },
          { package_id: 'pkg-d', name: 'Flagged', virus_flagged: true },
        ]),
      ),
      http.get('/api/v1/admin/alerts', () =>
        HttpResponse.json({
          count: 2,
          items: [
            { id: 'a-sparse' },
            {
              id: 'a-full',
              title: 'Review required',
              description: 'Details',
              severity: 'high',
              acknowledged: true,
              created_at: `${today}T11:00:00.000Z`,
            },
          ],
        }),
      ),
      http.get('/api/v1/admin/audit-events', () =>
        HttpResponse.json({
          count: mappedEvents.length + 7,
          items: [
            ...mappedEvents,
            { id: 'ev-minimal' },
            {
              id: 'ev-auth-failed',
              event_type: 'auth.login.failed',
              method: 'POST',
              path: '/api/v1/auth/login',
              success: false,
              occurred_at: old,
            },
            {
              id: 'ev-error',
              event_type: 'worker.error',
              method: 'POST',
              path: '/api/v1/worker',
              actor_user_id: 'user-2',
              success: false,
              occurred_at: old,
            },
            {
              id: 'ev-neutral',
              event_type: 'system.notice',
              method: 'PATCH',
              path: '/api/v1/system',
              actor_username: 'ada',
              success: false,
              occurred_at: old,
            },
            {
              id: 'ev-download',
              event_type: 'software.download',
              method: 'GET',
              path: '/api/v1/software-management/pkg-1/download',
              actor_user_id: 'user-9',
              success: true,
              occurred_at: `${today}T12:00:00.000Z`,
            },
            {
              id: 'ev-old-download',
              event_type: 'software.download',
              method: 'GET',
              path: '/api/v1/old/download',
              actor_user_id: 'user-old',
              occurred_at: '2020-01-01T00:00:00.000Z',
            },
            {
              id: 'ev-today-anon',
              event_type: 'software.download',
              method: 'GET',
              path: '/api/v1/software-management/nope',
              occurred_at: `${today}T13:00:00.000Z`,
            },
          ],
        }),
      ),
    );

    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.users).toHaveLength(3);
    });

    expect(result.current.users).toEqual([
      {
        id: 'u-username',
        name: 'ghost',
        email: 'N/A',
        role: 'Viewer',
        status: 'UNAPPROVED',
        lastActive: null,
        registered: null,
      },
      {
        id: 'u-id-only',
        name: 'User u-id-only',
        email: 'N/A',
        role: 'Viewer',
        status: 'UNAPPROVED',
        lastActive: null,
        registered: null,
      },
      {
        id: 'u-rich',
        name: 'Ada',
        email: 'ada@example.test',
        role: 'ADMIN',
        status: 'VERIFIED',
        lastActive: `${today}T08:00:00.000Z`,
        registered: `${today}T08:00:00.000Z`,
      },
    ]);

    expect(result.current.software).toMatchObject([
      {
        id: 42,
        name: 'Package',
        version: 'N/A',
        owner: 'Unknown',
        status: null,
        downloads: 0,
        virusFlagged: false,
      },
      {
        id: 'pkg-b',
        name: 'Beta',
        version: '2.0.0',
        owner: 'owner-b',
        uploadDate: `${today}T09:00:00.000Z`,
        status: 'ACTIVE',
        downloads: 5,
        virusFlagged: true,
      },
      {
        id: 'pkg-c',
        name: 'Package',
        version: 'N/A',
        owner: 'Unknown',
        uploadDate: `${today}T10:00:00.000Z`,
        status: null,
        downloads: 0,
        virusFlagged: false,
      },
      {
        id: 'pkg-d',
        name: 'Flagged',
        version: 'N/A',
        owner: 'Unknown',
        status: null,
        downloads: 0,
        virusFlagged: true,
      },
    ]);
    for (const item of result.current.software) {
      expect(Number.isNaN(Date.parse(item.uploadDate))).toBe(false);
    }

    expect(result.current.notifications).toHaveLength(2);
    expect(result.current.notifications[0]).toMatchObject({
      id: 'a-sparse',
      apiId: 'a-sparse',
      title: 'Alert',
      message: 'Alert details unavailable.',
      severity: 'Info',
      unread: true,
    });
    expect(Number.isNaN(Date.parse(result.current.notifications[0]?.time))).toBe(false);
    expect(result.current.notifications[1]).toEqual({
      id: 'a-full',
      apiId: 'a-full',
      title: 'Review required',
      message: 'Details',
      severity: 'high',
      unread: false,
      time: `${today}T11:00:00.000Z`,
    });

    const mappedLogs = result.current.logs.slice(0, eventTypeCases.length);
    expect(mappedLogs.map((log) => log.type)).toEqual(
      eventTypeCases.map(([eventType]) => eventType || 'Audit event'),
    );
    expect(mappedLogs.map((log) => log.category)).toEqual(
      eventTypeCases.map(([, category]) => category),
    );
    expect(mappedLogs[0]).toMatchObject({
      id: 'ev-type-0',
      type: 'software.updated',
      category: 'domain',
      actor: 'ada',
      details: 'GET /api/v1/misc/0',
      severity: 'Info',
      time: old,
    });

    const logById = new Map(result.current.logs.map((log) => [log.id, log]));
    expect(logById.get('ev-minimal')).toMatchObject({
      type: 'Audit event',
      category: 'audit',
      actor: 'System',
      details: 'Event details unavailable.',
      severity: 'Info',
    });
    expect(Number.isNaN(Date.parse(logById.get('ev-minimal')?.time ?? ''))).toBe(false);
    expect(logById.get('ev-auth-failed')).toMatchObject({
      category: 'security',
      actor: 'System',
      severity: 'Warning',
    });
    expect(logById.get('ev-error')).toMatchObject({
      category: 'audit',
      actor: 'user-2',
      details: 'POST /api/v1/worker',
      severity: 'Warning',
    });
    expect(logById.get('ev-neutral')).toMatchObject({
      category: 'audit',
      severity: 'Info',
    });

    expect(result.current.series.users).toHaveLength(12);
    expect(result.current.series.users[result.current.series.users.length - 1]).toBe(1);
    expect(result.current.series.users.slice(0, -1).every((count: number) => count === 0)).toBe(true);
    expect(result.current.series.downloads).toHaveLength(12);
    expect(result.current.series.downloads[result.current.series.downloads.length - 1]).toBe(1);
    expect(result.current.series.downloads.slice(0, -1).every((count: number) => count === 0)).toBe(true);
    expect(result.current.series.sessions).toHaveLength(12);
    expect(result.current.series.sessions[result.current.series.sessions.length - 1]).toBe(1);
    expect(result.current.series.sessions.slice(0, -1).every((count: number) => count === 0)).toBe(true);
  });

  it('ignores non-array user and package payloads and missing alert or audit items', async () => {
    server.use(
      http.get('/api/v1/admin/users', () => HttpResponse.json({ detail: 'not a list' })),
      http.get('/api/v1/admin/software/packages', () => HttpResponse.json({ detail: 'not a list' })),
      http.get('/api/v1/admin/alerts', () => HttpResponse.json({ count: 0 })),
      http.get('/api/v1/admin/audit-events', () => HttpResponse.json({})),
    );

    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.summary).toMatchObject({ total_packages: 4 });
    });

    expect(result.current.users).toEqual([]);
    expect(result.current.software).toEqual([]);
    expect(result.current.notifications).toEqual([]);
    expect(result.current.logs).toEqual([]);
    expect(result.current.summary).toMatchObject({ total_packages: 4 });
    expect(result.current.series.users).toEqual(Array(12).fill(0));
    expect(result.current.series.downloads).toEqual(Array(12).fill(0));
    expect(result.current.series.sessions).toEqual(Array(12).fill(0));
    expect(result.current.feedback).toBeNull();
  });

  it('falls back to the software summary when the overview request fails', async () => {
    server.use(
      http.get('/api/v1/admin/overview', () =>
        HttpResponse.json({ detail: 'Overview unavailable' }, { status: 503 }),
      ),
    );

    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.summary).toMatchObject({ total_packages: 4 });
    });

    expect(result.current.summary).toMatchObject({
      total_packages: 4,
      total_versions: 9,
      published_versions: 6,
      total_downloads: 1234,
    });
    expect(result.current.feedback).toBeNull();
  });

  it('allows a null summary when overview and software summary are both empty', async () => {
    server.use(
      http.get('/api/v1/admin/overview', () =>
        HttpResponse.json({ detail: 'Overview unavailable' }, { status: 503 }),
      ),
      http.get('/api/v1/admin/software/summary', () => HttpResponse.json(null)),
    );

    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.users).toHaveLength(1);
    });

    expect(result.current.summary).toBeNull();
    expect(result.current.feedback).toBeNull();
    expect(result.current.users).toHaveLength(1);
  });

  it('reports dashboard load failures using the server detail', async () => {
    server.use(
      http.get('/api/v1/admin/users', () =>
        HttpResponse.json({ detail: 'Admin database unavailable' }, { status: 500 }),
      ),
    );

    const { result } = await renderDashboard();
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.feedback).toEqual({
      variant: 'error',
      title: 'Failed to load admin data',
      message: 'Admin database unavailable',
    });
    expect(result.current.users).toEqual([]);
  });

  it('uses the generic dashboard error message when the server returns an empty detail', async () => {
    server.use(
      http.get('/api/v1/admin/users', () =>
        HttpResponse.json({ detail: '' }, { status: 500 }),
      ),
    );

    const { result } = await renderDashboard();
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.feedback).toEqual({
      variant: 'error',
      title: 'Failed to load admin data',
      message: 'Unable to fetch admin dashboard data.',
    });
  });

  it('marks matching notifications read and leaves other notifications untouched', async () => {
    const alerts = [
      {
        id: 'a1',
        title: 'First',
        description: 'First alert',
        severity: 'high',
        acknowledged: false,
        created_at: '2026-01-01T00:00:00Z',
      },
      {
        id: 'a2',
        title: 'Second',
        description: 'Second alert',
        severity: 'low',
        acknowledged: false,
        created_at: '2026-01-01T00:00:00Z',
      },
    ];
    server.use(
      http.get('/api/v1/admin/alerts', () => HttpResponse.json({ count: alerts.length, items: alerts })),
      http.patch('/api/v1/admin/alerts/:id/ack', ({ params }) => {
        const alert = alerts.find((item) => item.id === params.id);
        if (alert) alert.acknowledged = true;
        return HttpResponse.json({ ok: true });
      }),
    );

    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.notifications).toHaveLength(2);
    });

    await act(async () => {
      await result.current.markNotificationRead({ id: 'a1', apiId: 'a1', unread: true });
    });
    await waitFor(() =>
      expect(result.current.notifications.map((item) => [item.id, item.unread])).toEqual([
        ['a1', false],
        ['a2', true],
      ]),
    );
  });

  it('marks notifications read locally when there is no alert id to acknowledge', async () => {
    const ackCalls: string[] = [];
    server.use(
      http.patch('/api/v1/admin/alerts/:id/ack', ({ params }) => {
        ackCalls.push(String(params.id));
        return HttpResponse.json({ ok: true });
      }),
    );

    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.notifications).toHaveLength(2);
    });

    await act(async () => {
      await result.current.markNotificationRead({ id: 'a1', apiId: null, unread: true });
    });
    expect(ackCalls).toEqual([]);
    expect(result.current.notifications.find((item) => item.id === 'a1')?.unread).toBe(false);
  });

  it('marks a notification read locally when the acknowledgement request fails', async () => {
    server.use(
      http.patch('/api/v1/admin/alerts/:id/ack', () =>
        HttpResponse.json({ detail: 'Alert service unavailable' }, { status: 500 }),
      ),
    );
    const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => undefined);

    try {
      const { result } = await renderDashboard();
      await waitFor(() => {
        expect(result.current.loading).toBe(false);
        expect(result.current.notifications).toHaveLength(2);
      });

      await act(async () => {
        await result.current.markNotificationRead({ id: 'a1', apiId: 'a1', unread: true });
      });
      expect(result.current.notifications.find((item) => item.id === 'a1')?.unread).toBe(false);
      expect(result.current.feedback).toBeNull();
      expect(debugSpy).toHaveBeenCalled();
    } finally {
      debugSpy.mockRestore();
    }
  });

  it('sends the matching software review action and shows the optimistic status', async () => {
    const patches: Array<{ id: string; body: unknown }> = [];
    server.use(
      http.patch('/api/v1/admin/software/packages/:id', async ({ params, request }) => {
        patches.push({ id: String(params.id), body: await request.json() });
        return HttpResponse.json({ ok: true });
      }),
    );

    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.software).toHaveLength(2);
    });

    const cases = [
      ['Quarantined', 'quarantine'],
      ['Rejected', 'reject'],
      ['Approved', 'approve'],
    ] as const;
    for (const [status, decision] of cases) {
      let pending: Promise<void> | undefined;
      act(() => {
        pending = result.current.updateSoftwareStatus('pkg-1', status);
      });
      expect(
        result.current.software.find((item) => item.id === 'pkg-1')?.status,
      ).toBe(status);
      await act(async () => {
        await pending;
      });
      expect(patches.at(-1)).toEqual({ id: 'pkg-1', body: { action: decision } });
    }
    expect(patches).toHaveLength(3);
  });

  it('leaves unmatched rows unchanged for optimistic actions', async () => {
    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.users).toHaveLength(1);
      expect(result.current.software).toHaveLength(2);
    });
    const snapshot = (rows: Array<{ id: unknown; status?: unknown; role?: unknown }>) =>
      rows.map((row) => ({ id: row.id, status: row.status, role: row.role }));
    const usersBefore = snapshot(result.current.users);
    const softwareBefore = snapshot(result.current.software);

    await act(async () => {
      await result.current.updateUserStatus('missing-user', 'Suspended');
    });
    await act(async () => {
      await result.current.assignUserRole('missing-user', 'admin');
    });
    await act(async () => {
      await result.current.approveSoftware('missing-package');
    });
    await act(async () => {
      await result.current.rejectSoftware('missing-package');
    });
    await act(async () => {
      await result.current.quarantineSoftware('missing-package');
    });

    expect(snapshot(result.current.users)).toEqual(usersBefore);
    expect(snapshot(result.current.software)).toEqual(softwareBefore);
  });

  it('uses the action-specific fallback when the server error has no message', async () => {
    server.use(
      http.patch('/api/v1/admin/users/:id', () =>
        HttpResponse.json({ detail: '' }, { status: 500 }),
      ),
    );

    const { result } = await renderDashboard();
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.users).toHaveLength(1);
    });

    await act(async () => {
      await result.current.updateUserStatus('user-1', 'Suspended');
    });
    await waitFor(() => expect(result.current.feedback).not.toBeNull());
    expect(result.current.feedback).toEqual({
      variant: 'error',
      title: 'Action failed',
      message: 'Could not update user status.',
    });
  });
});
