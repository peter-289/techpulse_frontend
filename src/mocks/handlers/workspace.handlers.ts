import { http, HttpResponse } from 'msw';

const now = () => new Date().toISOString();

const sampleUsers = [
  {
    id: 'user-1',
    full_name: 'Admin User',
    username: 'admin',
    email: 'admin@techpulse.local',
    role: 'ADMIN',
    status: 'VERIFIED',
    created_at: now(),
    updated_at: now(),
  },
];


const sampleAlerts = [
  {
    id: 'a1',
    rule_code: 'AUTH_BRUTE_FORCE_IP',
    severity: 'high',
    title: 'Brute force attempt detected',
    description: 'Multiple failed login attempts from IP 1.2.3.4',
    actor_user_id: null,
    ip_address: '1.2.3.4',
    audit_event_id: null,
    acknowledged: false,
    acknowledged_at: null,
    acknowledged_by_user_id: null,
    created_at: now(),
  },
  {
    id: 'a2',
    rule_code: 'EXCESSIVE_FORBIDDEN_REQUESTS',
    severity: 'medium',
    title: 'Excessive forbidden requests',
    description: 'User exceeded rate limit on API endpoints',
    actor_user_id: 'user-1',
    ip_address: '5.6.7.8',
    audit_event_id: 'ev-1',
    acknowledged: true,
    acknowledged_at: now(),
    acknowledged_by_user_id: 'user-1',
    created_at: now(),
  },
];

/**
 * One record per server-decided display state, in the exact shape the
 * security list endpoint answers with. The buckets add up: 4 needs_action,
 * 2 in_progress, 2 passed, 8 total — the same invariant the real summary
 * endpoint guarantees.
 */
function sampleScanRecords() {
  const uploadedAt = '2026-12-20T09:00:00Z';
  const lastActivityAt = '2026-12-28T16:30:00Z';
  const record = (
    index: number,
    displayState: string,
    bucket: string,
    nextAction: string,
    scanJobId: string | null,
  ) => ({
    artifact_id: `artifact-${index}`,
    scan_job_id: scanJobId,
    software_id: `pkg-${index}`,
    software_name: `Package ${index}`,
    version: `1.${index}.0`,
    file_name: `package-${index}.zip`,
    sha256: 'f'.repeat(63) + String(index),
    size_bytes: 1024 * index,
    display_state: displayState,
    bucket,
    next_action: nextAction,
    uploaded_at: uploadedAt,
    last_activity_at: lastActivityAt,
    scan_completed_at:
      displayState === 'waiting' || displayState === 'scanning'
        ? null
        : '2026-12-28T16:00:00Z',
  });
  return [
    record(1, 'blocked', 'needs_action', 'contact_support', 'job-1'),
    record(2, 'rejected', 'needs_action', 'upload_fixed_version', 'job-2'),
    record(3, 'failed', 'needs_action', 'contact_support', 'job-3'),
    record(4, 'unavailable', 'needs_action', 'contact_support', null),
    record(5, 'waiting', 'in_progress', 'none', 'job-5'),
    record(6, 'scanning', 'in_progress', 'none', 'job-6'),
    record(7, 'passed', 'passed', 'none', 'job-7'),
    record(8, 'published', 'passed', 'none', 'job-8'),
  ];
}

const sampleAuditEvents = [
  {
    id: 'ev-1',
    event_type: 'auth.login.failed',
    actor_user_id: 'user-1',
    method: 'POST',
    path: '/api/v1/auth/login',
    status_code: 401,
    ip_address: '1.2.3.4',
    user_agent: 'Mozilla/5.0',
    request_id: 'req-1',
    metadata: {},
    occurred_at: now(),
  },
  {
    id: 'ev-2',
    event_type: 'software.download',
    actor_user_id: 'user-2',
    method: 'GET',
    path: '/api/v1/software-management/pkg-1/download',
    status_code: 200,
    ip_address: '5.6.7.8',
    user_agent: 'Chrome/120.0',
    request_id: 'req-2',
    metadata: {},
    occurred_at: now(),
  },
];

