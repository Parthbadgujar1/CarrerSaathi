/**
 * CareerSaathi AI Intelligence Layer.
 *
 * Design principle: self-made AI models are the FIRST priority. LLM provider
 * APIs (Groq / Gemini / OpenAI) are only a convenience fallback for students
 * who opt in, and they are metered by a daily quota (15 free chats/day).
 *
 * This service powers all seven SVC Tech AI Buildathon modules:
 *   1. AI Admission Assistant (RAG over approved knowledge)
 *   2. Smart Student Management (natural-language queries + summaries)
 *   3. Student Performance Prediction (self-made statistical model + Python ML)
 *   4. AI Resume Analyzer (PDF/DOCX text extraction, section checks, JD matching)
 *   5. Career Recommendation Engine (hybrid rule-based scorer)
 *   6. Personalized Learning Path Generator (adaptive diagnostic path)
 *   7. AI Interview Preparation Assistant (question gen + answer evaluation)
 *
 * It also enforces the AI usage quota via services/ai/aiQuota.service.js.
 */

import {
  recommendCareers as selfRecommendCareers,
  analyzeResume as selfAnalyzeResume,
  retrieveAdmissionKnowledge,
  buildAdmissionAnswer,
  generateInterviewQuestions,
  evaluateInterviewAnswer,
  generateLearningPath,
  predictPerformance as selfPredictPerformance,
} from '../ai/selfMadeModels.js';
import { getAIQuota, consumeAIQuota, addAICredits, setUnlimitedAI } from '../ai/aiQuota.service.js';
import { AiLog } from '../../models/index.js';
import { logger } from '../../config/logger.js';
import { getSettings } from '../settings.service.js';
import { llmAssist } from '../ai/llmAssist.js';

const FREE_DAILY_LIMIT = 15;

/* ---------------------------------------------------------------- quota helpers */

export async function getQuotaStatus(user) {
  return getAIQuota(user);
}

/**
 * Returns whether an LLM-provider call is allowed right now.
 * Self-made model usage is always unlimited and never reaches here.
 */
export async function canUseLLM(user) {
  const settings = await getSettings();
  if (!settings.aiEnabled) return { allowed: false, reason: 'AI_DISABLED' };
  const quota = await getAIQuota(user);
  if (!quota.canUse) return { allowed: false, reason: 'DAILY_QUOTA_EXCEEDED', resetAt: quota.resetAt };
  return { allowed: true, remaining: quota.remaining };
}

/**
 * Meter an LLM call. Must be called AFTER a successful LLM response.
 */
export async function meterLLM(user, call) {
  const result = await consumeAIQuota(user, {
    provider: call.provider || 'unknown',
    model: call.model || 'unknown',
    kind: call.kind || 'chat',
    success: true,
    latencyMs: call.latencyMs || 0,
  });
  await AiLog.create({
    user: user._id,
    kind: call.kind || 'chat',
    source: 'ai',
    provider: call.provider,
    model: call.model,
    success: true,
    latencyMs: call.latencyMs || 0,
  }).catch(() => {});
  return result;
}

/* ---------------------------------------------------------------- Module 1: Admission Assistant (RAG) */

/**
 * RAG-based admission assistant.
 * knowledgeBase: array of { id, institution, programme, title, content, source, validUntil }
 * Falls back to rule-based if no chunks match or LLM unavailable/quota exceeded.
 */
export async function admissionAssistant({ question, knowledgeBase, studentProfile, user, preferLLM = false }) {
  const chunks = retrieveAdmissionKnowledge({ question, knowledgeBase, limit: 5 });

  // Always try self-made grounded answer first (unlimited).
  const selfMade = buildAdmissionAnswer({ question, chunks, studentProfile, useLLM: false });

  // Optional real LLM polish: rewrites the grounded answer more clearly without adding any new facts.
  let llmPolished = null;
  if (preferLLM && chunks.length && selfMade.answer) {
    const context = chunks.map((c, i) => `[${i + 1}] ${c.title}: ${String(c.content).slice(0, 600)}`).join('\n');
    const res = await llmAssist(user, {
      kind: 'admission',
      system: 'You are an admission counsellor. Rewrite the DRAFT ANSWER so it is clear and friendly. Use ONLY facts present in the CONTEXT. Never invent fees, dates or eligibility. If something is not in the context, say it must be confirmed with the institution. Keep it under 180 words.',
      prompt: `QUESTION: ${question}\n\nCONTEXT:\n${context}\n\nDRAFT ANSWER:\n${selfMade.answer}`,
      maxTokens: 400,
    });
    if (res?.output) llmPolished = { ...selfMade, answer: String(res.output).trim(), generatedBy: `self-made+llm (${res.provider})` };
  }

  return { answer: llmPolished || selfMade, generatedBy: 'self-made' };
}

