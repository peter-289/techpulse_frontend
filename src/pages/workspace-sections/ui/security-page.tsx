import { Check, ChevronDown, Copy, LifeBuoy, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ROUTE_PATHS } from '@/app/router/route-paths';
import {
  useSecurityScans,
  useSecuritySummary,
  type SecuritySummary,
} from '@/entities/security/api/security.queries';
import {
  SECURITY_BUCKET_CHIPS,
  SECURITY_DISPLAY_META,
  type SecurityBucket,
  type SecurityScan,
} from '@/entities/security/model/security.schema';
import { Badge } from '@/shared/ui/badge/badge';
import { EmptyState, ErrorState, LoadingState } from '@/shared/ui';
import { Segmented } from '@/shared/ui/segmented/segmented';
import { useUiStore } from '@/shared/store/ui-store';
import { SectionCard, SectionNote, SectionPageHeader } from './section-page';

/** The chip filter: one of the three buckets, or ``''`` for "show all". */
type BucketFilter = SecurityBucket | '';

const BUCKET_COUNT_KEYS: Record<SecurityBucket, 'needsAction' | 'inProgress' | 'passed'> = {
  needs_action: 'needsAction',
  in_progress: 'inProgress',
  passed: 'passed',
};

function relativeTime(value: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return `${Math.max(seconds, 1)} s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function absoluteTime(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(1)} ${units[unit]}`;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      className="sec-copy"
      aria-label={label}
      title={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? (
        <Check size={13} aria-hidden="true" />
      ) : (
        <Copy size={13} aria-hidden="true" />
      )}
      <span className="sr-only">{copied ? 'Copied' : label}</span>
    </button>
  );
}

function NextStep({
  scan,
  onContactSupport,
}: {
  scan: SecurityScan;
  onContactSupport: () => void;
}) {
  if (scan.nextAction === 'upload_fixed_version') {
    return (
      <Link className="sec-next" to={ROUTE_PATHS.workspaceUploadVersion}>
        Upload a fixed version
      </Link>
    );
  }
  if (scan.nextAction === 'contact_support') {
    return (
      <button type="button" className="sec-next" onClick={onContactSupport}>
        <LifeBuoy size={13} aria-hidden="true" />
        Contact support
      </button>
    );
  }
  return <span className="sec-cell-muted">—</span>;
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sec-detail">
      <span className="sec-detail-label">{label}</span>
      <span className="sec-detail-value">{children}</span>
    </div>
  );
}

function ScanRow({
  scan,
  expanded,
  onToggle,
  onContactSupport,
}: {
  scan: SecurityScan;
  expanded: boolean;
  onToggle: () => void;
  onContactSupport: () => void;
}) {
  const meta = SECURITY_DISPLAY_META[scan.displayState];
  // The support reference: the scan job while one exists, the artifact once
  // the job is gone. Either way it is the string support asks for first.
  const supportReference = scan.scanJobId ?? scan.artifactId;

  return (
    <div className="sec-row">
      <div className="sec-row-main">
        <button
          type="button"
          className="sec-row-file"
          aria-expanded={expanded}
          onClick={onToggle}
          data-label="File"
        >
          <ChevronDown
            size={14}
            className={expanded ? 'is-open' : undefined}
            aria-hidden="true"
          />
          <span className="sec-mono sec-row-name" title={scan.fileName}>
            {scan.fileName}
          </span>
        </button>
        <span className="sec-cell" data-label="Software & version">
          <span className="sec-cell-name">{scan.softwareName}</span>
          <span className="sec-mono sec-cell-muted">{scan.version}</span>
        </span>
        <span data-label="Status">
          <Badge variant={meta.tone}>{meta.label}</Badge>
        </span>
        <span
          className="sec-cell-muted"
          data-label="Last activity"
          title={absoluteTime(scan.lastActivityAt)}
        >
          {relativeTime(scan.lastActivityAt)}
        </span>
        <span className="sec-row-action" data-label="Next step">
          <NextStep scan={scan} onContactSupport={onContactSupport} />
        </span>
      </div>
      {expanded && (
        <div className="sec-row-details">
          <Detail label="SHA-256">
            <code className="sec-mono">{scan.sha256}</code>
            <CopyButton value={scan.sha256} label="Copy SHA-256" />
          </Detail>
          <Detail label="Size">{formatSize(scan.sizeBytes)}</Detail>
          <Detail label="Uploaded">{absoluteTime(scan.uploadedAt)}</Detail>
          <Detail label="Scan completed">
            {absoluteTime(scan.scanCompletedAt)}
          </Detail>
          <Detail label="Support reference">
            <code className="sec-mono">{supportReference}</code>
            <CopyButton
              value={supportReference}
              label="Copy support reference"
            />
          </Detail>
        </div>
      )}
    </div>
  );
}

