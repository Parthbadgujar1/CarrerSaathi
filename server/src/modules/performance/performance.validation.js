import { z } from 'zod';
import { objectId, text, pagination } from '../../utils/schemas.js';

export const idParam = z.object({ id: objectId });

export const predictSchema = z.object({
  student: objectId.optional().nullable(),
  attendance: z.coerce.number().min(0).max(100).optional(),
  previousMarks: z.coerce.number().min(0).max(100).optional(),
  internalAvg: z.coerce.number().min(0).max(100).optional(),
  assignmentCompletion: z.coerce.number().min(0).max(100).optional(),
  recentTrend: z.coerce.number().min(-100).max(100).optional(),
  usePythonML: z.boolean().optional().default(false),
});

export const predictionQuery = z.object({
  ...pagination,
  student: objectId.optional(),
  category: z.enum(['on-track', 'moderate-risk', 'needs-attention']).optional(),
});
