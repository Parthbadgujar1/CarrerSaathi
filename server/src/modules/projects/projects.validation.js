import { z } from 'zod';
import { objectId, text, optionalUrl, pagination, stringList } from '../../utils/schemas.js';
import { PROJECT_STATUS } from '../../config/constants.js';

export const idParam = z.object({ id: objectId });

export const projectQuery = z.object({
  ...pagination,
  q: text(100).optional(),
  status: z.enum(PROJECT_STATUS).optional(),
  domain: text(120).optional(),
  verified: z.enum(['true', 'false']).optional(),
  organization: objectId.optional(),
  challenge: objectId.optional(),
  forMe: z.enum(['true', 'false']).optional(),
});

export const projectBodySchema = z.object({
  challenge: objectId,
  title: text(160, 3),
  description: text(3000).optional().default(''),
  goal: text(2000).optional().default(''),
  status: z.enum(PROJECT_STATUS).default('proposed'),
  domain: text(120).optional().default(''),
  skillsUsed: stringList(30, 80).default([]),
  technologies: stringList(30, 80).default([]),
  deliverables: stringList(50, 300).default([]),
  repositoryUrl: optionalUrl.default(''),
  liveDemoUrl: optionalUrl.default(''),
  documentationUrl: optionalUrl.default(''),
  dueAt: z.coerce.date().optional().nullable(),
  startedAt: z.coerce.date().optional().nullable(),
});

export const milestoneBodySchema = z.object({
  title: text(160, 3),
  description: text(2000).optional().default(''),
  dueAt: z.coerce.date().optional().nullable(),
  order: z.coerce.number().int().min(0).default(0),
  assignedTo: objectId.optional().nullable(),
  deliverableDescription: text(1000).optional().default(''),
  acceptanceCriteria: text(2000).optional().default(''),
});

export const milestoneUpdateSchema = z.object({
  title: text(160).optional(),
  description: text(2000).optional(),
  dueAt: z.coerce.date().optional().nullable(),
  order: z.coerce.number().int().min(0).optional(),
  status: z.enum(['pending', 'in-progress', 'completed', 'blocked']).optional(),
  completedAt: z.coerce.date().optional().nullable(),
  assignedTo: objectId.optional().nullable(),
  deliverableDescription: text(1000).optional(),
  acceptanceCriteria: text(2000).optional(),
});

export const projectUpdateSchema = z.object({
  title: text(160).optional(),
  description: text(3000).optional(),
  goal: text(2000).optional(),
  status: z.enum(PROJECT_STATUS).optional(),
  domain: text(120).optional(),
  skillsUsed: stringList(30, 80).optional(),
  technologies: stringList(30, 80).optional(),
  deliverables: stringList(50, 300).optional(),
  repositoryUrl: optionalUrl.optional(),
  liveDemoUrl: optionalUrl.optional(),
  documentationUrl: optionalUrl.optional(),
  dueAt: z.coerce.date().optional().nullable(),
});
