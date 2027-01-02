import { Info, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { useAnalytics } from '@/entities/analytics/api/analytics.queries';
import type { AnalyticsDays, AnalyticsPoint } from '@/entities/analytics/model/analytics.schema';
import {
  Badge,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  Segmented,
  type SegmentedOption,
} from '@/shared/ui';
import {
  SectionCard,
  SectionNote,
  SectionPageHeader,
  StatCard,
  StatGrid,
} from './section-page';

type RangeChoice = '7' | '30' | '90';

const RANGE_OPTIONS: SegmentedOption<RangeChoice>[] = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
];

const dayFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function formatDay(day: string): string {
  return dayFormatter.format(new Date(`${day}T00:00:00Z`));
}

/**
 * A 90-day series cannot show every date label on a phone. Keep all seven
 * labels for a week, and evenly-spaced ticks (always including both ends) for
 * the longer ranges.
 */
function tickIndexes(length: number): number[] {
  if (length <= 7) return Array.from({ length }, (_, index) => index);
  const tickCount = 5;
  const indexes = new Set<number>();
  for (let tick = 0; tick < tickCount; tick += 1) {
    indexes.add(Math.round((tick * (length - 1)) / (tickCount - 1)));
  }
  return [...indexes].sort((a, b) => a - b);
}

function DownloadsChart({ points, days }: { points: AnalyticsPoint[]; days: number }) {
  const maxDownloads = points.reduce((max, point) => Math.max(max, point.downloads), 0);
  const ticks = tickIndexes(points.length);

  return (
    <>
      <div
        className={`sec-bars${points.length > 14 ? ' is-dense' : ''}`}
        role="img"
        aria-label={`Bar chart of daily downloads over the last ${days} days`}
      >
        {points.map((point) => (
          <div
            key={point.date}
            className="sec-bar"
            data-date={point.date}
            style={{
              height: point.downloads === 0 ? 0 : `${Math.max(4, (point.downloads / maxDownloads) * 100)}%`,
            }}
            title={`${formatDay(point.date)}: ${point.downloads} downloads`}
          />
        ))}
      </div>
      <div className="sec-bar-axis" aria-hidden="true">
        {ticks.map((index) => {
          const point = points[index];
          if (!point) return null;
          const isFirst = index === 0;
          const isLast = index === points.length - 1;
          const position = points.length === 1 ? 0 : (index / (points.length - 1)) * 100;
          return (
            <span
              key={point.date}
              className={isFirst ? 'is-first' : isLast ? 'is-last' : undefined}
              style={{ left: `${isFirst ? 0 : position}%` }}
            >
              {formatDay(point.date)}
            </span>
          );
        })}
      </div>
    </>
  );
}

export function AnalyticsPage() {
  const [range, setRange] = useState<RangeChoice>('30');
  const days = Number(range) as AnalyticsDays;
  const query = useAnalytics(days);
  const data = query.data;
  const bars = data?.series ?? [];
  const hasRangeDownloads = bars.some((point) => point.downloads > 0);
  const topSoftwareRows =
    data?.top_software.map((item) => ({ id: item.software_id, ...item })) ?? [];

  return (
    <div className="sec-page">
      <SectionPageHeader
        eyebrow="Distribution · Analytics"
        title="Analytics"
        description="Download trends and catalog performance across the TechPulse network, updated in real time."
        actions={
          <Segmented<RangeChoice>
            className="sec-seg"
            ariaLabel="Analytics date range"
            value={range}
            onChange={setRange}
            options={RANGE_OPTIONS}
          />
        }
      />

      {query.isLoading ? (
        <LoadingState label="Loading analytics…" />
      ) : query.isError || !data ? (
        <ErrorState
          title="Analytics unavailable"
          message="We could not load analytics."
          onRetry={() => query.refetch()}
        />
      ) : (
        <>
          <StatGrid>
            <StatCard
              label="Downloads in range"
              value={data.totals.downloads.toLocaleString()}
              helper={`Last ${data.range_days} days (UTC)`}
              tone="success"
            />
            <StatCard
              label="All-time downloads"
              value={data.totals.all_time_downloads.toLocaleString()}
              helper="Lifetime software counters"
            />
            <StatCard
              label="Active software"
              value={data.totals.active_software.toLocaleString()}
              helper="Active and public"
            />
            <StatCard
              label="Catalogue size"
              value={data.totals.catalogue_size.toLocaleString()}
              helper="Non-deleted software"
            />
          </StatGrid>

          <SectionNote icon={<Info size={16} />}>
            Daily history starts when download tracking was enabled. All-time downloads include
            activity from before tracking began.
          </SectionNote>

          <SectionCard
            title="Downloads"
            subtitle={`Last ${data.range_days} days across all software`}
            actions={
              <Badge variant="success">
                <TrendingUp size={12} /> Live
              </Badge>
            }
          >
            {bars.length === 0 || !hasRangeDownloads ? (
              <EmptyState
                title="No downloads in this range"
                message="Daily history starts when download tracking was enabled. Try a longer range or check back once downloads occur."
              />
            ) : (
              <DownloadsChart points={bars} days={data.range_days} />
            )}
          </SectionCard>

          <SectionCard
            title="Top software"
            subtitle={`By downloads in the last ${data.range_days} days`}
          >
            {topSoftwareRows.length === 0 ? (
              <EmptyState
                title="No downloaded software in this range"
                message="Software appears here once it has downloads during the selected range."
              />
            ) : (
              <DataTable
                rows={topSoftwareRows}
                columns={[
                  { key: 'name', header: 'Software', render: (row) => row.name },
                  {
                    key: 'downloads',
                    header: 'Downloads',
                    className: 'muted',
                    render: (row) => row.downloads.toLocaleString(),
                  },
                ]}
              />
            )}
          </SectionCard>
        </>
      )}
    </div>
  );
}
