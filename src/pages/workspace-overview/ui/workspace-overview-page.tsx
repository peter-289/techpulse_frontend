import type { ReactNode } from 'react';
import { Activity, ArrowRight, BadgeCheck, Download, PackageOpen, RefreshCw, Search, ShieldAlert, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { downloadSoftwareVersion, useSoftwareList, useSoftwareSummary } from '../../../entities/software/api/software.queries';
import { softwareDetailsPath } from '../../../app/router/route-paths';
import type { Software } from '../../../entities/software/model/software.schema';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';

const formatNumber = new Intl.NumberFormat().format;

function formatRelativeTime(dateValue?: string | null) {
  if (!dateValue) return 'Recently';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffMinutes = Math.max(1, Math.round((Date.now() - date.getTime()) / 60000));
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
}

function DashboardHeader() {
  const navigate = useNavigate();
  return (
    <header className="flex flex-col gap-4 border-b border-admin-border pb-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-wider text-admin-primary">Workspace</p>
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold leading-8 tracking-tight text-admin-text">Dashboard</h1>
          <p className="max-w-2xl text-sm leading-5 text-admin-text-secondary">Manage software, review release health, and access available downloads.</p>
        </div>
      </div>
      <Button onClick={() => navigate('/workspace/upload-software')}>
        <Upload size={15} /> Upload software
      </Button>
    </header>
  );
}

function QuickAction({ title, description, onClick }: { title: string; description: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-start gap-2 rounded-admin-panel border border-admin-border bg-admin-surface p-4 text-left transition-colors duration-150 hover:border-admin-border-strong hover:bg-admin-surface-muted"
    >
      <div>
        <h3 className="text-sm font-semibold text-admin-text">{title}</h3>
        <p className="mt-1 text-xs text-admin-text-secondary">{description}</p>
      </div>
    </button>
  );
}

function QuickActions() {
  const navigate = useNavigate();
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-admin-text">Quick actions</h2>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <QuickAction title="Upload software" description="Add a new package or version." onClick={() => navigate('/workspace/upload-software')} />
        <QuickAction title="Browse software" description="Review your package inventory." onClick={() => navigate('/workspace/softwares')} />
        <QuickAction title="Discover software" description="Open the public catalog." onClick={() => navigate('/workspace/discover')} />
      </div>
    </div>
  );
}

function MetricCard({ label, value, helper }: { label: string; value: string | number; helper: string }) {
  return (
    <div className="border-r border-admin-border p-4 last:border-r-0">
      <p className="text-xs text-admin-text-muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-admin-text">{value}</p>
      <p className="mt-1 text-xs text-admin-text-muted">{helper}</p>
    </div>
  );
}

function MetricGrid({ metrics }: { metrics: Array<{ label: string; value: number; helper: string }> }) {
  return (
    <div className="grid grid-cols-2 rounded-admin-panel border border-admin-border bg-admin-surface sm:grid-cols-4">
      {metrics.map((metric) => (
        <MetricCard key={metric.label} label={metric.label} value={formatNumber(metric.value)} helper={metric.helper} />
      ))}
    </div>
  );
}

function EmptyState({ icon, title, description, primaryAction, secondaryAction }: { icon: ReactNode; title: string; description: string; primaryAction?: { label: string; onClick: () => void }; secondaryAction?: { label: string; onClick: () => void } }) {
  return (
    <Card className="border-dashed border-admin-border-strong bg-admin-surface">
      <div className="flex flex-col items-start gap-3">
        <div className="text-admin-text-secondary">{icon}</div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-admin-text">{title}</h3>
          <p className="text-sm text-admin-text-secondary">{description}</p>
        </div>
        {(primaryAction || secondaryAction) && (
          <div className="flex flex-wrap gap-2 pt-2">
            {primaryAction && <Button onClick={primaryAction.onClick}>{primaryAction.label}</Button>}
            {secondaryAction && <Button variant="secondary" onClick={secondaryAction.onClick}>{secondaryAction.label}</Button>}
          </div>
        )}
      </div>
    </Card>
  );
}

function ErrorState({ title, description, onRetry }: { title: string; description: string; onRetry: () => void }) {
  return (
    <Card className="border-admin-danger bg-admin-danger-bg">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-admin-danger">{title}</h3>
          <p className="text-sm text-admin-text-secondary">{description}</p>
        </div>
        <Button variant="secondary" onClick={onRetry}><RefreshCw size={14} /> Retry</Button>
      </div>
    </Card>
  );
}

