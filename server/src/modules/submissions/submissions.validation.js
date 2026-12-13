import { z } from 'zod';
import { objectId, text, optionalUrl, pagination } from '../../utils/schemas.js';
import { SUBMISSION_STATUS, SUBMISSION_EVIDENCE_TYPES } from '../../config/constants.js';

export const idParam = z.object({ id: objectId });

export const submissionQuery = z.object({
  ...pagination,
  q: text(100).optional(),
  status: z.enum(SUBMISSION_STATUS).optional(),
  project: objectId.optional(),
  milestone: objectId.optional(),
  forMe: z.enum(['true', 'false']).optional(),
});

export const submissionBodySchema = z.object({
  project: objectId,
  milestone: objectId.optional().nullable(),
  title: text(160, 3),
  description: text(3000).optional().default(''),
  status: z.enum(SUBMISSION_STATUS).default('draft'),
  evidence: z
    .array(
      z.object({
        type: z.enum(SUBMISSION_EVIDENCE_TYPES).default('other'),
        url: optionalUrl.default(''),
        label: text(120).optional().default(''),
      }),
    )
    .max(10)
    .default([]),
  files: z.array(optionalUrl).max(10).default([]),
});

export const submissionUpdateSchema = z.object({
  title: text(160).optional(),
  description: text(3000).optional(),
  status: z.enum(SUBMISSION_STATUS).optional(),
  evidence: z
    .array(
      z.object({
        type: z.enum(SUBMISSION_EVIDENCE_TYPES),
        url: optionalUrl,
        label: text(120),
      }),
    )
    .max(10)
    .optional(),
  files: z.array(optionalUrl).max(10).optional(),
});

export const reviewSubmissionSchema = z.object({
  status: z.enum(['accepted', 'revisions-requested', 'rejected']),
  score: z.coerce.number().int().min(0).max(100).optional(),
  feedback: text(3000).optional().default(''),
  rubric: z.record(z.string(), z.number().min(0).max(100)).optional().default({}),
});
