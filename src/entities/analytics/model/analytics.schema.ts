import { z } from 'zod';

export const ANALYTICS_RANGES = [7, 30, 90] as const;

export type AnalyticsDays = (typeof ANALYTICS_RANGES)[number];

const nonNegativeInt = z.number().int().nonnegative();

export const analyticsRangeDaysSchema = z.union([
  z.literal(ANALYTICS_RANGES[0]),
  z.literal(ANALYTICS_RANGES[1]),
  z.literal(ANALYTICS_RANGES[2]),
]);

export const analyticsPointSchema = z
  .object({
    date: z.iso.date(),
    downloads: nonNegativeInt,
  })
  .strict();

export const analyticsTopItemSchema = z
  .object({
    software_id: z.string().min(1),
    name: z.string().min(1),
    downloads: nonNegativeInt,
  })
  .strict();

export const analyticsTotalsSchema = z
  .object({
    downloads: nonNegativeInt,
    all_time_downloads: nonNegativeInt,
    active_software: nonNegativeInt,
    catalogue_size: nonNegativeInt,
  })
  .strict();

export const analyticsSummarySchema = z
  .object({
    range_days: analyticsRangeDaysSchema,
    generated_at: z.iso.datetime({ offset: true }),
    totals: analyticsTotalsSchema,
    series: z.array(analyticsPointSchema),
    top_software: z.array(analyticsTopItemSchema),
  })
  .strict();

export type AnalyticsSummary = z.infer<typeof analyticsSummarySchema>;
export type AnalyticsPoint = z.infer<typeof analyticsPointSchema>;
export type AnalyticsTopItem = z.infer<typeof analyticsTopItemSchema>;
export type AnalyticsTotals = z.infer<typeof analyticsTotalsSchema>;
