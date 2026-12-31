import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { server } from '../../../mocks/server';
import { renderWithProviders } from '../../../test/render';
import { useUiStore } from '@/shared/store/ui-store';
import { SecurityPage } from './security-page';

/** One record per server-decided state, in the exact wire shape. */
function record(
  index: number,
  displayState: string,
  bucket: string,
  nextAction: string,
) {
  return {
    artifact_id: `artifact-${index}`,
    scan_job_id: `job-${index}`,
    software_id: `pkg-${index}`,
    software_name: `Package ${index}`,
    version: `1.${index}.0`,
    file_name: `package-${index}.zip`,
    sha256: 'f'.repeat(63) + String(index),
    size_bytes: 1024 * index,
    display_state: displayState,
    bucket,
    next_action: nextAction,
    uploaded_at: '2026-12-20T09:00:00Z',
    last_activity_at: '2026-12-28T16:30:00Z',
    scan_completed_at:
      displayState === 'waiting' || displayState === 'scanning'
        ? null
        : '2026-12-28T16:00:00Z',
  };
}

const ALL_STATES = [
  record(1, 'blocked', 'needs_action', 'contact_support'),
  record(2, 'rejected', 'needs_action', 'upload_fixed_version'),
  record(3, 'failed', 'needs_action', 'contact_support'),
  record(4, 'unavailable', 'needs_action', 'contact_support'),
  record(5, 'waiting', 'in_progress', 'none'),
  record(6, 'scanning', 'in_progress', 'none'),
  record(7, 'passed', 'passed', 'none'),
  record(8, 'published', 'passed', 'none'),
];

function serveScans(items: Record<string, unknown>[] = ALL_STATES) {
  server.use(
    http.get('/api/v1/security/scans', ({ request }) => {
      const bucket = new URL(request.url).searchParams.get('bucket');
      const filtered = bucket
        ? items.filter((item) => item.bucket === bucket)
        : items;
      return HttpResponse.json({
        items: filtered,
        total: filtered.length,
        limit: 50,
        offset: 0,
        bucket,
      });
    }),
  );
}

function serveSummary(counts = { total: 8, needs_action: 4, in_progress: 2, passed: 2 }) {
  server.use(
    http.get('/api/v1/security/summary', () => HttpResponse.json(counts)),
  );
}

/**
 * The page links to the version-upload route, so a router context is the
 * minimum the workspace shell would provide.
 */
function renderPageInRouter() {
  return renderWithProviders(
    <MemoryRouter>
      <SecurityPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  useUiStore.setState({ helpCentreOpen: false });
});

