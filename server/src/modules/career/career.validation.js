import { z } from 'zod';
import { objectId, text, pagination } from '../../utils/schemas.js';

export const idParam = z.object({ id: objectId });

export const roleBodySchema = z.object({
  title: text(120, 2),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers and hyphens only'),
  domain: text(100).optional().default(''),
  description: text(2000).optional().default(''),
  requiredSkills: z.array(text(80)).max(50).default([]),
  preferredSkills: z.array(text(80)).max(50).default([]),
  relatedInterests: z.array(text(80)).max(50).default([]),
  suitableTracks: z.array(text(80)).max(30).default([]),
  suitableDegrees: z.array(text(80)).max(30).default([]),
  salaryInfo: text(200).optional().default(''),
  demandLevel: z.enum(['high', 'medium', 'low']).default('medium'),
});

export const recommendSchema = z.object({
  weights: z.object({
    interest: z.coerce.number().min(0).max(1).optional(),
    skills: z.coerce.number().min(0).max(1).optional(),
    academic: z.coerce.number().min(0).max(1).optional(),
    assessment: z.coerce.number().min(0).max(1).optional(),
    preferences: z.coerce.number().min(0).max(1).optional(),
    projects: z.coerce.number().min(0).max(1).optional(),
  }).optional(),
});

export const recommendationQuery = z.object({
  ...pagination,
  student: objectId.optional(),
  domain: text(100).optional(),
});

export const skillAssessSchema = z.object({
  skill: text(80, 2),
  proficiency: z.coerce.number().int().min(1).max(5),
  source: z.enum(['self', 'test', 'project', 'mentor']).default('self'),
});
