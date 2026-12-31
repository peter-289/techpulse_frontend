import { z } from 'zod';

/**
 * The security centre's wire contract, stated once.
 *
 * The server decides every scan's display state, bucket and next action
 * (see the backend's `scan_display` mapping); the client never interprets
 * raw artifact or scan-job statuses. These schemas are strict on purpose: a
 * record the client cannot understand surfaces as an error, never as a
 * guessed label or a zero.
 */

export const SECURITY_DISPLAY_STATES = [
  'waiting',
  'scanning',
  'passed',
  'published',
  'blocked',
  'rejected',
  'failed',
  'unavailable',
] as const;

export const SECURITY_BUCKETS = ['needs_action', 'in_progress', 'passed'] as const;

export const SECURITY_NEXT_ACTIONS = [
  'none',
  'upload_fixed_version',
  'contact_support',
] as const;

export type SecurityDisplayState = (typeof SECURITY_DISPLAY_STATES)[number];
export type SecurityBucket = (typeof SECURITY_BUCKETS)[number];
export type SecurityNextAction = (typeof SECURITY_NEXT_ACTIONS)[number];

export const securityDisplayStateSchema = z.enum(SECURITY_DISPLAY_STATES);
export const securityBucketSchema = z.enum(SECURITY_BUCKETS);
export const securityNextActionSchema = z.enum(SECURITY_NEXT_ACTIONS);

/** One scan record exactly as the API sends it (snake_case). */
export const securityScanWireSchema = z.object({
  artifact_id: z.string(),
  scan_job_id: z.string().nullable(),
  software_id: z.string(),
  software_name: z.string(),
  version: z.string(),
  file_name: z.string(),
  sha256: z.string(),
  size_bytes: z.number(),
  display_state: securityDisplayStateSchema,
  bucket: securityBucketSchema,
  next_action: securityNextActionSchema,
  uploaded_at: z.string(),
  last_activity_at: z.string(),
  scan_completed_at: z.string().nullable(),
});

/** The paged envelope the list endpoint answers with. */
export const securityScanListWireSchema = z.object({
  items: z.array(securityScanWireSchema),
  total: z.number(),
  limit: z.number(),
  offset: z.number(),
  bucket: securityBucketSchema.nullable(),
});

/** The summary endpoint's bucket counts; they always add up to `total`. */
export const securitySummaryWireSchema = z.object({
  total: z.number(),
  needs_action: z.number(),
  in_progress: z.number(),
  passed: z.number(),
});

export type SecurityScanWire = z.infer<typeof securityScanWireSchema>;
export type SecurityScanListWire = z.infer<typeof securityScanListWireSchema>;
export type SecuritySummaryWire = z.infer<typeof securitySummaryWireSchema>;

/** The camelCase model the components consume. */
export const securityScanSchema = z.object({
  artifactId: z.string(),
  scanJobId: z.string().nullable(),
  softwareId: z.string(),
  softwareName: z.string(),
  version: z.string(),
  fileName: z.string(),
  sha256: z.string(),
  sizeBytes: z.number(),
  displayState: securityDisplayStateSchema,
  bucket: securityBucketSchema,
  nextAction: securityNextActionSchema,
  uploadedAt: z.string(),
  lastActivityAt: z.string(),
  scanCompletedAt: z.string().nullable(),
});

export type SecurityScan = z.infer<typeof securityScanSchema>;

export function toSecurityScan(wire: SecurityScanWire): SecurityScan {
  return securityScanSchema.parse({
    artifactId: wire.artifact_id,
    scanJobId: wire.scan_job_id,
    softwareId: wire.software_id,
    softwareName: wire.software_name,
    version: wire.version,
    fileName: wire.file_name,
    sha256: wire.sha256,
    sizeBytes: wire.size_bytes,
    displayState: wire.display_state,
    bucket: wire.bucket,
    nextAction: wire.next_action,
    uploadedAt: wire.uploaded_at,
    lastActivityAt: wire.last_activity_at,
    scanCompletedAt: wire.scan_completed_at,
  });
}

/**
 * How each server-decided state is labelled and toned.
 *
 * Only `passed` and `published` carry success styling — everything else is
 * neutral, in-progress, warning or danger, so a green badge always means the
 * artifact is actually shippable. The labels are the product's voice for the
 * states; changing one is a copy decision, not a styling one.
 */
export type SecurityStateTone = 'default' | 'success' | 'warning' | 'danger' | 'info';

export const SECURITY_DISPLAY_META: Record<
  SecurityDisplayState,
  { label: string; tone: SecurityStateTone }
> = {
  waiting: { label: 'Waiting to scan', tone: 'info' },
  scanning: { label: 'Scanning', tone: 'info' },
  passed: { label: 'Passed scan', tone: 'success' },
  published: { label: 'Published', tone: 'success' },
  blocked: { label: 'Blocked: flagged as suspicious', tone: 'danger' },
  rejected: { label: 'Rejected', tone: 'danger' },
  failed: { label: "Scan couldn't complete", tone: 'warning' },
  unavailable: { label: 'Status unavailable', tone: 'warning' },
};

/** The filter chips, in the order the list orders its buckets. */
export const SECURITY_BUCKET_CHIPS: {
  value: SecurityBucket;
  label: string;
}[] = [
  { value: 'needs_action', label: 'Needs action' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'passed', label: 'Passed' },
];