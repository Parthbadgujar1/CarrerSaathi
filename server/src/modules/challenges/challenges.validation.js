import { z } from 'zod';
import { objectId, text, optionalUrl, pagination, stringList } from '../../utils/schemas.js';
import {
  CHALLENGE_TYPES,
  CHALLENGE_STATUS,
  CHALLENGE_CLASSIFICATION,
  TEAM_SIZE_OPTIONS,
} from '../../config/constants.js';

export const idParam = z.object({ id: objectId });
export const slugParam = z.object({ slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9-]+$/i) });

export const challengeQuery = z.object({
  ...pagination,
  q: text(100).optional(),
  type: z.enum(CHALLENGE_TYPES).optional(),
  classification: z.enum(CHALLENGE_CLASSIFICATION).optional(),
  status: z.enum(CHALLENGE_STATUS).optional(),
  domain: text(120).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  teamSize: z.enum(TEAM_SIZE_OPTIONS).optional(),
  skill: text(80).optional(),
  organization: objectId.optional(),
  forMe: z.enum(['true', 'false']).optional(),
});

export const challengeBodySchema = z.object({
  organization: objectId.optional(), // defaults to the user's only organisation
  title: text(160, 3),
  slug: z.string().trim().min(3).max(180).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers and hyphens only'),
  problemStatement: text(5000, 10),
  background: text(3000).optional().default(''),
  expectedOutcome: text(3000).optional().default(''),
  type: z.enum(CHALLENGE_TYPES).default('project'),
  classification: z.enum(CHALLENGE_CLASSIFICATION).default('learning-only'),
  stipend: text(120).optional().default(''),
  stipendAmount: z.coerce.number().int().min(0).optional().nullable(),
  domain: text(120).optional().default(''),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
  teamSize: z.enum(TEAM_SIZE_OPTIONS).default('individual'),
  minTeamSize: z.coerce.number().int().min(1).max(50).default(1),
  maxTeamSize: z.coerce.number().int().min(1).max(50).default(1),
  requiredSkills: stringList(30, 80).default([]),
  preferredSkills: stringList(30, 80).default([]),
  eligibility: text(1000).optional().default(''),
  suitableDegrees: stringList(30, 80).default([]),
  suitableTracks: stringList(30, 80).default([]),
  graduationYears: z.array(z.coerce.number().int().min(1990).max(2100)).max(20).default([]),
  location: text(160).optional().default(''),
  mode: z.enum(['remote', 'onsite', 'hybrid']).default('remote'),
  durationWeeks: z.coerce.number().int().min(1).max(52).default(8),
  startAt: z.coerce.date().optional().nullable(),
  applyBy: z.coerce.date(),
  closesAt: z.coerce.date().optional().nullable(),
  deliverables: stringList(50, 300).default([]),
  evaluationCriteria: stringList(50, 300).default([]),
  mentorshipProvided: z.boolean().optional().default(false),
  certificateProvided: z.boolean().optional().default(false),
  status: z.enum(CHALLENGE_STATUS).default('draft'),
  isFeatured: z.boolean().optional().default(false),
});

export const applicationBodySchema = z.object({
  coverLetter: text(2000).optional().default(''),
  relevantSkills: stringList(30, 80).default([]),
  portfolioLinks: z.array(optionalUrl).max(10).default([]),
  motivation: text(3000).optional().default(''),
});

export const reviewApplicationSchema = z.object({
  status: z.enum(['accepted', 'rejected']),
  reviewNotes: text(1000).optional().default(''),
});
