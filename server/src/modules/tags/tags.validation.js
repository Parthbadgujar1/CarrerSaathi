import { z } from 'zod';
import { objectId, text, pagination } from '../../utils/schemas.js';
import { TAG_CATEGORIES, TAG_STATUS } from '../../config/constants.js';

export const idParam = z.object({ id: objectId });
export const slugParam = z.object({ slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/i) });

export const tagQuery = z.object({
  ...pagination,
  q: text(100).optional(),
  category: z.enum(TAG_CATEGORIES).optional(),
  status: z.enum(TAG_STATUS).optional(),
});

export const tagBodySchema = z.object({
  name: text(100, 2),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers and hyphens only'),
  category: z.enum(TAG_CATEGORIES),
  description: text(500).optional().default(''),
  aliases: z.array(text(80)).max(30).default([]),
  relatedSkills: z.array(objectId).max(50).default([]),
  relatedRoles: z.array(text(100)).max(30).default([]),
  relatedDomains: z.array(text(100)).max(30).default([]),
  status: z.enum(TAG_STATUS).default('active'),
});

export const tagUpdateSchema = z.object({
  name: text(100).optional(),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers and hyphens only').optional(),
  category: z.enum(TAG_CATEGORIES).optional(),
  description: text(500).optional(),
  aliases: z.array(text(80)).max(30).optional(),
  relatedSkills: z.array(objectId).max(50).optional(),
  relatedRoles: z.array(text(100)).max(30).optional(),
  relatedDomains: z.array(text(100)).max(30).optional(),
  status: z.enum(TAG_STATUS).optional(),
  mergedInto: objectId.optional().nullable(),
});

export const tagMergeSchema = z.object({
  into: objectId,
});
