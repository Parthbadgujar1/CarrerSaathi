export const ROLES = Object.freeze({ STUDENT: 'student', MENTOR: 'mentor', ADMIN: 'admin', ORGANIZATION: 'organization' });
export const ROLE_LIST = Object.values(ROLES);

export const USER_STATUS = Object.freeze({
  ACTIVE: 'active',
  PENDING: 'pending', // mentor applications awaiting approval / invited mentors
  SUSPENDED: 'suspended',
  DELETION_PENDING: 'deletion_pending',
});

export const OPPORTUNITY_TYPES = ['job', 'internship', 'hackathon', 'competition', 'scholarship', 'workshop', 'event'];
export const OPPORTUNITY_SOURCES = [
  'skillnexgen',
  'internsaathi',
  'naukrisaathi',
  'kaushalsaathi',
  'unstop',
  'indeed',
  'linkedin',
  'college',
  'other',
];
export const APPLICATION_STATUSES = ['saved', 'applied', 'interview', 'offer', 'rejected'];
export const MEETING_TYPES = ['seminar', 'workshop', 'guidance', 'mentoring', 'webinar', 'mock-interview'];

export const DEGREE_LEVELS = ['Diploma', 'UG', 'PG', 'PhD', 'Other'];

export const ROADMAP_CATEGORIES = [
  'Technology',
  'Data & AI',
  'Design',
  'Management',
  'Commerce & Finance',
  'Core Engineering',
  'Creative & Media',
  'Public Sector',
];

/** Version strings of the legal documents users consent to. Bump when the text changes. */
export const LEGAL_VERSIONS = Object.freeze({ terms: '2026-10-01', privacy: '2026-10-01' });

export const DELETION_GRACE_DAYS = 7;
export const MAX_COMMUNITIES_PER_STUDENT = 3;

/* ---------- Organizations & industry collaboration ---------- */

export const ORG_TYPES = ['company', 'startup', 'college', 'institution', 'ngo', 'government'];

export const ORG_VERIFICATION_STATUS = ['unverified', 'pending', 'verified', 'rejected', 'suspended'];

export const CHALLENGE_TYPES = ['project', 'hackathon', 'case-study', 'research', 'internship-challenge'];

export const CHALLENGE_STATUS = ['draft', 'open', 'reviewing', 'closed', 'archived', 'paused'];

export const CHALLENGE_CLASSIFICATION = ['paid', 'unpaid', 'learning-only'];

export const TEAM_SIZE_OPTIONS = ['individual', '2-3', '4-6', '7+'];

export const PROJECT_STATUS = ['proposed', 'active', 'on-hold', 'completed', 'cancelled', 'disputed'];

export const SUBMISSION_STATUS = ['draft', 'submitted', 'under-review', 'accepted', 'revisions-requested', 'rejected'];

export const REVIEW_STATUS = ['pending', 'completed', 'disputed'];

export const PORTFOLIO_VERIFICATION_LEVEL = ['self-reported', 'mentor-reviewed', 'company-verified', 'challenge-completed'];

export const INDUSTRY_PULSE_CATEGORIES = ['technology', 'business', 'design', 'engineering', 'finance', 'healthcare', 'public-sector', 'creative-media', 'sustainability', 'education'];

export const SUBMISSION_EVIDENCE_TYPES = ['github', 'demo', 'document', 'screenshot', 'video', 'other'];

/* ---------- Skill & role taxonomy ---------- */

export const TAG_CATEGORIES = ['skill', 'role', 'domain', 'industry', 'project-type', 'opportunity-type', 'education', 'eligibility', 'location', 'work-mode'];

export const TAG_STATUS = ['active', 'deprecated', 'merged'];
