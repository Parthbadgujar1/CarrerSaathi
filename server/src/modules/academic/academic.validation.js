import { z } from 'zod';
import { objectId, text, optionalUrl, pagination } from '../../utils/schemas.js';

export const idParam = z.object({ id: objectId });

export const deptBodySchema = z.object({
  name: text(120, 2),
  code: text(20).optional().default(''),
  headOfDepartment: objectId.optional().nullable(),
});

export const termBodySchema = z.object({
  name: text(80, 2),
  startDate: z.coerce.date().optional().nullable(),
  endDate: z.coerce.date().optional().nullable(),
  isCurrent: z.boolean().optional().default(false),
});

export const subjectBodySchema = z.object({
  code: text(20).optional().default(''),
  name: text(120, 2),
  credits: z.coerce.number().int().min(0).max(20).default(4),
  faculty: objectId.optional().nullable(),
});

export const academicProfileSchema = z.object({
  institution: objectId.optional().nullable(),
  department: objectId.optional().nullable(),
  studentId: text(60).optional().default(''),
  course: text(120).optional().default(''),
  semester: z.coerce.number().int().min(1).max(12).optional().nullable(),
  admissionYear: z.coerce.number().int().min(1990).max(2100).optional().nullable(),
  guardianName: text(120).optional().default(''),
  guardianPhone: text(20).optional().default(''),
  emergencyContact: text(20).optional().default(''),
});

export const recordBodySchema = z.object({
  subject: objectId,
  term: objectId,
  internalMarks: z.coerce.number().int().min(0).max(100).optional().nullable(),
  externalMarks: z.coerce.number().int().min(0).max(100).optional().nullable(),
  totalMarks: z.coerce.number().int().min(0).max(100).optional().nullable(),
  grade: text(10).optional().default(''),
});

export const attendanceBodySchema = z.object({
  subject: objectId.optional().nullable(),
  term: objectId.optional().nullable(),
  totalClasses: z.coerce.number().int().min(0).default(0),
  attendedClasses: z.coerce.number().int().min(0).default(0),
});

export const querySchema = z.object({
  query: text(500, 3),
});

export const paginationQuery = z.object({
  ...pagination,
  department: objectId.optional(),
  term: objectId.optional(),
  atRisk: z.enum(['true', 'false']).optional(),
});
