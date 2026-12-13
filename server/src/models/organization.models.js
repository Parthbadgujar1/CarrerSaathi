import mongoose from 'mongoose';
import { ORG_TYPES, ORG_VERIFICATION_STATUS, ROLES } from '../config/constants.js';

const { Schema } = mongoose;

/** A company, startup, college, institution, NGO or government body on the platform. */
const organizationSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    type: { type: String, enum: ORG_TYPES, required: true },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    website: { type: String, trim: true, maxlength: 400, default: '' },
    logo: { type: String, trim: true, maxlength: 500, default: '' },
    headquarters: { type: String, trim: true, maxlength: 160, default: '' },
    industry: { type: String, trim: true, maxlength: 100, default: '' },
    size: { type: String, trim: true, maxlength: 40, default: '' },
    foundedYear: { type: Number, min: 1800, max: 2100 },
    contactEmail: { type: String, trim: true, lowercase: true, maxlength: 160, default: '' },
    contactPhone: { type: String, trim: true, maxlength: 30, default: '' },

    /** The user who registered the organization (primary admin contact). */
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User' },

    status: { type: String, enum: ['active', 'suspended', 'archived'], default: 'active', index: true },

    /** Verification lifecycle */
    verificationStatus: {
      type: String,
      enum: ORG_VERIFICATION_STATUS,
      default: 'unverified',
      index: true,
    },
    verificationDocuments: [{ type: String, maxlength: 500, default: '' }], // signed URLs
    verificationNotes: { type: String, maxlength: 1000, default: '' },
    verifiedAt: Date,
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },

    /** Public-facing settings */
    isPublicProfile: { type: Boolean, default: true },
    allowStudentApplications: { type: Boolean, default: true },

    stats: {
      challengesPublished: { type: Number, default: 0 },
      projectsCompleted: { type: Number, default: 0 },
      studentsEngaged: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

organizationSchema.index({ type: 1, status: 1, verificationStatus: 1 });
organizationSchema.index({ createdBy: 1 });
organizationSchema.index({ name: 'text', description: 'text', industry: 'text' });

/** A user's membership in an organization, with scoped permissions. */
const organizationMemberSchema = new Schema(
  {
    organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: {
      type: String,
      enum: ['owner', 'admin', 'recruiter', 'member'],
      default: 'member',
    },
    department: { type: String, trim: true, maxlength: 100, default: '' },
    canPublishChallenges: { type: Boolean, default: false },
    canReviewApplications: { type: Boolean, default: false },
    canReviewSubmissions: { type: Boolean, default: false },
    joinedAt: { type: Date, default: Date.now },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['active', 'inactive', 'removed'], default: 'active' },
  },
  { timestamps: true },
);

organizationMemberSchema.index({ organization: 1, user: 1 }, { unique: true });
organizationMemberSchema.index({ user: 1, status: 1 });
organizationMemberSchema.index({ organization: 1, status: 1, role: 1 });

/** Verification records submitted by organizations. */
const organizationVerificationSchema = new Schema(
  {
    organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    documentType: { type: String, enum: ['incorporation', 'gstin', 'pan', 'trade-license', 'college-affiliation', 'ngo-registration', 'other'], required: true },
    documentUrl: { type: String, required: true, maxlength: 500 },
    status: { type: String, enum: ORG_VERIFICATION_STATUS, default: 'pending', index: true },
    adminNotes: { type: String, maxlength: 1000, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  { timestamps: true },
);

organizationVerificationSchema.index({ organization: 1, status: 1 });
organizationVerificationSchema.index({ submittedBy: 1, createdAt: -1 });

export const Organization = mongoose.model('Organization', organizationSchema);
export const OrganizationMember = mongoose.model('OrganizationMember', organizationMemberSchema);
export const OrganizationVerification = mongoose.model('OrganizationVerification', organizationVerificationSchema);
