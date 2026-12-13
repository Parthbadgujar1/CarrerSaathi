import { z } from 'zod';
import { objectId, text, pagination } from '../../utils/schemas.js';

export const agentParam = z.object({ agent: z.enum(['career', 'resume', 'interview', 'admission', 'learning', 'performance', 'student-management']) });

export const runSchema = z.object({
  agent: z.enum(['career', 'resume', 'interview', 'admission', 'learning', 'performance', 'student-management']),
  input: z.record(z.any()),
  mode: z.enum(['single', 'review']).default('single'),
});

export const parallelSchema = z.object({
  inputs: z.record(z.record(z.any())),
});
