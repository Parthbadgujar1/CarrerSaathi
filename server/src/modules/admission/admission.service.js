import {
  Institution, Programme, AdmissionKnowledge, AdmissionApplication, User, AiLog,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { intelligence } from '../../services/intelligence/intelligence.service.js';
import { audit } from '../../services/audit.service.js';
import { notify } from '../../services/notification.service.js';

export async function listInstitutions(query) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = { isVerified: true };
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: rx }, { location: rx }, { description: rx }];
  }
  const [items, total] = await Promise.all([
    Institution.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Institution.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getInstitution(id) {
  const inst = await Institution.findById(id).lean();
  if (!inst) throw ApiError.notFound('Institution not found.');
  return inst;
}

export async function createInstitution(data, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Admin access required.');
  const inst = await Institution.create({ ...data, createdBy: actor._id });
  audit({ user: actor }, 'admission.institution.create', { targetType: 'institution', targetId: inst._id });
  return inst;
}

export async function listProgrammes(query) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = { isActive: true };
  if (query.institution) filter.institution = query.institution;
  if (query.level) filter.level = query.level;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: rx }, { eligibility: rx }];
  }
  const [items, total] = await Promise.all([
    Programme.find(filter).populate('institution', 'name location').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Programme.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function createProgramme(data, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Admin access required.');
  const prog = await Programme.create({ ...data, createdBy: actor._id });
  audit({ user: actor }, 'admission.programme.create', { targetType: 'programme', targetId: prog._id });
  return prog;
}

export async function submitAdmissionKnowledge(data, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Admin access required.');
  const doc = await AdmissionKnowledge.create({ ...data, approvedBy: data.isApproved ? actor._id : undefined, approvedAt: data.isApproved ? new Date() : undefined });
  audit({ user: actor }, 'admission.knowledge.submit', { targetType: 'admission-knowledge', targetId: doc._id });
  return doc;
}

export async function listAdmissionKnowledge(query, actor) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 30 });
  const filter = {};
  if (query.institution) filter.institution = query.institution;
  if (actor.role !== 'admin') filter.isApproved = true;
  const [items, total] = await Promise.all([
    AdmissionKnowledge.find(filter).populate('institution', 'name').populate('programme', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AdmissionKnowledge.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function approveAdmissionKnowledge(id, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Admin access required.');
  const doc = await AdmissionKnowledge.findById(id);
  if (!doc) throw ApiError.notFound('Knowledge entry not found.');
  doc.isApproved = true;
  doc.approvedBy = actor._id;
  doc.approvedAt = new Date();
  await doc.save();
  audit({ user: actor }, 'admission.knowledge.approve', { targetType: 'admission-knowledge', targetId: doc._id });
  return doc;
}

export async function admissionChat({ question, institution, preferLLM, user }) {
  // Build knowledge base from approved docs (optionally scoped to institution)
  const filter = { isApproved: true };
  if (institution) filter.institution = institution;
  const kb = await AdmissionKnowledge.find(filter).populate('institution', 'name location').populate('programme', 'name level').lean();

  const studentProfile = {
    education: { qualification: (user.education && user.education.degree) || '' },
  };

  const result = await intelligence.admissionAssistant({
    question,
    knowledgeBase: kb.map((k) => ({
      id: k._id,
      institution: k.institution.name,
      programme: k.programme ? k.programme.name : undefined,
      title: k.title,
      content: k.content,
      source: k.source,
    })),
    studentProfile,
    user,
    preferLLM,
  });

  // Log usage (self-made is free; LLM polish metered inside intelligence.service)
  await AiLog.create({ user: user._id, kind: 'admission', source: result.generatedBy === 'self-made' ? 'library' : 'ai', success: true }).catch(() => {});

  return result;
}

export async function applyToProgramme({ institution, programme, documents }, user) {
  if (user.role !== 'student') throw ApiError.forbidden('Only students can apply.');
  const prog = await Programme.findById(programme);
  if (!prog) throw ApiError.notFound('Programme not found.');
  const inst = await Institution.findById(institution);
  if (!inst) throw ApiError.notFound('Institution not found.');
  const existing = await AdmissionApplication.findOne({ student: user._id, programme });
  if (existing) throw ApiError.conflict('You have already applied to this programme.', 'DUPLICATE_APPLICATION');
  const app = await AdmissionApplication.create({
    student: user._id, institution, programme, documents, status: 'submitted', appliedAt: new Date(),
  });
  audit({ user }, 'admission.apply', { targetType: 'admission-application', targetId: app._id });
  notify([String(inst.createdBy) || 'admin'], { type: 'opportunity', title: 'New admission application', body: `${user.name} applied to ${prog.name} at ${inst.name}.`, link: '/admission/applications' });
  return app;
}

export async function myAdmissionApplications(user) {
  const items = await AdmissionApplication.find({ student: user._id }).populate('institution', 'name location').populate('programme', 'name level').sort({ createdAt: -1 }).lean();
  return items;
}

export async function reviewAdmissionApplication(id, { status, decisionNotes }, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Admin access required.');
  const app = await AdmissionApplication.findById(id).populate('student', 'name email').populate('programme', 'name').populate('institution', 'name');
  if (!app) throw ApiError.notFound('Application not found.');
  app.status = status;
  app.decisionNotes = decisionNotes || '';
  app.decidedAt = new Date();
  await app.save();
  notify([String(app.student._id)], { type: status === 'accepted' ? 'info' : 'warn', title: `Admission ${status}`, body: `Your application to ${app.programme.name} at ${app.institution.name} was ${status}. ${decisionNotes || ''}`, link: '/admission/my-applications' });
  audit({ user: actor }, 'admission.application.review', { targetType: 'admission-application', targetId: app._id });
  return app;
}

export { addAICredits, setUnlimitedAI } from '../../services/intelligence/intelligence.service.js';
