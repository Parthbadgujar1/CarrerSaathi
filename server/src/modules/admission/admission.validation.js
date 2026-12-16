import { z } from 'zod';
import { objectId, text, optionalUrl, pagination, boolish } from '../../utils/schemas.js';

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
  isActive: boolish.optional(),
});

const slug = z.string().trim().toLowerCase().min(3).max(120).regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and hyphens');

export const institutionBodySchema = z.object({
  name: text(160, 3),
  slug,
  type: z.enum(['university', 'college', 'polytechnic', 'school', 'online']).default('college'),
  description: text(2000).optional().default(''),
  website: optionalUrl.default(''),
  location: text(160).optional().default(''),
  isVerified: boolish.optional().default(true), // created by an admin, so trusted
});

export const programmeBodySchema = z.object({
  institution: objectId,
  name: text(160, 3),
  slug,
  level: z.enum(['diploma', 'ug', 'pg', 'phd', 'certification']).default('ug'),
  duration: text(80).optional().default(''),
  eligibility: text(1000).optional().default(''),
  documentsRequired: z.array(text(120)).max(20).default([]),
  deadline: z.coerce.date().optional().nullable(),
  fee: text(120).optional().default(''),
  seats: z.coerce.number().int().min(0).optional().nullable(),
  isActive: boolish.optional().default(true),
});
