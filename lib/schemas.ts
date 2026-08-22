import { z } from 'zod';

export const EventType = z.enum(['PAGE_ENTER','PAGE_ACTIVE','PAGE_INACTIVE','PAGE_LEAVE']);

export const ArticlePayload = z.object({
  url: z.string().url().nullable().optional(),
  domain: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  content: z.string().nullable().optional()
});

export const eventSchema = z.object({
  event_id: z.string(),
  event_type: EventType,
  client_id: z.string().nullable().optional(),
  session_id: z.string(),
  timestamp: z.string(),
  url: z.string().url().nullable().optional(),
  domain: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  active_duration_ms: z.number().int().nonnegative().nullable().optional(),
  reason: z.string().nullable().optional(),
  article: ArticlePayload.optional()
});

export type Event = z.infer<typeof eventSchema>;
