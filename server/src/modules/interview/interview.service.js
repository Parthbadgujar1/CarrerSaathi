import {
  InterviewSession, InterviewResponse, InterviewReport, User,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { intelligence } from '../../services/intelligence/intelligence.service.js';
import { audit } from '../../services/audit.service.js';
import { getPagination, paginated } from '../../utils/helpers.js';

export async function createSession(data, user) {
  if (user.role !== 'student') throw ApiError.forbidden('Only students can start interviews.');
  const session = await InterviewSession.create({ ...data, student: user._id, status: 'active', startedAt: new Date() });
  audit({ user }, 'interview.session.create', { targetType: 'interview-session', targetId: session._id });
  return session;
}

export async function generateQuestions({ role, count, difficulty }, user) {
  const result = await intelligence.generateInterviewQuestionsIntelligence({ role, count, difficulty, studentProfile: user });
  return result;
}

export async function listSessions(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 30 });
  const filter = user.role === 'student' ? { student: user._id } : {};
  if (query.student) filter.student = query.student;
  if (query.status) filter.status = query.status;
  const [items, total] = await Promise.all([
    InterviewSession.find(filter).populate('student', 'name email').sort({ startedAt: -1 }).skip(skip).limit(limit).lean(),
    InterviewSession.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getSession(id, user) {
  const item = await InterviewSession.findById(id).populate('student', 'name email').lean();
  if (!item) throw ApiError.notFound('Session not found.');
  if (user.role === 'student' && String(item.student._id) !== String(user._id)) throw ApiError.forbidden();
  const responses = await InterviewResponse.find({ session: id }).sort({ answeredAt: 1 }).lean();
  return { ...item, responses };
}

export async function submitResponse({ session, question, questionType, difficulty, answer }, user) {
  const sessionDoc = await InterviewSession.findById(session);
  if (!sessionDoc) throw ApiError.notFound('Session not found.');
  if (String(sessionDoc.student) !== String(user._id)) throw ApiError.forbidden();

  const evalResult = await intelligence.evaluateInterviewAnswerIntelligence({ question, answer, role: sessionDoc.role });

  const response = await InterviewResponse.create({
    session, question, questionType, difficulty, answer,
    score: evalResult.score, feedback: evalResult.feedback,
    strengths: evalResult.strengths, improvements: evalResult.improvements,
    suggestedBetterAnswer: evalResult.suggestedBetterAnswer,
  });

  // Advance current question index
  await InterviewSession.updateOne({ _id: session }, { $inc: { currentQuestionIndex: 1 } });

  audit({ user }, 'interview.response.submit', { targetType: 'interview-response', targetId: response._id });
  return { response, evaluation: evalResult };
}

export async function completeSession(id, user) {
  const session = await InterviewSession.findById(id);
  if (!session) throw ApiError.notFound('Session not found.');
  if (String(session.student) !== String(user._id)) throw ApiError.forbidden();
  session.status = 'completed';
  session.completedAt = new Date();
  await session.save();

  const responses = await InterviewResponse.find({ session: id }).lean();
  const overallScore = responses.length ? Math.round(responses.reduce((s, r) => s + (r.score || 0), 0) / responses.length) : 0;

  // Build report
  const allImprovements = responses.flatMap((r) => r.improvements || []);
  const allStrengths = responses.flatMap((r) => r.strengths || []);
  const report = await InterviewReport.create({
    student: user._id, session: id, overallScore,
    strengths: [...new Set(allStrengths)].slice(0, 5),
    improvements: [...new Set(allImprovements)].slice(0, 5),
    recommendations: ['Practice weak areas weekly', 'Do mock interviews regularly'],
  });

  audit({ user }, 'interview.session.complete', { targetType: 'interview-session', targetId: id });
  return { session, report, overallScore, responses };
}

export async function listReports(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 30 });
  const filter = user.role === 'student' ? { student: user._id } : {};
  const [items, total] = await Promise.all([
    InterviewReport.find(filter).populate('session', 'role difficulty').populate('student', 'name email').sort({ generatedAt: -1 }).skip(skip).limit(limit).lean(),
    InterviewReport.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}
