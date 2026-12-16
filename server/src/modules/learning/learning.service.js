import {
  LearningPath, LearningActivity, LearningResource, CareerRole, User,
  Roadmap,
  Enrollment,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { intelligence } from '../../services/intelligence/intelligence.service.js';
import { audit } from '../../services/audit.service.js';
import { getPagination, paginated } from '../../utils/helpers.js';
import { scopeToStudents, assertCanAccessStudent } from '../../utils/access.js';

export async function generatePath({ targetRole, weeks }, user) {
  if (user.role !== 'student') throw ApiError.forbidden('Only students can generate learning paths.');
  const roles = await CareerRole.find({ isActive: true }).lean();
  const resources = await LearningResource.find({ isApproved: true }).lean();
  const student = {
    skills: user.skills || [],
    interests: user.interests || [],
    careerTracks: user.careerTracks || [],
    projectSkills: [],
  };
  const roadmaps = await Roadmap.find({ isPublished: true, owner: null }).select('slug title roles skills keywords phases').lean();
  const enrolments = await Enrollment.find({ user: user._id }).select('completed').lean();
  const completedKeys = enrolments.flatMap((e) => (e.completed || []).map((c) => c.key));
  const path = await intelligence.generateLearningPathIntelligence({
    student, targetRole, roles, resources, roadmaps, completedKeys, weeks,
  });
  const saved = await LearningPath.create({
    student: user._id,
    targetRole: path.targetRole,
    durationWeeks: path.durationWeeks,
    currentSkills: path.currentSkills,
    skillGaps: path.skillGaps,
    weeks: path.weeks,
    generatedBy: path.generatedBy,
  });
  audit({ user }, 'learning.path.generate', { targetType: 'learning-path', targetId: saved._id });
  return { ...path, _id: saved._id };
}

export async function listPaths(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = await scopeToStudents({}, user, query.student);
  const [items, total] = await Promise.all([
    LearningPath.find(filter).sort({ generatedAt: -1 }).skip(skip).limit(limit).lean(),
    LearningPath.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getPath(id, user) {
  const item = await LearningPath.findById(id).lean();
  if (!item) throw ApiError.notFound('Learning path not found.');
  await assertCanAccessStudent(user, item.student);
  return item;
}

export async function createResource(data, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Admin access required.');
  const resource = await LearningResource.create({ ...data, isApproved: true });
  audit({ user: actor }, 'learning.resource.create', { targetType: 'learning-resource', targetId: resource._id });
  return resource;
}

export async function listResources(query) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50 });
  const filter = { isApproved: true };
  if (query.skill) filter.skills = query.skill;
  const [items, total] = await Promise.all([
    LearningResource.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    LearningResource.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function logActivity(data, user) {
  if (user.role !== 'student') throw ApiError.forbidden('Only students can log activities.');
  const activity = await LearningActivity.create({ ...data, student: user._id });
  audit({ user }, 'learning.activity.log', { targetType: 'learning-activity', targetId: activity._id });
  return activity;
}

export async function listActivities(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50 });
  const filter = await scopeToStudents({}, user, query.student);
  if (query.status) filter.status = query.status;
  const [items, total] = await Promise.all([
    LearningActivity.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    LearningActivity.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}