export function SecurityPage() {
  const [bucket, setBucket] = useState<SecurityBucket | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const scansQuery = useSecurityScans({ bucket });
  const summaryQuery = useSecuritySummary();
  const setHelpCentreOpen = useUiStore((state) => state.setHelpCentreOpen);

  const items = scansQuery.data?.items ?? [];
  const summary: SecuritySummary | undefined = summaryQuery.data;

  const contactSupport = () => setHelpCentreOpen(true);

  return (
    <div className="sec-page">
      <SectionPageHeader
        eyebrow="Assurance · Security"
        title="Security Center"
        description="Scan outcomes for every artifact you own, and what to do next."
      />

      {summaryQuery.isLoading ? (
        <LoadingState label="Loading scan summary…" />
      ) : summaryQuery.isError || !summary ? (
        // A failed request must never show zeros: the chips are the counts,
        // and an error state says so instead of rendering 0/0/0.
        <ErrorState
          title="Summary unavailable"
          message="We could not load the scan summary."
          onRetry={() => summaryQuery.refetch()}
        />
      ) : (
        <Segmented<BucketFilter>
          className="sec-pills"
          buttonClassName="tp-btn tp-btn-sm tp-btn-ghost"
          ariaLabel="Filter scan records by status"
          value={bucket ?? ''}
          onChange={(value) => {
            // Clicking the active chip clears the filter; clicking another
            // selects it. ``''`` is the "nothing selected" value the Segmented
            // holds while no bucket is chosen.
            if (!value || value === bucket) {
              setBucket(null);
              return;
            }
            setBucket(value);
          }}
          options={SECURITY_BUCKET_CHIPS.map((chip) => ({
            value: chip.value,
            label: (
              <span className="sec-chip">
                {chip.label}
                <span className="sec-chip-count">
                  {summary[BUCKET_COUNT_KEYS[chip.value]]}
                </span>
              </span>
            ),
          }))}
        />
      )}

      <SectionCard
        title="Scan records"
        subtitle="Needs action first, then in progress, then passed"
        actions={
          scansQuery.data ? (
            <Badge variant="info">{scansQuery.data.total} results</Badge>
          ) : undefined
        }
      >
        {scansQuery.isLoading ? (
          <LoadingState label="Loading scan records…" />
        ) : scansQuery.isError ? (
          <ErrorState
            message="We could not load security scans."
            onRetry={() => scansQuery.refetch()}
          />
        ) : items.length === 0 ? (
          bucket ? (
            <EmptyState
              title="Nothing in this bucket"
              message="Try another filter, or upload a new version to scan."
            />
          ) : (
            <EmptyState
              title="No scans yet"
              message="Scan results appear here after your first upload."
            />
          )
        ) : (
          <div className="sec-list">
            <div className="sec-list-head">
              <span>File</span>
              <span>Software &amp; version</span>
              <span>Status</span>
              <span>Last activity</span>
              <span>Next step</span>
            </div>
            {items.map((scan) => (
              <ScanRow
                key={scan.artifactId}
                scan={scan}
                expanded={expandedId === scan.artifactId}
                onToggle={() =>
                  setExpandedId(expandedId === scan.artifactId ? null : scan.artifactId)
                }
                onContactSupport={contactSupport}
              />
            ))}
          </div>
        )}
      </SectionCard>

      <SectionNote icon={<ShieldCheck size={16} />}>
        <p>
          Passed and published artifacts need nothing from you. A rejected
          artifact can be replaced by uploading a fixed version; blocked,
          failed and unavailable states are best resolved with{' '}
          <strong>support</strong>, who can pull the scan record behind the
          reference shown on each row.
        </p>
      </SectionNote>
    </div>
  );
}