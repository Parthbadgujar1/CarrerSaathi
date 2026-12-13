import { z } from 'zod';
import { objectId, text, optionalUrl, pagination } from '../../utils/schemas.js';

export const idParam = z.object({ id: objectId });

export const analyzeSchema = z.object({
  resumeText: text(20000).optional().default(''),
  jobDescription: text(5000).optional().default(''),
  studentSkills: z.array(text(80)).max(50).default([]),
  preferLLM: z.boolean().optional().default(false),
});

export const analysisQuery = z.object({
  ...pagination,
  student: objectId.optional(),
});
