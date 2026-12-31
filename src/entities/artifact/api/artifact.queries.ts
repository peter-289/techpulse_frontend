import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { httpClient as api } from '@/shared/api/http-client';
import { queryKeys } from '../../../shared/lib/query/query-keys';
import { artifactSchema, type Artifact } from '../model/artifact.schema';

/**
 * The slice of the security list envelope the explorer reads. The endpoint
 * answers with more fields than this (bucket, next_action, timestamps);
 * unknown keys are ignored, and the fields used must be exactly right — a
 * response that does not parse surfaces as an error, never as invented rows.
 */
const artifactListWireSchema = z.object({
  items: z.array(
    z.object({
      artifact_id: z.string(),
      software_id: z.string(),
      software_name: z.string(),
      version: z.string(),
      file_name: z.string(),
      size_bytes: z.number(),
      sha256: z.string(),
      display_state: z.enum([
        'waiting',
        'scanning',
        'passed',
        'published',
        'blocked',
        'rejected',
        'failed',
        'unavailable',
      ]),
      uploaded_at: z.string(),
    }),
  ),
  total: z.number(),
});

export function useArtifacts(limit = 50) {
  return useQuery({
    queryKey: [...queryKeys.software.all, 'artifacts', { limit }] as const,
    queryFn: async (): Promise<Artifact[]> => {
      // The explorer shows scan-decided state, so it reads the same endpoint
      // the Security Center does. The old fallback that derived fake rows
      // from the software catalogue is gone: a failed or empty response is
      // reported as such, not papered over with catalogue data.
      const response = await api.get('/api/v1/security/scans', {
        params: { limit },
      });
      const list = artifactListWireSchema.parse(response.data);
      return list.items.map((row) =>
        artifactSchema.parse({
          id: row.artifact_id,
          softwareId: row.software_id,
          softwareName: row.software_name,
          version: row.version,
          fileName: row.file_name,
          sizeBytes: row.size_bytes,
          sha256: row.sha256,
          displayState: row.display_state,
          uploadedAt: row.uploaded_at,
        }),
      );
    },
  });
}