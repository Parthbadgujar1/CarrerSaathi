import mongoose from 'mongoose';
import { PORTFOLIO_VERIFICATION_LEVEL, SUBMISSION_EVIDENCE_TYPES } from '../config/constants.js';

const { Schema } = mongoose;

/** Evidence that supports a student's claimed skill (project, cert, test score, etc.). */
const skillEvidenceSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    skill: { type: String, trim: true, maxlength: 80, required: true },
    tag: { type: Schema.Types.ObjectId, ref: 'Tag' }, // canonical tag when available

    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },

    source: {
      type: String,
      enum: ['project', 'certification', 'test', 'challenge', 'resume', 'self-reported'],
      required: true,
      index: true,
    },
    sourceId: { type: Schema.Types.ObjectId }, // polymorphic reference (Project, Certification, etc.)

    evidenceLinks: [{ type: String, maxlength: 500 }],
    files: [{ type: String, maxlength: 500 }], // signed storage URLs

    proficiency: { type: Number, min: 1, max: 5, default: 3 }, // self-assessed 1-5
    verified: { type: Boolean, default: false, index: true },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: Date,
    verificationNotes: { type: String, maxlength: 1000, default: '' },

    lastUsedAt: Date,
  },
  { timestamps: true },
);

skillEvidenceSchema.index({ user: 1, skill: 1 });
skillEvidenceSchema.index({ user: 1, source: 1, verified: 1 });
skillEvidenceSchema.index({ skill: 1, verified: 1 });

/** A portfolio entry — a presentable project or achievement with a verification level. */
const portfolioProjectSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project' }, // if from a CareerSaathi challenge

    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 3000, default: '' },
    summary: { type: String, trim: true, maxlength: 300, default: '' },

    domain: { type: String, trim: true, maxlength: 120, default: '' },
    skills: [{ type: String, trim: true, maxlength: 80 }],
    technologies: [{ type: String, trim: true, maxlength: 80 }],
    roles: [{ type: String, trim: true, maxlength: 100 }], // student's individual role(s)

    type: {
      type: String,
      enum: ['challenge-project', 'self-project', 'academic-project', 'certification', 'achievement'],
      default: 'self-project',
      index: true,
    },

    verificationLevel: {
      type: String,
      enum: PORTFOLIO_VERIFICATION_LEVEL,
      default: 'self-reported',
      index: true,
    },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: Date,
    verificationEvidence: { type: String, maxlength: 500, default: '' }, // URL to certificate/review

    repositoryUrl: { type: String, trim: true, maxlength: 500, default: '' },
    liveDemoUrl: { type: String, trim: true, maxlength: 500, default: '' },
    documentationUrl: { type: String, trim: true, maxlength: 500, default: '' },
    mediaUrls: [{ type: String, maxlength: 500 }],

    startedAt: Date,
    completedAt: Date,
    durationWeeks: { type: Number, min: 1 },
    teamSize: { type: Number, min: 1 },
    teamMembers: [{ type: Schema.Types.ObjectId, ref: 'User' }],

    isPublic: { type: Boolean, default: true },
    showContact: { type: Boolean, default: false },

    stats: {
      views: { type: Number, default: 0 },
      shares: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

portfolioProjectSchema.index({ user: 1, verificationLevel: 1, createdAt: -1 });
portfolioProjectSchema.index({ user: 1, isPublic: 1, createdAt: -1 });
portfolioProjectSchema.index({ skills: 1, verificationLevel: 1 });
portfolioProjectSchema.index({ domain: 1, verificationLevel: 1 });
portfolioProjectSchema.index({ title: 'text', description: 'text', skills: 'text' });

export const SkillEvidence = mongoose.model('SkillEvidence', skillEvidenceSchema);
export const PortfolioProject = mongoose.model('PortfolioProject', portfolioProjectSchema);