export const workspaceHandlers = [
  http.get('/api/v1/software-management/summary', () =>
    HttpResponse.json({
      total_packages: 4,
      total_versions: 9,
      published_versions: 6,
      total_downloads: 1234,
    }),
  ),
  http.get('/api/v1/admin/software/summary', () =>
    HttpResponse.json({
      total_packages: 4,
      total_versions: 9,
      published_versions: 6,
      total_downloads: 1234,
    }),
  ),
  // Mirrors the backend's GET /api/v1/admin/overview contract (the flat aliases
  // and nested groups built by SecurityOverviewRepository, plus the health block
  // the router attaches). Without this handler the dashboard's overview request
  // fell through MSW to the network, which made the admin-dashboard tests
  // load-sensitive.
  http.get('/api/v1/admin/overview', () =>
    HttpResponse.json({
      range_days: 30,
      users: { total: 1, active: 1, suspended: 0, admins: 1, new: 0 },
      software_packages: 4,
      software_versions: 9,
      published_versions: 6,
      artifacts: 4,
      downloads: 1234,
      scans: { total: 0, successful: 0, failed: 0 },
      security_alerts: { total: 0, unacknowledged: 0 },
      recent_activity: 0,
      total_users: 1,
      verified_users: 1,
      total_packages: 4,
      total_versions: 9,
      total_downloads: 1234,
      health: {
        application: { status: 'healthy' },
        database: { status: 'healthy' },
        redis: { status: 'healthy' },
        scanner: { status: 'configured' },
        worker: { status: 'unsupported' },
      },
    }),
  ),
  http.get('/api/v1/admin/software/packages', () =>
    HttpResponse.json([
      {
        package_id: 'pkg-1',
        name: 'Sonic Booster',
        owner_id: 'user-1',
        status: 'ACTIVE',
        download_count: 6918,
        created_at: now(),
        updated_at: now(),
      },
      {
        package_id: 'pkg-2',
        name: 'Video Converter',
        owner_id: 'user-2',
        status: 'ACTIVE',
        download_count: 3245,
        created_at: now(),
        updated_at: now(),
      },
    ]),
  ),
  http.get('/api/v1/software-management/artifacts', () =>
    HttpResponse.json(
      Array.from({ length: 4 }).map((_, index) => ({
        id: `artifact-${index + 1}`,
        artifact_id: `artifact-${index + 1}`,
        software_id: `pkg-${index + 1}`,
        software_name: `Package ${index + 1}`,
        version_id: `version-${index + 1}`,
        version: `1.${index}.0`,
        file_name: `package-${index + 1}.zip`,
        size_bytes: 1024 * (index + 1),
        sha256: `hash-${index + 1}`,
        content_type: 'application/zip',
        scan_status: 'completed',
        verdict: index === 2 ? 'malicious' : 'clean',
        created_at: now(),
        updated_at: now(),
      })),
    ),
  ),
  http.get('/api/v1/security/scans', ({ request }) => {
    const url = new URL(request.url);
    const limit = Number(url.searchParams.get('limit') || 50);
    const offset = Number(url.searchParams.get('offset') || 0);
    const bucket = url.searchParams.get('bucket');
    const all = sampleScanRecords();
    const filtered = bucket ? all.filter((record) => record.bucket === bucket) : all;
    return HttpResponse.json({
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
      limit,
      offset,
      bucket,
    });
  }),
  http.get('/api/v1/security/summary', () => {
    const all = sampleScanRecords();
    const count = (bucket: string) =>
      all.filter((record) => record.bucket === bucket).length;
    return HttpResponse.json({
      total: all.length,
      needs_action: count('needs_action'),
      in_progress: count('in_progress'),
      passed: count('passed'),
    });
  }),
  http.get('/api/v1/admin/users', () => HttpResponse.json(sampleUsers)),
  http.get('/api/v1/admin/alerts', () => HttpResponse.json({ count: sampleAlerts.length, items: sampleAlerts })),
  http.get('/api/v1/admin/audit-events', () => HttpResponse.json({ count: sampleAuditEvents.length, items: sampleAuditEvents })),
  http.get('/api/v1/analytics', ({ request }) => {
    const rawDays = new URL(request.url).searchParams.get('days');
    const days = rawDays == null ? 30 : Number(rawDays);
    if (days !== 7 && days !== 30 && days !== 90) {
      return HttpResponse.json(
        { detail: [{ type: 'enum', loc: ['query', 'days'], msg: 'Input should be 7, 30 or 90' }] },
        { status: 422 },
      );
    }
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const series = Array.from({ length: days }, (_, index) => {
      const day = new Date(today);
      day.setUTCDate(day.getUTCDate() - (days - 1 - index));
      return {
        date: day.toISOString().slice(0, 10),
        downloads: index === days - 1 ? 4 : index === days - 2 ? 2 : 0,
      };
    });
    const downloads = series.reduce((sum, point) => sum + point.downloads, 0);
    return HttpResponse.json({
      range_days: days,
      generated_at: now.toISOString(),
      totals: {
        downloads,
        all_time_downloads: 128,
        active_software: 2,
        catalogue_size: 5,
      },
      series,
      top_software: [
        { software_id: 'pkg-1', name: 'Sonic Booster', downloads: 4 },
        { software_id: 'pkg-2', name: 'Video Converter', downloads: 2 },
      ],
    });
  }),
  http.get('/api/v1/support-chat/messages', ({ request }) => {
    const url = new URL(request.url);
    const limit = Number(url.searchParams.get('limit') || 50);
    return HttpResponse.json(
      Array.from({ length: Math.min(limit, 5) }).map((_, index) => ({
        id: `msg-${index + 1}`,
        user_id: 'user-1',
        user_message: index % 2 === 0 ? `Mock support message ${index + 1}` : `Question ${index + 1}`,
        assistant_message: index % 2 === 0 ? '' : `Mock support reply ${index + 1}`,
        role: index % 2 === 0 ? 'user' : 'assistant',
        created_at: now(),
      })),
    );
  }),
  http.post('/api/v1/support-chat/messages', async ({ request }) => {
    const body = (await request.json()) as { message?: string };
    return HttpResponse.json(
      {
        message_id: `msg-${Date.now()}`,
        assistant_reply: `Thanks for reaching out — I received: "${body?.message ?? ''}".`,
        role: 'assistant',
        created_at: now(),
      },
      { status: 201 },
    );
  }),
  http.get('/api/v1/categories', () =>
    HttpResponse.json([
      { id: 'developer-tools', name: 'Developer Tools' },
      { id: 'security-tools', name: 'Security Tools' },
    ]),
  ),
  http.post('/api/v1/software-management/upload', () =>
    HttpResponse.json({ software_id: 'pkg-new', version: '1.0.0', detail: 'Uploaded' }, { status: 201 }),
  ),
  http.post('/api/v1/software-management/:id/versions/upload', () =>
    HttpResponse.json(
      {
        id: 'ver-new',
        software_id: 'pkg-1',
        version: '1.1.0',
        is_published: true,
        status: 'published',
        created_at: now(),
      },
      { status: 201 },
    ),
  ),
  http.post('/api/v1/software-management/:id/versions/:version/deprecate', () => HttpResponse.json({ ok: true })),
  http.post('/api/v1/software-management/:id/versions/:version/revoke', () => HttpResponse.json({ ok: true })),
  http.post('/api/v1/software-management/:id/versions/:version/archive', () => HttpResponse.json({ ok: true })),
  http.patch('/api/v1/software-management/:id/pricing', () => HttpResponse.json({ ok: true })),
  http.post('/api/v1/payments/checkout', () => HttpResponse.json({ id: 'pay-1', status: 'completed' })),
  http.post('/api/v1/payments/checkout/:id/confirm', () => HttpResponse.json({ id: 'pay-1', status: 'completed' })),
  http.patch('/api/v1/admin/users/:id', () => HttpResponse.json({ ok: true })),
  http.patch('/api/v1/admin/software/packages/:id', () => HttpResponse.json({ ok: true })),
  http.patch('/api/v1/admin/alerts/:id/ack', () => HttpResponse.json({ ok: true })),
];
