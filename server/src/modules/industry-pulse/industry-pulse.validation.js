import { z } from 'zod';
import { objectId, text, optionalUrl, pagination, stringList } from '../../utils/schemas.js';
import { INDUSTRY_PULSE_CATEGORIES } from '../../config/constants.js';

export const idParam = z.object({ id: objectId });
export const slugParam = z.object({ slug: z.string().trim().min(2).max(220).regex(/^[a-z0-9-]+$/i) });

export const pulseQuery = z.object({
  ...pagination,
  q: text(100).optional(),
  category: z.enum(INDUSTRY_PULSE_CATEGORIES).optional(),
  domain: text(120).optional(),
  status: z.enum(['draft', 'pending', 'published', 'archived']).optional(),
  featured: z.enum(['true', 'false']).optional(),
  forMe: z.enum(['true', 'false']).optional(),
});

export const pulseBodySchema = z.object({
  title: text(200, 5),
  slug: z.string().trim().min(3).max(220).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers and hyphens only'),
  summary: text(600, 10),
  content: text(10000).optional().default(''),
  category: z.enum(INDUSTRY_PULSE_CATEGORIES),
  domain: text(120).optional().default(''),
  sourceName: text(160).optional().default(''),
  sourceUrl: optionalUrl.default(''),
  publishedAt: z.coerce.date().optional().nullable(),
  whyItMatters: text(2000).optional().default(''),
  skillsBecomingRelevant: stringList(30, 80).default([]),
  rolesConnected: stringList(30, 100).default([]),
  suggestedLearning: text(2000).optional().default(''),
  suggestedProject: text(2000).optional().default(''),
  tags: z.array(objectId).max(20).default([]),
  relatedRoadmaps: z.array(objectId).max(20).default([]),
  relatedChallenges: z.array(objectId).max(20).default([]),
  status: z.enum(['draft', 'pending', 'published', 'archived']).default('draft'),
  isFeatured: z.boolean().optional().default(false),
});

export const pulseUpdateSchema = z.object({
  title: text(200).optional(),
  slug: z.string().trim().min(3).max(220).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers and hyphens only').optional(),
  summary: text(600).optional(),
  content: text(10000).optional(),
  category: z.enum(INDUSTRY_PULSE_CATEGORIES).optional(),
  domain: text(120).optional(),
  sourceName: text(160).optional(),
  sourceUrl: optionalUrl.optional(),
  publishedAt: z.coerce.date().optional().nullable(),
  whyItMatters: text(2000).optional(),
  skillsBecomingRelevant: stringList(30, 80).optional(),
  rolesConnected: stringList(30, 100).optional(),
  suggestedLearning: text(2000).optional(),
  suggestedProject: text(2000).optional(),
  tags: z.array(objectId).max(20).optional(),
  relatedRoadmaps: z.array(objectId).max(20).optional(),
  relatedChallenges: z.array(objectId).max(20).optional(),
  status: z.enum(['draft', 'pending', 'published', 'archived']).optional(),
  isFeatured: z.boolean().optional(),
});

export const pulseModerateSchema = z.object({
  status: z.enum(['published', 'archived', 'draft']),
  moderationNotes: text(1000).optional().default(''),
});
