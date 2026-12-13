/**
 * SVC Tech AI Buildathon — Education & Career Intelligence Platform models.
 * These extend CareerSaathi with the seven problem-statement modules.
 */
import mongoose from 'mongoose';

const { Schema } = mongoose;

/* ========================================================================
   Module 1: AI Admission Assistant
   ======================================================================== */

/** A college, university or institution offering programmes. */
const institutionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    type: { type: String, enum: ['university', 'college', 'polytechnic', 'school', 'online'], default: 'college' },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    website: { type: String, trim: true, maxlength: 400, default: '' },
    location: { type: String, trim: true, maxlength: 160, default: '' },
    isVerified: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
institutionSchema.index({ name: 'text', location: 'text' });

/** A course/programme offered by an institution. */
const programmeSchema = new Schema(
  {
    institution: { type: Schema.Types.ObjectId, ref: 'Institution', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, lowercase: true, trim: true, maxlength: 120 },
    level: { type: String, enum: ['diploma', 'ug', 'pg', 'phd', 'certification'], default: 'ug' },
    duration: { type: String, trim: true, maxlength: 80, default: '' },
    eligibility: { type: String, trim: true, maxlength: 1000, default: '' },
    documentsRequired: [{ type: String, trim: true, maxlength: 120 }],
    deadline: Date,
    fee: { type: String, trim: true, maxlength: 120, default: '' },
    seats: { type: Number, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
programmeSchema.index({ institution: 1, isActive: 1 });
programmeSchema.index({ name: 'text', eligibility: 'text' });

/** Approved admission knowledge chunks for RAG (grounded answers). */
const admissionKnowledgeSchema = new Schema(
  {
    institution: { type: Schema.Types.ObjectId, ref: 'Institution', required: true, index: true },
    programme: { type: Schema.Types.ObjectId, ref: 'Programme' },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true, maxlength: 5000 },
    source: { type: String, trim: true, maxlength: 300, default: '' }, // document name / URL
    validUntil: Date,
    tags: [{ type: String, trim: true, maxlength: 80 }],
    isApproved: { type: Boolean, default: false, index: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
  },
  { timestamps: true },
);
admissionKnowledgeSchema.index({ institution: 1, isApproved: 1, programme: 1 });
admissionKnowledgeSchema.index({ title: 'text', content: 'text', tags: 'text' });

/** A student's admission application to a programme. */
const admissionApplicationSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    institution: { type: Schema.Types.ObjectId, ref: 'Institution', required: true },
    programme: { type: Schema.Types.ObjectId, ref: 'Programme', required: true },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'under-review', 'accepted', 'rejected', 'withdrawn'],
      default: 'draft',
      index: true,
    },
    documents: [{ type: String, maxlength: 500 }], // signed URLs
    appliedAt: Date,
    decidedAt: Date,
    decisionNotes: { type: String, maxlength: 1000, default: '' },
  },
  { timestamps: true },
);
admissionApplicationSchema.index({ student: 1, status: 1 });
admissionApplicationSchema.index({ programme: 1, status: 1 });

/* ========================================================================
   Module 2: Smart Student Management
   ======================================================================== */

