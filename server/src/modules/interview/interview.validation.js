import { z } from 'zod';
import { objectId, text, pagination } from '../../utils/schemas.js';

export const idParam = z.object({ id: objectId });

export const sessionBodySchema = z.object({
  role: text(120, 2),
  experienceLevel: z.enum(['fresher', 'intern', 'junior', 'mid']).default('fresher'),
  interviewType: z.enum(['technical', 'hr', 'behavioural', 'mixed']).default('mixed'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  totalQuestions: z.coerce.number().int().min(1).max(30).default(5),
});

export const responseBodySchema = z.object({
  session: objectId, // which interview session this answer belongs to
  question: text(1000, 2),
  questionType: z.enum(['technical', 'hr', 'behavioural', 'scenario']).default('technical'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  answer: text(5000).optional().default(''),
});

export const questionGenSchema = z.object({
  role: text(120, 2),
  count: z.coerce.number().int().min(1).max(20).default(5),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
});

export const sessionQuery = z.object({
  ...pagination,
  student: objectId.optional(),
  status: z.enum(['active', 'completed', 'abandoned']).optional(),
});
