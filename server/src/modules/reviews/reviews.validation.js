import { z } from 'zod';
import { objectId, text, pagination } from '../../utils/schemas.js';
import { REVIEW_STATUS } from '../../config/constants.js';

export const idParam = z.object({ id: objectId });

export const reviewQuery = z.object({
  ...pagination,
  q: text(100).optional(),
  status: z.enum(REVIEW_STATUS).optional(),
  project: objectId.optional(),
  submission: objectId.optional(),
  reviewerRole: z.enum(['mentor', 'company', 'admin']).optional(),
  forMe: z.enum(['true', 'false']).optional(),
});

export const reviewBodySchema = z.object({
  project: objectId,
  submission: objectId.optional().nullable(),
  rubric: z
    .array(
      z.object({
        criterion: text(160),
        maxScore: z.coerce.number().int().min(0).max(100).default(10),
        score: z.coerce.number().int().min(0).max(100).default(0),
        feedback: text(1000).optional().default(''),
      }),
    )
    .max(30)
    .default([]),
  summary: text(3000).optional().default(''),
  strengths: z.array(text(200)).max(10).default([]),
  improvements: z.array(text(200)).max(10).default([]),
  recommendation: z.enum(['hire', 'intern', 'continue-learning', 'reject']).default('continue-learning'),
  status: z.enum(REVIEW_STATUS).default('pending'),
});

export const reviewUpdateSchema = z.object({
  rubric: z
    .array(
      z.object({
        criterion: text(160),
        maxScore: z.coerce.number().int().min(0).max(100).default(10),
        score: z.coerce.number().int().min(0).max(100).default(0),
        feedback: text(1000).optional().default(''),
      }),
    )
    .max(30)
    .optional(),
  summary: text(3000).optional(),
  strengths: z.array(text(200)).max(10).optional(),
  improvements: z.array(text(200)).max(10).optional(),
  recommendation: z.enum(['hire', 'intern', 'continue-learning', 'reject']).optional(),
  status: z.enum(REVIEW_STATUS).optional(),
});