/** Academic department within an institution. */
const departmentSchema = new Schema(
  {
    institution: { type: Schema.Types.ObjectId, ref: 'Institution', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    code: { type: String, trim: true, maxlength: 20 },
    headOfDepartment: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
departmentSchema.index({ institution: 1, name: 1 }, { unique: true });

/** Academic term / semester. */
const academicTermSchema = new Schema(
  {
    institution: { type: Schema.Types.ObjectId, ref: 'Institution', required: true, index: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department' },
    name: { type: String, required: true, trim: true, maxlength: 80 }, // e.g. "2025-26 Semester 1"
    startDate: Date,
    endDate: Date,
    isCurrent: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

/** A subject/course. */
const subjectSchema = new Schema(
  {
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    term: { type: Schema.Types.ObjectId, ref: 'AcademicTerm', index: true },
    code: { type: String, trim: true, maxlength: 20 },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    credits: { type: Number, min: 0, max: 20, default: 4 },
    faculty: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

/** A student's academic profile (extends career profile with academic data). */
const academicProfileSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    institution: { type: Schema.Types.ObjectId, ref: 'Institution' },
    department: { type: Schema.Types.ObjectId, ref: 'Department' },
    studentId: { type: String, trim: true, maxlength: 60 },
    course: { type: String, trim: true, maxlength: 120 },
    semester: { type: Number, min: 1, max: 12 },
    admissionYear: { type: Number, min: 1990, max: 2100 },
    guardianName: { type: String, trim: true, maxlength: 120, default: '' },
    guardianPhone: { type: String, trim: true, maxlength: 20, default: '' },
    emergencyContact: { type: String, trim: true, maxlength: 20, default: '' },
  },
  { timestamps: true },
);

/** Marks/grades for a subject in a term. */
const academicRecordSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    term: { type: Schema.Types.ObjectId, ref: 'AcademicTerm', index: true },
    internalMarks: { type: Number, min: 0, max: 100 },
    externalMarks: { type: Number, min: 0, max: 100 },
    totalMarks: { type: Number, min: 0, max: 100 },
    grade: { type: String, trim: true, maxlength: 10 },
  },
  { timestamps: true },
);
academicRecordSchema.index({ student: 1, term: 1, subject: 1 }, { unique: true });

/** Attendance records. */
const attendanceRecordSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', index: true },
    term: { type: Schema.Types.ObjectId, ref: 'AcademicTerm', index: true },
    totalClasses: { type: Number, min: 0, default: 0 },
    attendedClasses: { type: Number, min: 0, default: 0 },
    percentage: { type: Number, min: 0, max: 100 },
  },
  { timestamps: true },
);
attendanceRecordSchema.index({ student: 1, term: 1, subject: 1 }, { unique: true });

/** Academic assignment. */
const assignmentSchema = new Schema(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    term: { type: Schema.Types.ObjectId, ref: 'AcademicTerm', index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    dueDate: Date,
    maxScore: { type: Number, min: 0, default: 100 },
  },
  { timestamps: true },
);

/** Student's assignment submission and score. */
const assignmentSubmissionSchema = new Schema(
  {
    assignment: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    submittedAt: Date,
    score: { type: Number, min: 0 },
    feedback: { type: String, maxlength: 1000, default: '' },
  },
  { timestamps: true },
);
assignmentSubmissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

/* ========================================================================
   Module 3: Student Performance Prediction
   ======================================================================== */

/** Stored performance prediction result. */
const performancePredictionSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    term: { type: Schema.Types.ObjectId, ref: 'AcademicTerm' },
    model: { type: String, trim: true, maxlength: 80, default: 'statistical-baseline-v1' },
    score: { type: Number, min: 0, max: 100 },
    category: { type: String, enum: ['on-track', 'moderate-risk', 'needs-attention'], index: true },
    confidence: { type: Number, min: 0, max: 100 },
    factors: [{ type: String, trim: true, maxlength: 200 }],
    interventions: [{ type: String, trim: true, maxlength: 200 }],
    inputs: Schema.Types.Mixed,
    predictedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
performancePredictionSchema.index({ student: 1, predictedAt: -1 });
performancePredictionSchema.index({ category: 1, predictedAt: -1 });

/* ========================================================================
   Module 4: AI Resume Analyzer
   ======================================================================== */

/** An uploaded resume document. */
const resumeDocumentSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fileName: { type: String, trim: true, maxlength: 200 },
    fileUrl: { type: String, trim: true, maxlength: 500 },
    fileType: { type: String, enum: ['pdf', 'docx', 'txt'], default: 'pdf' },
    extractedText: { type: String, maxlength: 20000, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

/** A resume analysis result. */
const resumeAnalysisSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resumeDocument: { type: Schema.Types.ObjectId, ref: 'ResumeDocument' },
    score: { type: Number, min: 0, max: 100 },
    maxScore: { type: Number, default: 100 },
    sections: Schema.Types.Mixed,
    skillsFound: [{ type: String, trim: true, maxlength: 80 }],
    measurableAchievements: { type: Number, default: 0 },
    wordCount: { type: Number, default: 0 },
    suggestions: [{ type: String, trim: true, maxlength: 300 }],
    jobDescription: { type: String, trim: true, maxlength: 5000, default: '' },
    jobMatchScore: { type: Number, min: 0, max: 100 },
    jobMatchedSkills: [{ type: String, trim: true, maxlength: 80 }],
    jobMissingSkills: [{ type: String, trim: true, maxlength: 80 }],
    generatedBy: { type: String, enum: ['self-made', 'llm', 'hybrid'], default: 'self-made', index: true },
    analysedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
resumeAnalysisSchema.index({ student: 1, analysedAt: -1 });

/* ========================================================================
   Module 5: Career Recommendation Engine
   ======================================================================== */

/** A career role with required skills and metadata. */
const careerRoleSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    domain: { type: String, trim: true, maxlength: 100, default: '' },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    requiredSkills: [{ type: String, trim: true, maxlength: 80 }],
    preferredSkills: [{ type: String, trim: true, maxlength: 80 }],
    relatedInterests: [{ type: String, trim: true, maxlength: 80 }],
    suitableTracks: [{ type: String, trim: true, maxlength: 80 }],
    suitableDegrees: [{ type: String, trim: true, maxlength: 80 }],
    salaryInfo: { type: String, trim: true, maxlength: 200, default: '' },
    demandLevel: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    isActive: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
careerRoleSchema.index({ domain: 1, isActive: 1 });
careerRoleSchema.index({ title: 'text', description: 'text', domain: 'text' });

/** A career recommendation result for a student. */
const careerRecommendationSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: Schema.Types.ObjectId, ref: 'CareerRole', index: true },
    score: { type: Number, min: 0, max: 100 },
    breakdown: Schema.Types.Mixed,
    existingStrengths: [{ type: String, trim: true, maxlength: 80 }],
    skillsToDevelop: [{ type: String, trim: true, maxlength: 80 }],
    explanation: { type: String, trim: true, maxlength: 1000, default: '' },
    generatedAt: { type: Date, default: Date.now },
    useful: { type: Boolean }, // student feedback
  },
  { timestamps: true },
);
careerRecommendationSchema.index({ student: 1, generatedAt: -1 });

