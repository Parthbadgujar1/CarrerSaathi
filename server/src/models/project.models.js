import mongoose from 'mongoose';
import {
  CHALLENGE_TYPES,
  CHALLENGE_STATUS,
  CHALLENGE_CLASSIFICATION,
  TEAM_SIZE_OPTIONS,
  PROJECT_STATUS,
  SUBMISSION_STATUS,
  REVIEW_STATUS,
  SUBMISSION_EVIDENCE_TYPES,
  PORTFOLIO_VERIFICATION_LEVEL,
} from '../config/constants.js';

const { Schema } = mongoose;

/** An industry problem statement published by a verified organization. */
const industryChallengeSchema = new Schema(
  {
    organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    postedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    title: { type: String, required: true, trim: true, maxlength: 160, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
    problemStatement: { type: String, required: true, maxlength: 5000 },
    background: { type: String, maxlength: 3000, default: '' },
    expectedOutcome: { type: String, maxlength: 3000, default: '' },

    type: { type: String, enum: CHALLENGE_TYPES, default: 'project', index: true },
    classification: { type: String, enum: CHALLENGE_CLASSIFICATION, default: 'learning-only', index: true },
    stipend: { type: String, trim: true, maxlength: 120, default: '' },
    stipendAmount: { type: Number, min: 0 },

    domain: { type: String, trim: true, maxlength: 120, default: '' },
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'intermediate', index: true },
    teamSize: { type: String, enum: TEAM_SIZE_OPTIONS, default: 'individual', index: true },
    minTeamSize: { type: Number, min: 1, max: 50, default: 1 },
    maxTeamSize: { type: Number, min: 1, max: 50, default: 1 },

    requiredSkills: [{ type: String, trim: true, maxlength: 80 }],
    preferredSkills: [{ type: String, trim: true, maxlength: 80 }],
    eligibility: { type: String, trim: true, maxlength: 1000, default: '' },
    suitableDegrees: [{ type: String, trim: true, maxlength: 80 }],
    suitableTracks: [{ type: String, trim: true, maxlength: 80 }],
    graduationYears: [{ type: Number }],

    location: { type: String, trim: true, maxlength: 160, default: '' },
    mode: { type: String, enum: ['remote', 'onsite', 'hybrid'], default: 'remote' },

    durationWeeks: { type: Number, min: 1, max: 52, default: 8 },
    startAt: Date,
    applyBy: { type: Date, required: true, index: true },
    closesAt: Date,

    deliverables: [{ type: String, trim: true, maxlength: 300 }],
    evaluationCriteria: [{ type: String, trim: true, maxlength: 300 }],
    mentorshipProvided: { type: Boolean, default: false },
    certificateProvided: { type: Boolean, default: false },

    status: { type: String, enum: CHALLENGE_STATUS, default: 'draft', index: true },
    isFeatured: { type: Boolean, default: false },

    stats: {
      applications: { type: Number, default: 0 },
      approved: { type: Number, default: 0 },
      projects: { type: Number, default: 0 },
      completed: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

industryChallengeSchema.index({ organization: 1, status: 1, createdAt: -1 });
industryChallengeSchema.index({ status: 1, difficulty: 1, type: 1, applyBy: 1 });
industryChallengeSchema.index({ requiredSkills: 1, domain: 1 });
industryChallengeSchema.index({ title: 'text', problemStatement: 'text', domain: 'text' });

/** A student's application to a challenge (individual or as team representative). */
const challengeApplicationSchema = new Schema(
  {
    challenge: { type: Schema.Types.ObjectId, ref: 'IndustryChallenge', required: true, index: true },
    applicant: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    team: { type: Schema.Types.ObjectId, ref: 'ProjectTeam' },

    coverLetter: { type: String, maxlength: 2000, default: '' },
    relevantSkills: [{ type: String, trim: true, maxlength: 80 }],
    portfolioLinks: [{ type: String, maxlength: 400 }],
    motivation: { type: String, maxlength: 3000, default: '' },

    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'withdrawn'],
      default: 'pending',
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    reviewNotes: { type: String, maxlength: 1000, default: '' },

    project: { type: Schema.Types.ObjectId, ref: 'Project' }, // created once accepted
  },
  { timestamps: true },
);

challengeApplicationSchema.index({ challenge: 1, applicant: 1 }, { unique: true });
challengeApplicationSchema.index({ challenge: 1, status: 1 });
challengeApplicationSchema.index({ applicant: 1, status: 1 });

/** A student team formed for a challenge/project. */
const projectTeamSchema = new Schema(
  {
    challenge: { type: Schema.Types.ObjectId, ref: 'IndustryChallenge', required: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project' },
    name: { type: String, trim: true, maxlength: 120, default: '' },
    leader: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    mentor: { type: Schema.Types.ObjectId, ref: 'User' },
    companyReviewer: { type: Schema.Types.ObjectId, ref: 'User' },

    status: { type: String, enum: ['forming', 'approved', 'active', 'completed', 'disbanded'], default: 'forming', index: true },
    formedAt: Date,
    approvedAt: Date,
  },
  { timestamps: true },
);

projectTeamSchema.index({ challenge: 1, status: 1 });
projectTeamSchema.index({ leader: 1 });
projectTeamSchema.index({ members: 1 });

/** The actual project created from an accepted challenge application. */
const projectSchema = new Schema(
  {
    challenge: { type: Schema.Types.ObjectId, ref: 'IndustryChallenge', required: true, index: true },
    team: { type: Schema.Types.ObjectId, ref: 'ProjectTeam', required: true },
    organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },

    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 3000, default: '' },
    goal: { type: String, trim: true, maxlength: 2000, default: '' },

    status: { type: String, enum: PROJECT_STATUS, default: 'proposed', index: true },

    startedAt: Date,
    dueAt: { type: Date, index: true },
    completedAt: Date,

    domain: { type: String, trim: true, maxlength: 120, default: '' },
    skillsUsed: [{ type: String, trim: true, maxlength: 80 }],
    technologies: [{ type: String, trim: true, maxlength: 80 }],
    deliverables: [{ type: String, trim: true, maxlength: 300 }],

    repositoryUrl: { type: String, trim: true, maxlength: 500, default: '' },
    liveDemoUrl: { type: String, trim: true, maxlength: 500, default: '' },
    documentationUrl: { type: String, trim: true, maxlength: 500, default: '' },

    /** Verification & portfolio */
    verified: { type: Boolean, default: false, index: true },
    verificationLevel: {
      type: String,
      enum: PORTFOLIO_VERIFICATION_LEVEL,
      default: 'self-reported',
      index: true,
    },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: Date,
    verificationNotes: { type: String, maxlength: 1000, default: '' },
    certificateUrl: { type: String, trim: true, maxlength: 500, default: '' },

    /** Feedback */
    mentorFeedback: { type: String, maxlength: 3000, default: '' },
    companyFeedback: { type: String, maxlength: 3000, default: '' },
    overallScore: { type: Number, min: 0, max: 100 },
    grade: { type: String, trim: true, maxlength: 10, default: '' },

    stats: {
      submissions: { type: Number, default: 0 },
      milestones: { type: Number, default: 0 },
      milestonesCompleted: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

projectSchema.index({ challenge: 1, status: 1 });
projectSchema.index({ team: 1 }, { unique: true });
projectSchema.index({ organization: 1, status: 1, createdAt: -1 });
projectSchema.index({ verified: 1, verificationLevel: 1, createdAt: -1 });
projectSchema.index({ skillsUsed: 1, domain: 1 });
projectSchema.index({ title: 'text', description: 'text', domain: 'text' });

/** Milestones within a project (tasks with deadlines). */
const projectMilestoneSchema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    dueAt: { type: Date, index: true },
    order: { type: Number, default: 0 },

    status: { type: String, enum: ['pending', 'in-progress', 'completed', 'blocked'], default: 'pending', index: true },
    completedAt: Date,

    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    deliverableDescription: { type: String, trim: true, maxlength: 1000, default: '' },
    acceptanceCriteria: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true },
);

projectMilestoneSchema.index({ project: 1, order: 1 });
projectMilestoneSchema.index({ project: 1, status: 1 });

/** A submission for a milestone or the final project. */
const projectSubmissionSchema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    milestone: { type: Schema.Types.ObjectId, ref: 'ProjectMilestone' },
    submittedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    team: { type: Schema.Types.ObjectId, ref: 'ProjectTeam' },

    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 3000, default: '' },

    status: { type: String, enum: SUBMISSION_STATUS, default: 'draft', index: true },
    submittedAt: Date,
    reviewedAt: Date,

    /** Evidence links */
    evidence: [
      {
        type: { type: String, enum: SUBMISSION_EVIDENCE_TYPES, default: 'other' },
        url: { type: String, trim: true, maxlength: 500 },
        label: { type: String, trim: true, maxlength: 120 },
        _id: false,
      },
    ],
    files: [{ type: String, maxlength: 500 }], // signed storage URLs

    review: {
      score: { type: Number, min: 0, max: 100 },
      feedback: { type: String, maxlength: 3000, default: '' },
      reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      reviewedAt: Date,
      rubric: Schema.Types.Mixed,
    },
  },
  { timestamps: true },
);

