import { z } from 'zod';
import { objectId, text, optionalUrl, pagination, stringList } from '../../utils/schemas.js';
import { PORTFOLIO_VERIFICATION_LEVEL, SUBMISSION_EVIDENCE_TYPES } from '../../config/constants.js';

export const idParam = z.object({ id: objectId });

export const portfolioQuery = z.object({
  ...pagination,
  q: text(100).optional(),
  type: z.enum(['challenge-project', 'self-project', 'academic-project', 'certification', 'achievement']).optional(),
  verificationLevel: z.enum(PORTFOLIO_VERIFICATION_LEVEL).optional(),
  isPublic: z.enum(['true', 'false']).optional(),
  domain: text(120).optional(),
  skill: text(80).optional(),
  user: objectId.optional(),
  forMe: z.enum(['true', 'false']).optional(),
});

export const portfolioBodySchema = z.object({
  project: objectId.optional().nullable(),
  title: text(160, 3),
  description: text(3000).optional().default(''),
  summary: text(300).optional().default(''),
  domain: text(120).optional().default(''),
  skills: stringList(30, 80).default([]),
  technologies: stringList(30, 80).default([]),
  roles: stringList(20, 100).default([]),
  type: z.enum(['challenge-project', 'self-project', 'academic-project', 'certification', 'achievement']).default('self-project'),
  verificationLevel: z.enum(PORTFOLIO_VERIFICATION_LEVEL).default('self-reported'),
  repositoryUrl: optionalUrl.default(''),
  liveDemoUrl: optionalUrl.default(''),
  documentationUrl: optionalUrl.default(''),
  mediaUrls: z.array(optionalUrl).max(10).default([]),
  startedAt: z.coerce.date().optional().nullable(),
  completedAt: z.coerce.date().optional().nullable(),
  durationWeeks: z.coerce.number().int().min(1).optional().nullable(),
  teamSize: z.coerce.number().int().min(1).optional().nullable(),
  teamMembers: z.array(objectId).max(20).default([]),
  isPublic: z.boolean().optional().default(true),
  showContact: z.boolean().optional().default(false),
});

export const portfolioUpdateSchema = z.object({
  title: text(160).optional(),
  description: text(3000).optional(),
  summary: text(300).optional(),
  domain: text(120).optional(),
  skills: stringList(30, 80).optional(),
  technologies: stringList(30, 80).optional(),
  roles: stringList(20, 100).optional(),
  type: z.enum(['challenge-project', 'self-project', 'academic-project', 'certification', 'achievement']).optional(),
  verificationLevel: z.enum(PORTFOLIO_VERIFICATION_LEVEL).optional(),
  repositoryUrl: optionalUrl.optional(),
  liveDemoUrl: optionalUrl.optional(),
  documentationUrl: optionalUrl.optional(),
  mediaUrls: z.array(optionalUrl).max(10).optional(),
  startedAt: z.coerce.date().optional().nullable(),
  completedAt: z.coerce.date().optional().nullable(),
  durationWeeks: z.coerce.number().int().min(1).optional().nullable(),
  teamSize: z.coerce.number().int().min(1).optional().nullable(),
  teamMembers: z.array(objectId).max(20).optional(),
  isPublic: z.boolean().optional(),
  showContact: z.boolean().optional(),
});

export const skillEvidenceBodySchema = z.object({
  skill: text(80, 2),
  tag: objectId.optional().nullable(),
  title: text(160, 3),
  description: text(2000).optional().default(''),
  source: z.enum(['project', 'certification', 'test', 'challenge', 'resume', 'self-reported']),
  sourceId: objectId.optional().nullable(),
  evidenceLinks: z.array(optionalUrl).max(10).default([]),
  files: z.array(optionalUrl).max(10).default([]),
  proficiency: z.coerce.number().int().min(1).max(5).default(3),
});

export const skillEvidenceQuery = z.object({
  ...pagination,
  q: text(100).optional(),
  source: z.enum(['project', 'certification', 'test', 'challenge', 'resume', 'self-reported']).optional(),
  verified: z.enum(['true', 'false']).optional(),
  skill: text(80).optional(),
  forMe: z.enum(['true', 'false']).optional(),
});