/** A student's skill assessment result. */
const skillAssessmentSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    skill: { type: String, trim: true, maxlength: 80, index: true },
    proficiency: { type: Number, min: 1, max: 5, default: 3 }, // self-assessed 1-5
    assessedAt: { type: Date, default: Date.now },
    source: { type: String, enum: ['self', 'test', 'project', 'mentor'], default: 'self' },
  },
  { timestamps: true },
);
skillAssessmentSchema.index({ student: 1, skill: 1 }, { unique: true });

/* ========================================================================
   Module 6: Personalized Learning Path Generator
   ======================================================================== */

/** A verified learning resource. */
const learningResourceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    url: { type: String, trim: true, maxlength: 500 },
    type: { type: String, enum: ['course', 'doc', 'video', 'practice', 'book', 'tool'], default: 'course' },
    skills: [{ type: String, trim: true, maxlength: 80 }],
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
    duration: { type: String, trim: true, maxlength: 80, default: '' },
    isFree: { type: Boolean, default: true },
    isApproved: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);
learningResourceSchema.index({ skills: 1, isApproved: 1 });
learningResourceSchema.index({ title: 'text' });

/** A personalized learning path. */
const learningPathSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetRole: { type: String, trim: true, maxlength: 120 },
    durationWeeks: { type: Number, min: 1, max: 52, default: 4 },
    currentSkills: [{ type: String, trim: true, maxlength: 80 }],
    skillGaps: [{ type: String, trim: true, maxlength: 80 }],
    weeks: Schema.Types.Mixed, // array of week plans
    generatedBy: { type: String, enum: ['self-made', 'llm', 'hybrid'], default: 'self-made', index: true },
    generatedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
learningPathSchema.index({ student: 1, isActive: 1, generatedAt: -1 });

/** A learning activity completion record. */
const learningActivitySchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    learningPath: { type: Schema.Types.ObjectId, ref: 'LearningPath' },
    week: { type: Number, min: 1 },
    skill: { type: String, trim: true, maxlength: 80 },
    resource: { type: String, trim: true, maxlength: 160 },
    status: { type: String, enum: ['not-started', 'in-progress', 'completed'], default: 'not-started', index: true },
    quizScore: { type: Number, min: 0, max: 100 },
    completedAt: Date,
  },
  { timestamps: true },
);
learningActivitySchema.index({ student: 1, status: 1 });