/* ---------------------------------------------------------------- Module 2: Smart Student Management */

/**
 * Natural-language student-record queries for authorized staff/admins.
 * Runs against MongoDB with role-based filtering (institution isolation).
 */
export async function studentManagementQuery({ query, actor, Institution, Student }) {
  const q = String(query || '').toLowerCase();
  const isAdmin = actor.role === 'admin';

  let students;
  if (isAdmin) {
    students = await Student.find({}).populate('user', 'name email avatar role').lean();
  } else if (actor.institution) {
    students = await Student.find({ institution: actor.institution }).populate('user', 'name email avatar role').lean();
  } else {
    throw new Error('Institution context required for student management queries.');
  }

  // Simple keyword filtering on the retrieved (authorized) set.
  let results = students;
  if (q.includes('attendance') || q.includes('drop')) {
    results = students.filter((s) => {
      const att = s.attendancePercentage != null ? s.attendancePercentage : 100;
      return att < 75;
    });
  }
  if (q.includes('computer science') || q.includes('cse')) {
    results = results.filter((s) => String(s.department || '').toLowerCase().includes('computer') || String(s.department || '').includes('cse'));
  }
  if (q.includes('at-risk') || q.includes('support')) {
    results = results.filter((s) => {
      const att = s.attendancePercentage != null ? s.attendancePercentage : 100;
      const marks = s.latestMarks != null ? s.latestMarks : 100;
      return att < 75 || marks < 60;
    });
  }

  const summary = `Found ${results.length} student record(s) matching your query among ${students.length} authorized record(s).`;
  return {
    query,
    results: results.map((s) => ({
      id: s._id,
      name: s.user?.name || s.name,
      email: s.user?.email || s.email,
      department: s.department,
      semester: s.semester,
      attendancePercentage: s.attendancePercentage,
      latestMarks: s.latestMarks,
      risk: (s.attendancePercentage || 100) < 75 || (s.latestMarks || 100) < 60 ? 'at-risk' : 'ok',
    })),
    summary,
    generatedBy: 'self-made',
  };
}

/* ---------------------------------------------------------------- Module 3: Performance Prediction */

/**
 * Performance prediction using the self-made statistical model as the baseline.
 * The Python ML service (FastAPI/scikit-learn) is preferred when available;
 * this self-made model runs as a zero-dependency fallback.
 */
const CATEGORY_LABEL = { 'on-track': 'On track', 'moderate-risk': 'Moderate risk', 'needs-attention': 'Needs attention' };

/**
 * Performance prediction. Uses the trained Python model (ml-service) when PYTHON_ML_URL is configured, and falls back to
 * the built-in statistical baseline if the service is down — the app never breaks because the ML service is offline.
 */