function SoftwareCard({ software, onOpen, onDownload }: { software: Software; onOpen: () => void; onDownload: () => void }) {
  return (
    <div className="flex h-full flex-col gap-3 rounded-admin-panel border border-admin-border bg-admin-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
            <h3 className="text-base font-semibold text-admin-text">{software.name}</h3>
            <p className="text-xs text-admin-text-secondary">{software.latest_version ? `v${software.latest_version}` : 'No version published'}</p>
        </div>
        <span className={`inline-flex rounded-admin-control border px-2 py-1 text-xs font-medium ${software.is_public ? 'border-admin-success bg-admin-success-bg text-admin-success' : 'border-admin-border bg-admin-surface-muted text-admin-text-secondary'}`}>
          {software.is_public ? 'Public' : 'Private'}
        </span>
      </div>

      <p className="line-clamp-2 text-sm text-admin-text-secondary">{software.description || 'No description provided.'}</p>

      <div className="mt-auto grid grid-cols-3 gap-2 border-y border-admin-border py-3 text-xs text-admin-text-secondary">
        <div>
          <p className="text-xs text-admin-text-muted">Downloads</p>
          <p className="mt-1 font-semibold tabular-nums text-admin-text">{formatNumber(Number(software.download_count || 0))}</p>
        </div>
        <div>
          <p className="text-xs text-admin-text-muted">Updated</p>
          <p className="mt-1 font-semibold text-admin-text">{formatRelativeTime(software.updated_at || software.created_at)}</p>
        </div>
        <div>
          <p className="text-xs text-admin-text-muted">Access</p>
          <p className="mt-1 font-semibold text-admin-text">{software.viewer_has_access ? 'Allowed' : 'Restricted'}</p>
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <Button variant="secondary" className="flex-1" onClick={onOpen}>Open</Button>
        <Button className="flex-1" onClick={onDownload} disabled={!software.latest_version}>Download</Button>
      </div>
    </div>
  );
}

function SoftwareSection({ software, isLoading, isError, onRetry }: { software: Software[]; isLoading: boolean; isError: boolean; onRetry: () => void }) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-admin-text">My software</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="h-60"><Skeleton className="h-full w-full" /></Card>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return <ErrorState title="We couldn't load your software." description="Something went wrong while retrieving your package list." onRetry={onRetry} />;
  }

  if (!software.length) {
    return (
      <EmptyState
        icon={<PackageOpen size={18} />}
        title="You haven't uploaded any software yet."
        description="Upload your first package to start tracking releases and downloads."
        primaryAction={{ label: 'Upload software', onClick: () => navigate('/workspace/upload-software') }}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-admin-text">My software</h2>
        <button type="button" onClick={() => navigate('/workspace/softwares')} className="inline-flex items-center gap-1 text-sm text-admin-primary transition-colors hover:text-admin-primary-hover">
          View all <ArrowRight size={14} />
        </button>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {software.slice(0, 3).map((item) => (
          <SoftwareCard
            key={item.id}
            software={item}
            onOpen={() => navigate(softwareDetailsPath(item.id), { state: { software: item } })}
            onDownload={() => {
              if (item.latest_version) {
                void downloadSoftwareVersion(item.id, item.latest_version);
              }
            }}
          />
        ))}
      </div>
    </div>
  );
}