/* ========================================================================
   Module 7: AI Interview Preparation Assistant
   ======================================================================== */

/** An interview session configuration. */
const interviewSessionSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, trim: true, maxlength: 120 },
    experienceLevel: { type: String, enum: ['fresher', 'intern', 'junior', 'mid'], default: 'fresher' },
    interviewType: { type: String, enum: ['technical', 'hr', 'behavioural', 'mixed'], default: 'mixed' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    totalQuestions: { type: Number, min: 1, max: 30, default: 5 },
    currentQuestionIndex: { type: Number, min: 0, default: 0 },
    status: { type: String, enum: ['active', 'completed', 'abandoned'], default: 'active', index: true },
    startedAt: { type: Date, default: Date.now },
    completedAt: Date,
  },
  { timestamps: true },
);

/** A single interview question + answer + feedback. */
const interviewResponseSchema = new Schema(
  {
    session: { type: Schema.Types.ObjectId, ref: 'InterviewSession', required: true, index: true },
    question: { type: String, required: true, trim: true, maxlength: 1000 },
    questionType: { type: String, enum: ['technical', 'hr', 'behavioural', 'scenario'], default: 'technical' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    answer: { type: String, trim: true, maxlength: 5000, default: '' },
    score: { type: Number, min: 0, max: 100 },
    feedback: { type: String, trim: true, maxlength: 2000, default: '' },
    strengths: [{ type: String, trim: true, maxlength: 200 }],
    improvements: [{ type: String, trim: true, maxlength: 200 }],
    suggestedBetterAnswer: { type: String, trim: true, maxlength: 2000, default: '' },
    answeredAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
interviewResponseSchema.index({ session: 1, answeredAt: -1 });

/** Overall interview report. */
const interviewReportSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    session: { type: Schema.Types.ObjectId, ref: 'InterviewSession', index: true },
    overallScore: { type: Number, min: 0, max: 100 },
    strengths: [{ type: String, trim: true, maxlength: 200 }],
    improvements: [{ type: String, trim: true, maxlength: 200 }],
    recommendations: [{ type: String, trim: true, maxlength: 200 }],
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const Institution = mongoose.model('Institution', institutionSchema);
export const Programme = mongoose.model('Programme', programmeSchema);
export const AdmissionKnowledge = mongoose.model('AdmissionKnowledge', admissionKnowledgeSchema);
export const AdmissionApplication = mongoose.model('AdmissionApplication', admissionApplicationSchema);

export const Department = mongoose.model('Department', departmentSchema);
export const AcademicTerm = mongoose.model('AcademicTerm', academicTermSchema);
export const Subject = mongoose.model('Subject', subjectSchema);
export const AcademicProfile = mongoose.model('AcademicProfile', academicProfileSchema);
export const AcademicRecord = mongoose.model('AcademicRecord', academicRecordSchema);
export const AttendanceRecord = mongoose.model('AttendanceRecord', attendanceRecordSchema);
export const Assignment = mongoose.model('Assignment', assignmentSchema);
export const AssignmentSubmission = mongoose.model('AssignmentSubmission', assignmentSubmissionSchema);

export const PerformancePrediction = mongoose.model('PerformancePrediction', performancePredictionSchema);

export const ResumeDocument = mongoose.model('ResumeDocument', resumeDocumentSchema);
export const ResumeAnalysis = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);

export const CareerRole = mongoose.model('CareerRole', careerRoleSchema);
export const CareerRecommendation = mongoose.model('CareerRecommendation', careerRecommendationSchema);
export const SkillAssessment = mongoose.model('SkillAssessment', skillAssessmentSchema);

export const LearningResource = mongoose.model('LearningResource', learningResourceSchema);
export const LearningPath = mongoose.model('LearningPath', learningPathSchema);
export const LearningActivity = mongoose.model('LearningActivity', learningActivitySchema);

export const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);
export const InterviewResponse = mongoose.model('InterviewResponse', interviewResponseSchema);
export const InterviewReport = mongoose.model('InterviewReport', interviewReportSchema);
