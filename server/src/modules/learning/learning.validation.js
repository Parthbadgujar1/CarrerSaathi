import { z } from 'zod';
import { objectId, text, pagination, optionalUrl } from '../../utils/schemas.js';

export const idParam = z.object({ id: objectId });

export const listQuery = z.object({ ...pagination });
export const resourceQuery = z.object({ ...pagination, q: text(100).optional(), type: z.string().max(20).optional(), skill: text(80).optional() });
export const activityQuery = z.object({ ...pagination, learningPath: objectId.optional() });

export const generateSchema = z.object({
  targetRole: text(120, 2),
  weeks: z.coerce.number().int().min(1).max(52).default(4),
});

export const resourceBodySchema = z.object({
  title: text(160, 2),
  url: optionalUrl.default(''),
  type: z.enum(['course', 'doc', 'video', 'practice', 'book', 'tool']).default('course'),
  skills: z.array(text(80)).max(30).default([]),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  duration: text(80).optional().default(''),
  isFree: z.boolean().optional().default(true),
});

export const activityBodySchema = z.object({
  learningPath: objectId.optional().nullable(),
  week: z.coerce.number().int().min(1).optional().nullable(),
  skill: text(80).optional().default(''),
  resource: text(160).optional().default(''),
  status: z.enum(['not-started', 'in-progress', 'completed']).default('not-started'),
  quizScore: z.coerce.number().min(0).max(100).optional().nullable(),
});