describe('SecurityPage', () => {
  it('renders a label for every server-decided state', async () => {
    serveScans();
    serveSummary();
    renderPageInRouter();
    await waitFor(() => expect(screen.getAllByText(/Package \d/).length).toBeGreaterThan(0));
    expect(screen.getByText('Waiting to scan')).toBeInTheDocument();
    expect(screen.getByText('Scanning')).toBeInTheDocument();
    expect(screen.getByText('Passed scan')).toBeInTheDocument();
    expect(screen.getByText('Published')).toBeInTheDocument();
    expect(screen.getByText('Blocked: flagged as suspicious')).toBeInTheDocument();
    expect(screen.getByText('Rejected')).toBeInTheDocument();
    expect(screen.getByText("Scan couldn't complete")).toBeInTheDocument();
    expect(screen.getByText('Status unavailable')).toBeInTheDocument();
  });

  it('shows the summary counts on the filter chips', async () => {
    serveScans();
    serveSummary();
    renderPageInRouter();
    const needsAction = await screen.findByRole('button', { name: /needs action/i });
    expect(within(needsAction).getByText('4')).toBeInTheDocument();
    const inProgress = screen.getByRole('button', { name: /in progress/i });
    expect(within(inProgress).getByText('2')).toBeInTheDocument();
    const passed = screen.getByRole('button', { name: /^passed/i });
    expect(within(passed).getByText('2')).toBeInTheDocument();
  });

  it('filters the list by bucket when a chip is clicked, and back when clicked again', async () => {
    serveScans();
    serveSummary();
    renderPageInRouter();
    await screen.findByText('Published');

    fireEvent.click(screen.getByRole('button', { name: /needs action/i }));
    await waitFor(() => expect(screen.getByText('Rejected')).toBeInTheDocument());
    await waitFor(() => expect(screen.queryByText('Published')).toBeNull());
    expect(screen.getByText('Blocked: flagged as suspicious')).toBeInTheDocument();

    // Clicking the active chip clears the filter and the full list returns.
    fireEvent.click(screen.getByRole('button', { name: /needs action/i }));
    await waitFor(() => expect(screen.getByText('Published')).toBeInTheDocument());
  });

  it('expands a row to integrity details and the support reference', async () => {
    serveScans([record(1, 'blocked', 'needs_action', 'contact_support')]);
    serveSummary({ total: 1, needs_action: 1, in_progress: 0, passed: 0 });
    renderPageInRouter();
    const fileButton = await screen.findByRole('button', { name: /package-1\.zip/i });
    fireEvent.click(fileButton);

    expect(await screen.findByText('SHA-256')).toBeInTheDocument();
    expect(screen.getByText('f'.repeat(63) + '1')).toBeInTheDocument();
    expect(screen.getByText('Support reference')).toBeInTheDocument();
    expect(screen.getByText('job-1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy SHA-256' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Copy support reference' }),
    ).toBeInTheDocument();
  });

  it('falls back to the artifact id as the support reference without a scan job', async () => {
    serveScans([
      { ...record(4, 'unavailable', 'needs_action', 'contact_support'), scan_job_id: null },
    ]);
    serveSummary({ total: 1, needs_action: 1, in_progress: 0, passed: 0 });
    renderPageInRouter();
    fireEvent.click(await screen.findByRole('button', { name: /package-4\.zip/i }));
    expect(await screen.findByText('Support reference')).toBeInTheDocument();
    expect(screen.getByText('artifact-4')).toBeInTheDocument();
  });

  it('offers a fixed-version upload for rejected artifacts', async () => {
    serveScans([record(2, 'rejected', 'needs_action', 'upload_fixed_version')]);
    serveSummary({ total: 1, needs_action: 1, in_progress: 0, passed: 0 });
    renderPageInRouter();
    const link = await screen.findByRole('link', { name: /upload a fixed version/i });
    expect(link).toHaveAttribute('href', '/workspace/upload-version');
  });

  it('opens the support chat for artifacts that need it', async () => {
    serveScans([record(1, 'blocked', 'needs_action', 'contact_support')]);
    serveSummary({ total: 1, needs_action: 1, in_progress: 0, passed: 0 });
    renderPageInRouter();
    fireEvent.click(await screen.findByRole('button', { name: /contact support/i }));
    expect(useUiStore.getState().helpCentreOpen).toBe(true);
  });

  it('shows a loading state while the list is in flight', async () => {
    server.use(
      http.get('/api/v1/security/scans', () => new Promise(() => {})),
      http.get('/api/v1/security/summary', () =>
        HttpResponse.json({ total: 0, needs_action: 0, in_progress: 0, passed: 0 }),
      ),
    );
    renderPageInRouter();
    expect(await screen.findByText('Loading scan records…')).toBeInTheDocument();
  });

  it('shows an empty state when the user has no scan records', async () => {
    serveScans([]);
    serveSummary({ total: 0, needs_action: 0, in_progress: 0, passed: 0 });
    renderPageInRouter();
    expect(await screen.findByText('No scans yet')).toBeInTheDocument();
  });

  it('never shows zeros when the summary request fails', async () => {
    serveScans();
    server.use(
      http.get('/api/v1/security/summary', () => new HttpResponse(null, { status: 500 })),
    );
    renderPageInRouter();
    expect(
      await screen.findByText('We could not load the scan summary.'),
    ).toBeInTheDocument();
    // The chips are the counts: with the summary failed they are absent, not
    // rendered as 0/0/0.
    expect(screen.queryByRole('button', { name: /needs action/i })).toBeNull();
    // The list is a separate request and still renders.
    expect(await screen.findByText('Published')).toBeInTheDocument();
  });

  it('shows an error state when the list request fails', async () => {
    serveSummary();
    server.use(
      http.get('/api/v1/security/scans', () => new HttpResponse(null, { status: 500 })),
    );
    renderPageInRouter();
    expect(
      await screen.findByText('We could not load security scans.'),
    ).toBeInTheDocument();
    // The summary succeeded, so its chips are still there.
    expect(screen.getByRole('button', { name: /needs action/i })).toBeInTheDocument();
  });

  it('retries from the error state', async () => {
    let attempt = 0;
    server.use(
      http.get('/api/v1/security/scans', () => {
        attempt += 1;
        if (attempt === 1) return new HttpResponse(null, { status: 500 });
        return HttpResponse.json({
          items: [record(7, 'passed', 'passed', 'none')],
          total: 1,
          limit: 50,
          offset: 0,
          bucket: null,
        });
      }),
    );
    serveSummary();
    renderPageInRouter();
    fireEvent.click(await screen.findByRole('button', { name: /try again/i }));
    expect(await screen.findByText('Passed scan')).toBeInTheDocument();
  });
});