function AttentionPanel({ software }: { software: Software[] }) {
  const attentionItems = software
    .filter((item) => !item.is_public || !item.latest_version)
    .slice(0, 3)
    .map((item) => ({
      id: item.id,
      title: item.is_public ? 'Version information missing' : 'Private software is hidden from discovery',
      description: item.is_public ? `Package ${item.name} does not currently expose a published version.` : `Package ${item.name} is private and will not appear in the public catalog.`,
    }));

  if (!attentionItems.length) {
    return (
      <Card className="border-admin-border bg-admin-surface">
        <div className="flex items-start gap-3">
          <BadgeCheck size={16} className="mt-1 text-admin-success" />
          <div>
            <h3 className="text-base font-semibold text-admin-text">Nothing requires attention.</h3>
            <p className="mt-1 text-sm text-admin-text-secondary">Your current software inventory is in a healthy state.</p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border-admin-border bg-admin-surface">
      <div className="flex items-center gap-2">
        <ShieldAlert size={16} className="text-admin-warning" />
        <h3 className="text-lg font-semibold text-admin-text">Attention</h3>
      </div>
      <div className="mt-4 space-y-3">
        {attentionItems.map((item) => (
          <div key={item.id} className="border-t border-admin-border py-3 first:border-t-0">
            <p className="text-sm font-medium text-admin-text">{item.title}</p>
            <p className="mt-1 text-xs text-admin-text-secondary">{item.description}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function ActivityFeed({ software }: { software: Software[] }) {
  const items = software.slice(0, 4).map((item) => ({
    id: item.id,
    title: item.latest_version ? `Version ${item.latest_version} published` : 'Software updated',
    time: item.updated_at || item.created_at,
    description: `${item.name} · ${Number(item.download_count || 0)} downloads`,
  }));

  if (!items.length) {
    return (
      <EmptyState
        icon={<Activity size={18} />}
        title="Nothing has happened yet."
        description="Activity shows up here once you upload software or releases are published."
      />
    );
  }

  return (
      <Card className="border-admin-border bg-admin-surface">
      <div className="flex items-center gap-2">
        <Activity size={16} className="text-admin-primary" />
        <h3 className="text-lg font-semibold text-admin-text">Recent activity</h3>
      </div>
      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex gap-3 border-t border-admin-border py-3 first:border-t-0">
            <Download size={14} className="mt-1 text-admin-text-muted" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-admin-text">{item.title}</p>
              <p className="mt-1 text-xs text-admin-text-secondary">{item.description}</p>
            </div>
            <span className="text-xs text-admin-text-muted">{formatRelativeTime(item.time)}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function DiscoverySection({ software, isLoading, isError, onRetry }: { software: Software[]; isLoading: boolean; isError: boolean; onRetry: () => void }) {
  const navigate = useNavigate();
  const discoverItems = software.filter((item) => item.is_public).slice(0, 3);

  if (isLoading) {
    return (
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-admin-text">Discover</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="h-32"><Skeleton className="h-full w-full" /></Card>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return <ErrorState title="We couldn't load discoverable software." description="Something went wrong while retrieving the catalog." onRetry={onRetry} />;
  }

  if (!discoverItems.length) {
    return (
      <EmptyState
        icon={<Search size={18} />}
        title="No public software is available right now."
        description="Once packages are published publicly, they will appear here for discovery."
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-admin-text">Discover</h2>
        <button type="button" onClick={() => navigate('/workspace/discover')} className="inline-flex items-center gap-1 text-sm text-admin-primary transition-colors hover:text-admin-primary-hover">
          Explore all <ArrowRight size={14} />
        </button>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {discoverItems.map((item) => (
          <Card key={item.id} className="border-admin-border bg-admin-surface p-4">
            <div className="flex h-full flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-admin-text">{item.name}</h3>
                  <p className="text-xs text-admin-text-secondary">{item.latest_version ? `v${item.latest_version}` : 'Version pending'}</p>
                </div>
                <span className="rounded-admin-control border border-admin-success bg-admin-success-bg px-2 py-1 text-xs text-admin-success">
                  {Number(item.price_cents || 0) > 0 ? 'Priced' : 'Free'}
                </span>
              </div>
              <p className="line-clamp-3 text-sm text-admin-text-secondary">{item.description || 'No description provided.'}</p>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-admin-border pt-3 text-xs text-admin-text-secondary">
                <span>{formatNumber(Number(item.download_count || 0))} downloads</span>
                <Button variant="secondary" onClick={() => navigate(softwareDetailsPath(item.id), { state: { software: item } })}>Open</Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function WorkspaceOverviewPage() {
  const softwareQuery = useSoftwareList(50);
  const summaryQuery = useSoftwareSummary();
  const software = softwareQuery.data ?? [];
  const summary = summaryQuery.data ?? { total_packages: software.length, total_versions: 0, total_downloads: 0, published_versions: 0 };

  const metrics: Array<{ label: string; value: number; helper: string }> = [
    { label: 'Software', value: Number(summary.total_packages ?? software.length), helper: 'Packages in your inventory' },
    { label: 'Versions', value: Number(summary.total_versions ?? software.filter((item) => item.latest_version).length), helper: 'Published version entries' },
    { label: 'Downloads', value: Number(summary.total_downloads ?? software.reduce((sum, item) => sum + Number(item.download_count || 0), 0)), helper: 'Total recorded downloads' },
    { label: 'Public', value: software.filter((item) => item.is_public).length, helper: 'Visible in discovery' },
  ];

  const isLoading = softwareQuery.isLoading || summaryQuery.isLoading;
  const isError = softwareQuery.isError || summaryQuery.isError;

  return (
    <section className="space-y-6">
      <DashboardHeader />
      <QuickActions />

      {isLoading && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="h-28"><Skeleton className="h-full w-full" /></Card>
          ))}
        </div>
      )}

      {!isLoading && !isError && <MetricGrid metrics={metrics} />}

      {isError && (
        <ErrorState
          title="The dashboard is temporarily unavailable."
          description="We couldn't fetch the software summary needed to render dashboard metrics."
          onRetry={() => {
            softwareQuery.refetch();
            summaryQuery.refetch();
          }}
        />
      )}

      {!isLoading && !isError && (
        <div className="grid gap-5 xl:grid-cols-[1.6fr,0.9fr]">
          <div className="space-y-5">
            <SoftwareSection software={software} isLoading={false} isError={false} onRetry={() => softwareQuery.refetch()} />
            <DiscoverySection software={software} isLoading={false} isError={false} onRetry={() => softwareQuery.refetch()} />
          </div>
          <div className="space-y-5">
            <AttentionPanel software={software} />
            <ActivityFeed software={software} />
          </div>
        </div>
      )}
    </section>
  );
}
