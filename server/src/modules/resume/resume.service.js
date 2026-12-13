import { ResumeDocument, ResumeAnalysis, User } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { intelligence } from '../../services/intelligence/intelligence.service.js';
import { audit } from '../../services/audit.service.js';
import { getPagination, paginated } from '../../utils/helpers.js';

export async function uploadResume({ fileName, fileUrl, fileType, extractedText }, user) {
  if (user.role !== 'student') throw ApiError.forbidden('Only students can upload resumes.');
  const doc = await ResumeDocument.create({ student: user._id, fileName, fileUrl, fileType, extractedText });
  audit({ user }, 'resume.upload', { targetType: 'resume-document', targetId: doc._id });
  return doc;
}

export async function listResumeDocuments(user) {
  const items = await ResumeDocument.find({ student: user._id }).sort({ uploadedAt: -1 }).lean();
  return items;
}

export async function analyzeResumeIntelligence({ resumeText, jobDescription, studentSkills, preferLLM }, user) {
  const result = await intelligence.analyzeResumeIntelligence({
    resumeText, jobDescription, studentSkills, user, preferLLM,
  });
  // Persist analysis
  const saved = await ResumeAnalysis.create({
    student: user._id,
    score: result.score,
    maxScore: result.maxScore,
    sections: result.sections,
    skillsFound: result.skillsFound,
    measurableAchievements: result.measurableAchievements,
    wordCount: result.wordCount,
    suggestions: result.suggestions,
    jobDescription,
    jobMatchScore: result.jobMatchScore,
    jobMatchedSkills: result.jobMatchedSkills,
    jobMissingSkills: result.jobMissingSkills,
    generatedBy: result.generatedBy,
  });
  audit({ user }, 'resume.analyze', { targetType: 'resume-analysis', targetId: saved._id });
  return { ...result, _id: saved._id };
}

export async function listAnalyses(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 30 });
  const filter = user.role === 'student' ? { student: user._id } : {};
  if (query.student) filter.student = query.student;
  const [items, total] = await Promise.all([
    ResumeAnalysis.find(filter).populate('student', 'name email').sort({ analysedAt: -1 }).skip(skip).limit(limit).lean(),
    ResumeAnalysis.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getAnalysis(id, user) {
  const item = await ResumeAnalysis.findById(id).populate('student', 'name email').lean();
  if (!item) throw ApiError.notFound('Analysis not found.');
  if (user.role === 'student' && String(item.student._id) !== String(user._id)) throw ApiError.forbidden();
  return item;
}
