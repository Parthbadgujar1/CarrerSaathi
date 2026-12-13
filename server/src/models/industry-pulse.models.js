import mongoose from 'mongoose';
import { INDUSTRY_PULSE_CATEGORIES, TAG_CATEGORIES, TAG_STATUS } from '../config/constants.js';

const { Schema } = mongoose;

/** Canonical tag for skills, roles, domains, industries, etc. Powers search & matching. */
const tagSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100, unique: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    category: { type: String, enum: TAG_CATEGORIES, required: true, index: true },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    aliases: [{ type: String, trim: true, maxlength: 80 }],
    relatedSkills: [{ type: Schema.Types.ObjectId, ref: 'Tag' }],
    relatedRoles: [{ type: String, trim: true, maxlength: 100 }],
    relatedDomains: [{ type: String, trim: true, maxlength: 100 }],
    status: { type: String, enum: TAG_STATUS, default: 'active', index: true },
    mergedInto: { type: Schema.Types.ObjectId, ref: 'Tag' }, // when deprecated/merged
    usageCount: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

tagSchema.index({ category: 1, status: 1 });
tagSchema.index({ name: 'text', description: 'text', aliases: 'text' });

/** A curated industry update / career insight. */
const industryUpdateSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 220 },
    summary: { type: String, required: true, maxlength: 600 },
    content: { type: String, maxlength: 10000, default: '' },

    category: { type: String, enum: INDUSTRY_PULSE_CATEGORIES, required: true, index: true },
    domain: { type: String, trim: true, maxlength: 120, default: '' },
    sourceName: { type: String, trim: true, maxlength: 160, default: '' },
    sourceUrl: { type: String, trim: true, maxlength: 500, default: '' },
    publishedAt: { type: Date, index: true },

    /** Student-facing guidance */
    whyItMatters: { type: String, maxlength: 2000, default: '' },
    skillsBecomingRelevant: [{ type: String, trim: true, maxlength: 80 }],
    rolesConnected: [{ type: String, trim: true, maxlength: 100 }],
    suggestedLearning: { type: String, maxlength: 2000, default: '' },
    suggestedProject: { type: String, maxlength: 2000, default: '' },

    tags: [{ type: Schema.Types.ObjectId, ref: 'Tag' }],
    relatedRoadmaps: [{ type: Schema.Types.ObjectId, ref: 'Roadmap' }],
    relatedChallenges: [{ type: Schema.Types.ObjectId, ref: 'IndustryChallenge' }],

    status: { type: String, enum: ['draft', 'pending', 'published', 'archived'], default: 'draft', index: true },
    isFeatured: { type: Boolean, default: false },

    submittedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    moderationNotes: { type: String, maxlength: 1000, default: '' },

    stats: {
      views: { type: Number, default: 0 },
      shares: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

industryUpdateSchema.index({ category: 1, status: 1, publishedAt: -1 });
industryUpdateSchema.index({ status: 1, isFeatured: 1, publishedAt: -1 });
industryUpdateSchema.index({ title: 'text', summary: 'text', content: 'text' });
industryUpdateSchema.index({ tags: 1 });

export const Tag = mongoose.model('Tag', tagSchema);
export const IndustryUpdate = mongoose.model('IndustryUpdate', industryUpdateSchema);
