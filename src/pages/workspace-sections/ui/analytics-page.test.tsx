import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { server } from '../../../mocks/server';
import { renderWithProviders } from '../../../test/render';
import { AnalyticsPage } from './analytics-page';

type SeriesPoint = { date: string; downloads: number };

function daySeries(days: number, downloads: (index: number) => number = () => 0): SeriesPoint[] {
  const end = Date.UTC(2027, 0, 2);
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(end - (days - 1 - index) * 86_400_000);
    return {
      date: date.toISOString().slice(0, 10),
      downloads: downloads(index),
    };
  });
}

function analyticsPayload(
  rangeDays: number,
  options: {
    series?: SeriesPoint[];
    allTime?: number;
    active?: number;
    catalogue?: number;
    topSoftware?: { software_id: string; name: string; downloads: number }[];
  } = {},
) {
  const series = options.series ?? daySeries(rangeDays);
  const downloads = series.reduce((sum, point) => sum + point.downloads, 0);
  return {
    range_days: rangeDays,
    generated_at: '2027-01-02T12:00:00+00:00',
    totals: {
      downloads,
      all_time_downloads: options.allTime ?? 100,
      active_software: options.active ?? 2,
      catalogue_size: options.catalogue ?? 4,
    },
    series,
    top_software: options.topSoftware ?? [],
  };
}

function serveAnalytics(build: (days: number) => ReturnType<typeof analyticsPayload>) {
  server.use(
    http.get('/api/v1/analytics', ({ request }) => {
      const days = Number(new URL(request.url).searchParams.get('days') ?? 30);
      return HttpResponse.json(build(days));
    }),
  );
}

describe('AnalyticsPage', () => {
  it('renders the four metric cards, tracking note and top software from the real contract', async () => {
    serveAnalytics((days) =>
      analyticsPayload(days, {
        series: daySeries(days, (index) => (index === days - 1 ? 6 : 0)),
        allTime: 42,
        active: 2,
        catalogue: 5,
        topSoftware: [{ software_id: 'pkg-1', name: 'Sonic Booster', downloads: 3 }],
      }),
    );

    renderWithProviders(<AnalyticsPage />);

    expect(await screen.findByText('Downloads in range')).toBeInTheDocument();
    expect(screen.getByText('All-time downloads')).toBeInTheDocument();
    expect(screen.getByText('Active software')).toBeInTheDocument();
    expect(screen.getByText('Catalogue size')).toBeInTheDocument();
    expect(screen.queryByText(/avg scan time/i)).toBeNull();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(
      screen.getByText(/Daily history starts when download tracking was enabled/),
    ).toBeInTheDocument();
    expect(screen.getByText('Last 30 days across all software')).toBeInTheDocument();
    expect(screen.getByText('Sonic Booster')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '30 days' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('uses the Segmented range selector to fetch 7, 30 and 90 days and updates chart labels', async () => {
    const requestedDays: number[] = [];
    server.use(
      http.get('/api/v1/analytics', ({ request }) => {
        const days = Number(new URL(request.url).searchParams.get('days') ?? 30);
        requestedDays.push(days);
        return HttpResponse.json(
          analyticsPayload(days, {
            series: daySeries(days, (index) => (index === days - 1 ? 1 : 0)),
          }),
        );
      }),
    );

    const { container } = renderWithProviders(<AnalyticsPage />);
    await screen.findByText('Downloads in range');
    expect(requestedDays).toContain(30);

    fireEvent.click(screen.getByRole('button', { name: '90 days' }));
    expect(await screen.findByText('Last 90 days across all software')).toBeInTheDocument();
    expect(requestedDays).toContain(90);
    expect(
      screen.getByRole('img', {
        name: 'Bar chart of daily downloads over the last 90 days',
      }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('.sec-bar')).toHaveLength(90);
    expect(container.querySelectorAll('.sec-bar-axis span')).toHaveLength(5);
    expect(screen.getByText('Oct 5')).toBeInTheDocument();
    expect(screen.getByText('Jan 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '7 days' }));
    expect(await screen.findByText('Last 7 days across all software')).toBeInTheDocument();
    expect(requestedDays).toContain(7);
    expect(
      screen.getByRole('img', {
        name: 'Bar chart of daily downloads over the last 7 days',
      }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('.sec-bar')).toHaveLength(7);
    expect(container.querySelectorAll('.sec-bar-axis span')).toHaveLength(7);
  });

  it('keeps all-time figures visible and shows range-empty states when the range has no downloads', async () => {
    serveAnalytics((days) =>
      analyticsPayload(days, {
        series: daySeries(days),
        allTime: 57,
        active: 2,
        catalogue: 4,
      }),
    );

    renderWithProviders(<AnalyticsPage />);

    expect(await screen.findByText('Downloads in range')).toBeInTheDocument();
    expect(screen.getByText('All-time downloads')).toBeInTheDocument();
    expect(screen.getByText('57')).toBeInTheDocument();
    expect(screen.getByText('No downloads in this range')).toBeInTheDocument();
    expect(screen.getByText('No downloaded software in this range')).toBeInTheDocument();
    expect(
      screen.getByText(/All-time downloads include activity from before tracking began/),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Daily history starts when download tracking was enabled/).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('shows a loading state while the analytics request is in flight', async () => {
    server.use(http.get('/api/v1/analytics', () => new Promise(() => {})));

    renderWithProviders(<AnalyticsPage />);

    expect(await screen.findByText('Loading analytics…')).toBeInTheDocument();
    expect(screen.queryByText('Downloads in range')).toBeNull();
  });

  it('never shows zeros when the analytics request fails', async () => {
    server.use(
      http.get('/api/v1/analytics', () =>
        HttpResponse.json({ detail: 'Server error' }, { status: 500 }),
      ),
    );

    renderWithProviders(<AnalyticsPage />);

    expect(await screen.findByText('We could not load analytics.')).toBeInTheDocument();
    expect(screen.queryByText('Downloads in range')).toBeNull();
    expect(screen.queryByText('All-time downloads')).toBeNull();
    expect(screen.queryByText('0')).toBeNull();
  });

  it('treats a malformed payload as an error rather than rendering zeros', async () => {
    server.use(http.get('/api/v1/analytics', () => HttpResponse.json({})));

    renderWithProviders(<AnalyticsPage />);

    expect(await screen.findByText('We could not load analytics.')).toBeInTheDocument();
    expect(screen.queryByText('Downloads in range')).toBeNull();
  });

  it('retries from the error state', async () => {
    let attempt = 0;
    server.use(
      http.get('/api/v1/analytics', () => {
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json({ detail: 'Server error' }, { status: 500 });
        }
        return HttpResponse.json(
          analyticsPayload(30, {
            series: daySeries(30, (index) => (index === 29 ? 2 : 0)),
            allTime: 12,
          }),
        );
      }),
    );

    renderWithProviders(<AnalyticsPage />);
    expect(await screen.findByText('We could not load analytics.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));

    await waitFor(() => expect(screen.getByText('Downloads in range')).toBeInTheDocument());
    expect(screen.getByText('12')).toBeInTheDocument();
  });
});
