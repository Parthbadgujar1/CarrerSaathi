import { z } from 'zod';
import { objectId, text, pagination } from '../../utils/schemas.js';

export const idParam = z.object({ id: objectId });

// Blank form fields arrive as "" — treat them as "not provided" (never as 0).
const optionalNumber = (min, max) =>
  z.preprocess((v) => (v === '' || v === null || v === undefined ? undefined : v), z.coerce.number().min(min).max(max).optional());

export const predictSchema = z.object({
  student: objectId.optional().nullable(),
  attendance: optionalNumber(0, 100),
  previousMarks: optionalNumber(0, 100),
  internalAvg: optionalNumber(0, 100),
  assignmentCompletion: optionalNumber(0, 100),
  recentTrend: optionalNumber(-100, 100),
  studyHours: optionalNumber(0, 80),
  backlogs: optionalNumber(0, 30),
  usePythonML: z.boolean().optional(), // default: use the trained model whenever the ML service is configured
});

export const predictionQuery = z.object({
  ...pagination,
  student: objectId.optional(),
  category: z.enum(['on-track', 'moderate-risk', 'needs-attention']).optional(),
});
