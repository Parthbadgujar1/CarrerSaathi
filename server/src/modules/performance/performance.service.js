import { PerformancePrediction, AcademicRecord, AttendanceRecord, User, AcademicTerm } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { getPagination, paginated } from '../../utils/helpers.js';
import { intelligence } from '../../services/intelligence/intelligence.service.js';
import { audit } from '../../services/audit.service.js';

export async function predictPerformance({ body, actor }) {
  let studentId = body.student;
  if (!studentId && actor.role === 'student') studentId = actor._id;
  if (!studentId) throw ApiError.badRequest('Student id required.');

  // Gather inputs from latest academic data
  const [records, attendances] = await Promise.all([
    AcademicRecord.find({ student: studentId }).sort({ createdAt: -1 }).limit(10).lean(),
    AttendanceRecord.find({ student: studentId }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  const latestRecord = records[0] || {};
  const latestAttendance = attendances[0] || {};

  const inputs = {
    attendance: body.attendance ?? latestAttendance.percentage ?? 75,
    previousMarks: body.previousMarks ?? latestRecord.totalMarks ?? 70,
    internalAvg: body.internalAvg ?? latestRecord.internalMarks ?? 70,
    assignmentCompletion: body.assignmentCompletion ?? 75,
    recentTrend: body.recentTrend ?? 0,
  };

  const prediction = await intelligence.predictPerformance({
    studentData: inputs,
    usePythonML: body.usePythonML,
    pythonMLUrl: process.env.PYTHON_ML_URL,
  });

  // Store prediction
  const saved = await PerformancePrediction.create({
    student: studentId,
    term: body.term || null,
    model: prediction.model,
    score: prediction.score,
    category: prediction.category === 'On track' ? 'on-track' : prediction.category === 'Moderate risk' ? 'moderate-risk' : 'needs-attention',
    confidence: prediction.confidence,
    factors: prediction.factors,
    interventions: prediction.interventions,
    inputs,
  });
  audit({ user: actor }, 'performance.predict', { targetType: 'performance-prediction', targetId: saved._id });
  return { ...prediction, _id: saved._id };
}

export async function listPredictions(query, actor) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 30 });
  const filter = {};
  if (query.student) filter.student = query.student;
  if (query.category) filter.category = query.category;
  if (actor.role === 'student') filter.student = actor._id;
  const [items, total] = await Promise.all([
    PerformancePrediction.find(filter).populate('student', 'name email').sort({ predictedAt: -1 }).skip(skip).limit(limit).lean(),
    PerformancePrediction.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getMyLatestPrediction(actor) {
  const item = await PerformancePrediction.findOne({ student: actor._id }).sort({ predictedAt: -1 }).lean();
  return item;
}
