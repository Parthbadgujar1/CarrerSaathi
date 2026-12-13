import { z } from 'zod';
import { objectId, text, optionalUrl, pagination } from '../../utils/schemas.js';

export const idParam = z.object({ id: objectId });

export const knowledgeBodySchema = z.object({
  institution: objectId,
  programme: objectId.optional().nullable(),
  title: text(200, 3),
  content: text(5000, 10),
  source: text(300).optional().default(''),
  validUntil: z.coerce.date().optional().nullable(),
  tags: z.array(text(80)).max(20).default([]),
  isApproved: z.boolean().optional().default(false),
});

export const applicationBodySchema = z.object({
  institution: objectId,
  programme: objectId,
  documents: z.array(optionalUrl).max(10).default([]),
});

export const applicationStatusSchema = z.object({
  status: z.enum(['accepted', 'rejected', 'withdrawn']),
  decisionNotes: text(1000).optional().default(''),
});

export const admissionChatSchema = z.object({
  question: text(1000, 3),
  institution: objectId.optional().nullable(),
  preferLLM: z.boolean().optional().default(false),
});

export const programmeQuery = z.object({
  ...pagination,
  q: text(100).optional(),
  institution: objectId.optional(),
  level: z.enum(['diploma', 'ug', 'pg', 'phd', 'certification']).optional(),
  isActive: z.boolean().optional(),
});