projectSubmissionSchema.index({ project: 1, status: 1 });
projectSubmissionSchema.index({ submittedBy: 1, createdAt: -1 });
projectSubmissionSchema.index({ milestone: 1, status: 1 });

/** A structured review with rubric scores (mentor or company). */
const mentorReviewSchema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    submission: { type: Schema.Types.ObjectId, ref: 'ProjectSubmission' },
    reviewer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reviewerRole: { type: String, enum: ['mentor', 'company', 'admin'], required: true },

    rubric: [
      {
        criterion: { type: String, trim: true, maxlength: 160 },
        maxScore: { type: Number, min: 0, max: 100, default: 10 },
        score: { type: Number, min: 0, max: 100, default: 0 },
        feedback: { type: String, maxlength: 1000, default: '' },
        _id: false,
      },
    ],
    totalScore: { type: Number, min: 0, max: 100 },
    maxTotalScore: { type: Number, min: 0, max: 1000 },
    percentage: { type: Number, min: 0, max: 100 },
    grade: { type: String, trim: true, maxlength: 10, default: '' },

    summary: { type: String, trim: true, maxlength: 3000, default: '' },
    strengths: [{ type: String, trim: true, maxlength: 200 }],
    improvements: [{ type: String, trim: true, maxlength: 200 }],
    recommendation: { type: String, enum: ['hire', 'intern', 'continue-learning', 'reject'], default: 'continue-learning' },

    status: { type: String, enum: REVIEW_STATUS, default: 'pending', index: true },
    submittedAt: Date,
  },
  { timestamps: true },
);

mentorReviewSchema.index({ project: 1, reviewer: 1 });
mentorReviewSchema.index({ submission: 1, status: 1 });

export const IndustryChallenge = mongoose.model('IndustryChallenge', industryChallengeSchema);
export const ChallengeApplication = mongoose.model('ChallengeApplication', challengeApplicationSchema);
export const ProjectTeam = mongoose.model('ProjectTeam', projectTeamSchema);
export const Project = mongoose.model('Project', projectSchema);
export const ProjectMilestone = mongoose.model('ProjectMilestone', projectMilestoneSchema);
export const ProjectSubmission = mongoose.model('ProjectSubmission', projectSubmissionSchema);
export const MentorReview = mongoose.model('MentorReview', mentorReviewSchema);
