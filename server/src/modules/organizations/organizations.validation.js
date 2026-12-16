import { z } from 'zod';
import { objectId, text, optionalUrl, pagination, boolish } from '../../utils/schemas.js';
import { ORG_TYPES, ORG_VERIFICATION_STATUS } from '../../config/constants.js';

export const idParam = z.object({ id: objectId });

export const orgQuery = z.object({
  ...pagination,
  q: text(100).optional(),
  type: z.enum(ORG_TYPES).optional(),
  status: z.enum(['active', 'suspended', 'archived']).optional(),
  verificationStatus: z.enum(ORG_VERIFICATION_STATUS).optional(),
  mine: boolish.optional(),
});

export const verificationQuery = z.object({
  ...pagination,
  status: z.enum(['pending', 'verified', 'rejected']).optional(),
});

export const orgBodySchema = z.object({
  name: text(160, 3),
  slug: z.string().trim().min(3, 'Slug is required').max(120).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers and hyphens only'),
  type: z.enum(ORG_TYPES),
  description: text(2000).optional().default(''),
  website: optionalUrl.default(''),
  logo: optionalUrl.default(''),
  headquarters: text(160).optional().default(''),
  industry: text(100).optional().default(''),
  size: text(40).optional().default(''),
  foundedYear: z.coerce.number().int().min(1800).max(2100).optional().nullable(),
  contactEmail: z.string().trim().toLowerCase().max(160).email('Enter a valid email').optional().default(''),
  contactPhone: z.string().trim().max(30).optional().default(''),
  isPublicProfile: boolish.optional().default(true),
  allowStudentApplications: boolish.optional().default(true),
});

export const memberBodySchema = z.object({
  user: objectId,
  role: z.enum(['owner', 'admin', 'recruiter', 'member']).default('member'),
  department: text(100).optional().default(''),
  canPublishChallenges: boolish.optional().default(false),
  canReviewApplications: boolish.optional().default(false),
  canReviewSubmissions: boolish.optional().default(false),
});

export const verificationBodySchema = z.object({
  documentType: z.enum(['incorporation', 'gstin', 'pan', 'trade-license', 'college-affiliation', 'ngo-registration', 'other']),
  documentUrl: optionalUrl,
});

export const verificationReviewSchema = z.object({
  status: z.enum(['verified', 'rejected']),
  adminNotes: text(1000).optional().default(''),
});
