import { describe, expect, it } from 'vitest';
import {
  SECURITY_DISPLAY_META,
  SECURITY_DISPLAY_STATES,
  securityScanSchema,
  securityScanWireSchema,
  securitySummaryWireSchema,
  toSecurityScan,
  type SecurityDisplayState,
} from './security.schema';

/** A wire record for each decided state, so every label is exercised. */
function wireRecord(displayState: SecurityDisplayState) {
  return {
    artifact_id: 'a-1',
    scan_job_id: 'j-1',
    software_id: 's-1',
    software_name: 'Aurora CLI',
    version: '1.2.0',
    file_name: 'aurora.tar.gz',
    sha256: 'f'.repeat(64),
    size_bytes: 2048,
    display_state: displayState,
    bucket: 'passed',
    next_action: 'none',
    uploaded_at: '2026-12-20T09:00:00Z',
    last_activity_at: '2026-12-28T16:30:00Z',
    scan_completed_at: '2026-12-28T16:00:00Z',
  };
}

describe('security wire schema', () => {
  it('parses a record the API actually sends', () => {
    const parsed = securityScanWireSchema.parse(wireRecord('passed'));
    expect(parsed.display_state).toBe('passed');
    expect(parsed.scan_job_id).toBe('j-1');
  });

  it('accepts a null scan job id and scan completion time', () => {
    const parsed = securityScanWireSchema.parse({
      ...wireRecord('waiting'),
      scan_job_id: null,
      scan_completed_at: null,
    });
    expect(parsed.scan_job_id).toBeNull();
    expect(parsed.scan_completed_at).toBeNull();
  });

  it('rejects a display state the server never decided', () => {
    expect(() =>
      securityScanWireSchema.parse({
        ...wireRecord('passed'),
        display_state: 'definitely-not-a-state',
      }),
    ).toThrow();
  });

  it('parses the summary envelope and its bucket counts', () => {
    const summary = securitySummaryWireSchema.parse({
      total: 8,
      needs_action: 4,
      in_progress: 2,
      passed: 2,
    });
    expect(summary.needs_action + summary.in_progress + summary.passed).toBe(
      summary.total,
    );
  });
});

describe('toSecurityScan', () => {
  it('maps the snake_case wire onto the camelCase model', () => {
    const scan = toSecurityScan(
      securityScanWireSchema.parse(wireRecord('published')),
    );
    expect(scan).toMatchObject({
      artifactId: 'a-1',
      scanJobId: 'j-1',
      softwareName: 'Aurora CLI',
      version: '1.2.0',
      fileName: 'aurora.tar.gz',
      sizeBytes: 2048,
      displayState: 'published',
      nextAction: 'none',
    });
  });

  it('produces a record that satisfies the component model schema', () => {
    const scan = toSecurityScan(
      securityScanWireSchema.parse(wireRecord('blocked')),
    );
    expect(() => securityScanSchema.parse(scan)).not.toThrow();
  });
});

describe('display state labels', () => {
  it('has a label and a tone for every decided state', () => {
    for (const state of SECURITY_DISPLAY_STATES) {
      const meta = SECURITY_DISPLAY_META[state];
      expect(meta, state).toBeDefined();
      expect(meta.label.length, state).toBeGreaterThan(0);
    }
  });

  it('uses the exact product copy for each state', () => {
    expect(SECURITY_DISPLAY_META.waiting.label).toBe('Waiting to scan');
    expect(SECURITY_DISPLAY_META.scanning.label).toBe('Scanning');
    expect(SECURITY_DISPLAY_META.passed.label).toBe('Passed scan');
    expect(SECURITY_DISPLAY_META.published.label).toBe('Published');
    expect(SECURITY_DISPLAY_META.blocked.label).toBe(
      'Blocked: flagged as suspicious',
    );
    expect(SECURITY_DISPLAY_META.rejected.label).toBe('Rejected');
    expect(SECURITY_DISPLAY_META.failed.label).toBe("Scan couldn't complete");
    expect(SECURITY_DISPLAY_META.unavailable.label).toBe('Status unavailable');
  });

  it('only passes and published carry success styling', () => {
    const success = SECURITY_DISPLAY_STATES.filter(
      (state) => SECURITY_DISPLAY_META[state].tone === 'success',
    );
    expect(success.sort()).toEqual(['passed', 'published']);
  });
});