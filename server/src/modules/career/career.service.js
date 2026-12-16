import {
  CareerRole, CareerRecommendation, SkillAssessment, User,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { intelligence } from '../../services/intelligence/intelligence.service.js';
import { audit } from '../../services/audit.service.js';
import { scopeToStudents, assertCanAccessStudent } from '../../utils/access.js';

export async function listRoles(query) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50 });
  const filter = { isActive: true };
  if (query.domain) filter.domain = query.domain;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: rx }, { domain: rx }, { description: rx }];
  }
  const [items, total] = await Promise.all([
    CareerRole.find(filter).sort({ demandLevel: -1, title: 1 }).skip(skip).limit(limit).lean(),
    CareerRole.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function createRole(data, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Admin access required.');
  const role = await CareerRole.create({ ...data, createdBy: actor._id });
  audit({ user: actor }, 'career.role.create', { targetType: 'career-role', targetId: role._id });
  return role;
}

export async function recommendCareers({ body, actor }) {
  let student = actor;
  if (body.student && actor.role === 'admin') {
    student = await User.findById(body.student);
    if (!student) throw ApiError.notFound('Student not found.');
  }
  const roles = await CareerRole.find({ isActive: true }).lean();
  const result = await intelligence.recommendCareersIntelligence({ student, roles, weights: body.weights });
  // Persist top recommendations
  for (const r of result.recommendations.slice(0, 5)) {
    const roleDoc = roles.find((ro) => ro.slug === r.slug || ro.title === r.role);
    await CareerRecommendation.create({
      student: student._id,
      role: roleDoc ? roleDoc._id : null,
      score: r.score,
      breakdown: r.breakdown,
      existingStrengths: r.existingStrengths,
      skillsToDevelop: r.skillsToDevelop,
      explanation: r.explanation,
    });
  }
  audit({ user: actor }, 'career.recommend', { targetType: 'career-recommendation', targetId: student._id });
  return result;
}

export async function listRecommendations(query, actor) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 30 });
  const filter = await scopeToStudents({}, actor, query.student);
  const [items, total] = await Promise.all([
    CareerRecommendation.find(filter).populate('role', 'title domain').populate('student', 'name email').sort({ generatedAt: -1 }).skip(skip).limit(limit).lean(),
    CareerRecommendation.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function assessSkill({ skill, proficiency, source }, user) {
  if (user.role !== 'student') throw ApiError.forbidden('Only students can assess skills.');
  const assessment = await SkillAssessment.findOneAndUpdate(
    { student: user._id, skill },
    { $set: { proficiency, source, assessedAt: new Date() } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  audit({ user }, 'career.skill-assess', { targetType: 'skill-assessment', targetId: assessment._id });
  return assessment;
}

export async function listSkillAssessments(user) {
  const filter = await scopeToStudents({}, user);
  const items = await SkillAssessment.find(filter).sort({ assessedAt: -1 }).lean();
  return items;
}
