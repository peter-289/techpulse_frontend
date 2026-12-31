import { z } from 'zod';

/**
 * The Artifact Explorer's row model.
 *
 * The explorer shows the same scan-decided state the Security Center does,
 * so its rows come from the security list endpoint and carry the server's
 * `display_state` — there is no client-side status classifier here, and no
 * fallback that invents rows from the software catalogue.
 */
export const artifactSchema = z.object({
  id: z.string(),
  softwareId: z.string(),
  softwareName: z.string(),
  version: z.string(),
  fileName: z.string(),
  sizeBytes: z.number(),
  sha256: z.string(),
  displayState: z.enum([
    'waiting',
    'scanning',
    'passed',
    'published',
    'blocked',
    'rejected',
    'failed',
    'unavailable',
  ]),
  uploadedAt: z.string(),
});

export type Artifact = z.infer<typeof artifactSchema>;