export async function predictPerformance({ inputs, usePythonML, pythonMLUrl }) {
  if (pythonMLUrl && usePythonML !== false) {
    try {
      const res = await fetch(`${pythonMLUrl}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The service expects snake_case and treats missing fields as the typical student.
        body: JSON.stringify({
          attendance: inputs.attendance,
          previous_marks: inputs.previousMarks,
          internal_avg: inputs.internalAvg,
          assignment_completion: inputs.assignmentCompletion,
          recent_trend: inputs.recentTrend,
          study_hours_per_week: inputs.studyHours,
          backlogs: inputs.backlogs,
        }),
        signal: AbortSignal.timeout(4000), // a slow ML service must never hang the request
      });
      if (res.ok) {
        const ml = await res.json();
        return {
          ...ml,
          categoryKey: ml.category,
          category: CATEGORY_LABEL[ml.category] || ml.category,
          generatedBy: 'python-ml',
        };
      }
      logger.warn('Python ML service returned an error, using the baseline', { status: res.status });
    } catch (err) {
      logger.warn('Python ML service unavailable, using self-made baseline', { message: err.message });
    }
  }
  const baseline = selfPredictPerformance(inputs);
  const categoryKey = Object.keys(CATEGORY_LABEL).find((k) => CATEGORY_LABEL[k] === baseline.category);
  return { ...baseline, categoryKey, generatedBy: 'self-made', model: 'statistical-baseline-v1' };
}

/* ---------------------------------------------------------------- Module 4: Resume Analyzer */

/**
 * Analyze a resume text against an optional job description.
 * Self-made: section detection, skill extraction, measurable achievements, JD matching.
 * LLM polish is optional and metered.
 */
export async function analyzeResumeIntelligence({ resumeText, jobDescription, studentSkills, user, preferLLM = false }) {
  const result = selfAnalyzeResume({ resumeText, jobDescription, studentSkills });

  let llmSuggestions = [];
  if (preferLLM && resumeText) {
    const res = await llmAssist(user, {
      kind: 'resume',
      json: true,
      maxTokens: 450,
      system: 'You are a resume coach for Indian fresher candidates. Return JSON: {"suggestions":["..."]} with at most 4 short, concrete, specific improvements based ONLY on the resume text and the listed gaps. No generic advice, no invented facts.',
      prompt: `RESUME (truncated):\n${String(resumeText).slice(0, 3500)}\n\nDETECTED GAPS:\n${(result.suggestions || []).slice(0, 6).join('\n')}${jobDescription ? `\n\nTARGET JOB:\n${String(jobDescription).slice(0, 800)}` : ''}`,
      validate: (o) => {
        if (!Array.isArray(o?.suggestions)) throw new Error('bad shape');
        return o.suggestions.filter((x) => typeof x === 'string').map((x) => x.slice(0, 240)).slice(0, 4);
      },
    });
    if (res?.output) llmSuggestions = res.output;
  }

  return { ...result, suggestions: [...result.suggestions, ...llmSuggestions], generatedBy: llmSuggestions.length ? `${result.generatedBy || 'self-made'}+llm` : result.generatedBy };
}

/* ---------------------------------------------------------------- Module 5: Career Recommendation Engine */

/**
 * Hybrid career recommendations using self-made scoring (interest + skills +
 * academics + assessments + preferences + projects). Fully explainable.
 */
export async function recommendCareersIntelligence({ student, roles, weights }) {
  const result = selfRecommendCareers({ student, roles, weights });
  return { recommendations: result, generatedBy: 'self-made', weights };
}

/* ---------------------------------------------------------------- Module 6: Personalized Learning Path */

/**
 * Adaptive learning path from diagnostic + skill gaps + prerequisites.
 * Re-generates as assessment results change.
 */
export async function generateLearningPathIntelligence({ student, targetRole, roles, resources, roadmaps = [], completedKeys = [], weeks = 4 }) {
  const path = generateLearningPath({ student, targetRole, roles, resources, roadmaps, completedKeys, weeks });
  return { ...path, generatedBy: 'self-made' };
}

/* ---------------------------------------------------------------- Module 7: Interview Preparation */

/**
 * Generate role-specific interview questions.
 */
export async function generateInterviewQuestionsIntelligence({ role, count = 5, difficulty = 'medium', studentProfile }) {
  const questions = generateInterviewQuestions({ role, count, difficulty, studentProfile });
  return { questions, generatedBy: 'self-made' };
}

/**
 * Evaluate an interview answer and give structured feedback.
 */
export async function evaluateInterviewAnswerIntelligence({ question, answer, role }) {
  const evalResult = evaluateInterviewAnswer({ question, answer, role });
  return { ...evalResult, generatedBy: 'self-made' };
}

/* ---------------------------------------------------------------- credits / admin */

export { addAICredits, setUnlimitedAI };

const intelligence = {
  getQuotaStatus,
  canUseLLM,
  meterLLM,
  admissionAssistant,
  studentManagementQuery,
  predictPerformance,
  analyzeResumeIntelligence,
  recommendCareersIntelligence,
  generateLearningPathIntelligence,
  generateInterviewQuestionsIntelligence,
  evaluateInterviewAnswerIntelligence,
  addAICredits,
  setUnlimitedAI,
};

export { intelligence };
export default intelligence;
