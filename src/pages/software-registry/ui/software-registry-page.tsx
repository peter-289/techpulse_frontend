import { useMemo, useState } from 'react';
import { Download, Eye, RefreshCw, Search, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {downloadSoftwareVersion, useSoftwareList } from '../../../entities/software/api/software.queries';
import { ROUTE_PATHS, softwareDetailsPath } from '../../../app/router/route-paths';
import { Badge } from '../../../shared/ui/badge/badge';
import { Button } from '../../../shared/ui/button/button';
import { Card } from '../../../shared/ui/card/card';
import { Input } from '../../../shared/ui/input/input';
import { Select } from '../../../shared/ui/select/select';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';

function formatMoney(cents: number, currency = 'USD') {
  const amount = Number(cents || 0) / 100;
  if (amount <= 0) return 'Free';
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
}

export function SoftwareRegistryPage({ scope = 'my-software' }: { scope?: 'my-software' | 'discover' }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const { data, isLoading, isError, error, refetch, isFetching } = useSoftwareList(120);

  const isDiscover = scope === 'discover';
  const title = isDiscover ? 'Discover software' : 'My software';
  const description = isDiscover ? 'Browse public packages available for discovery and download.' : 'Review your software inventory and release details.';

  const categories = useMemo(() => ['all', ...Array.from(new Set((data ?? []).map((item) => item.category).filter(Boolean))).sort()], [data]);
  const filtered = useMemo(() => {
    return (data ?? []).filter((pkg) => {
      const matchesScope = isDiscover ? pkg.is_public : true;
      const text = `${pkg.name} ${pkg.description} ${pkg.category}`.toLowerCase();
      if (!matchesScope) return false;
      if (query && !text.includes(query.toLowerCase())) return false;
      if (category !== 'all' && pkg.category !== category) return false;
      return true;
    });
  }, [data, query, category, isDiscover]);

  const totals = useMemo(() => {
    const rows = data ?? [];
    const visibleRows = isDiscover ? rows.filter((pkg) => pkg.is_public) : rows;
    return {
      public: visibleRows.filter((pkg) => pkg.is_public).length,
      paid: visibleRows.filter((pkg) => Number(pkg.price_cents || 0) > 0).length,
      downloads: visibleRows.reduce((sum, pkg) => sum + Number(pkg.download_count || 0), 0),
    };
  }, [data, isDiscover]);

  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw size={15} /> Refresh
          </Button>
          <Button onClick={() => navigate(ROUTE_PATHS.workspaceUploadSoftware)}>
            <Upload size={15} /> Upload
          </Button>
        </div>
      </header>

      {isLoading && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><Skeleton className="h-24 w-full" /></Card>
          ))}
        </div>
      )}

      {isError && (
        <Card className="border-red-500/40">
          <h2 className="text-base font-medium text-red-700">{isDiscover ? 'Discovery unavailable' : 'Software list unavailable'}</h2>
          <p className="mt-1 text-sm text-slate-600">{error instanceof Error ? error.message : 'Unexpected error while loading software.'}</p>
          <Button className="mt-3" variant="danger" onClick={() => refetch()}>
            Retry
          </Button>
        </Card>
      )}

      {!isLoading && !isError && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Card className="border-l-4 border-l-blue-600">
              <p className="text-xs text-slate-500">Visible packages</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{totals.public}</p>
            </Card>
            <Card className="border-l-4 border-l-amber-400">
              <p className="text-xs text-slate-500">Paid packages</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{totals.paid}</p>
            </Card>
            <Card className="border-l-4 border-l-cyan-500">
              <p className="text-xs text-slate-500">Total downloads</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{totals.downloads}</p>
            </Card>
          </div>

          <Card className="grid gap-3 rounded-admin-panel border-admin-border bg-admin-surface p-4 lg:grid-cols-[1fr,220px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 text-slate-900" size={15} />
              <Input className="pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={isDiscover ? 'Search discoverable software' : 'Search your software'} />
            </div>
            <Select className="software-category-select" value={category} onChange={(event) => setCategory(event.target.value)}>
              {categories.map((item) => (
                <option key={item} value={item}>{item === 'all' ? 'All categories' : item}</option>
              ))}
            </Select>
          </Card>

          <div className="text-xs text-slate-900">{isFetching ? 'Refreshing in background...' : `${filtered.length} of ${data?.length ?? 0} packages shown`}</div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((pkg) => (
              <Card key={pkg.id} className="transition-colors hover:border-blue-600/30 hover:-translate-y-0.5">
                <div className="flex h-full flex-col gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold text-slate-900">{pkg.name}</h3>
                      <Badge variant={pkg.viewer_has_access ? 'success' : 'warning'}>{pkg.viewer_has_access ? 'Available' : 'Locked'}</Badge>
                    </div>
                    <p className="line-clamp-2 min-h-10 text-sm text-slate-600">{pkg.description || 'No description provided.'}</p>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-900">
                      <span>{pkg.is_public ? 'Public' : 'Private'}</span>
                      <span>{pkg.category}</span>
                      <span>{formatMoney(pkg.price_cents, pkg.currency)}</span>
                    </div>
                  </div>
                  <div className="mt-auto grid grid-cols-3 gap-2 rounded-lg border border-blue-600/10 bg-slate-50/90 p-2 text-xs text-slate-500">
                    <span><strong className="block text-slate-900">{pkg.latest_version || '-'}</strong>Latest</span>
                    <span><strong className="block text-slate-900">{pkg.download_count || 0}</strong>Downloads</span>
                    <span><strong className="block text-slate-900">{pkg.owner_id || '-'}</strong>Owner</span>
                  </div>
                  <div className="flex gap-2">
                    <Button className="flex-1" variant="secondary" onClick={() => navigate(softwareDetailsPath(pkg.id), { state: { software: pkg } })}>
                      <Eye size={14} /> Details
                    </Button>
                    <Button
                      className="flex-1"
                      variant="ghost"
                      disabled={!pkg.viewer_has_access || !pkg.latest_version}
                      onClick={() => {
                        if (pkg.latest_version) void downloadSoftwareVersion(pkg.id, pkg.latest_version);
                      }}
                    >
                      <Download size={14} /> Download
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
          {filtered.length === 0 && <Card><p className="text-sm text-slate-500">No packages match your filters.</p></Card>}
        </div>
      )}
    </section>
  );
}
