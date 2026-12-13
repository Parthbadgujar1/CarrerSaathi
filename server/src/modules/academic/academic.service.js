import {
  Institution, Department, AcademicTerm, Subject, AcademicProfile,
  AcademicRecord, AttendanceRecord, Assignment, AssignmentSubmission, User,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { intelligence } from '../../services/intelligence/intelligence.service.js';
import { audit } from '../../services/audit.service.js';

export async function listDepartments(query, actor) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50 });
  const filter = {};
  if (actor.role !== 'admin' && actor.institution) filter.institution = actor.institution;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: rx }, { code: rx }];
  }
  const [items, total] = await Promise.all([
    Department.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
    Department.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function createDepartment(data, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Admin access required.');
  const dept = await Department.create({ ...data, institution: actor.institution });
  audit({ user: actor }, 'academic.department.create', { targetType: 'department', targetId: dept._id });
  return dept;
}

export async function listTerms(query, actor) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = {};
  if (actor.role !== 'admin' && actor.institution) filter.institution = actor.institution;
  if (query.department) filter.department = query.department;
  const [items, total] = await Promise.all([
    AcademicTerm.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AcademicTerm.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function createTerm(data, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Admin access required.');
  const term = await AcademicTerm.create({ ...data, institution: actor.institution });
  audit({ user: actor }, 'academic.term.create', { targetType: 'academic-term', targetId: term._id });
  return term;
}

export async function listSubjects(query, actor) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50 });
  const filter = {};
  if (query.department) filter.department = query.department;
  if (query.term) filter.term = query.term;
  const [items, total] = await Promise.all([
    Subject.find(filter).sort({ code: 1 }).skip(skip).limit(limit).lean(),
    Subject.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function createSubject(data, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Admin access required.');
  const subject = await Subject.create(data);
  audit({ user: actor }, 'academic.subject.create', { targetType: 'subject', targetId: subject._id });
  return subject;
}

export async function getAcademicProfile(user) {
  const profile = await AcademicProfile.findOne({ student: user._id }).populate('institution department').lean();
  if (!profile) throw ApiError.notFound('Academic profile not found. Please contact your institution admin.');
  return profile;
}

export async function upsertAcademicProfile(data, user) {
  if (user.role !== 'student') throw ApiError.forbidden('Only students can manage academic profile.');
  const profile = await AcademicProfile.findOneAndUpdate(
    { student: user._id },
    { $set: { ...data, student: user._id } },
    { upsert: true, new: true, runValidators: true },
  );
  audit({ user }, 'academic.profile.upsert', { targetType: 'academic-profile', targetId: profile._id });
  return profile;
}

export async function createAcademicRecord(data, actor) {
  if (actor.role !== 'admin' && actor.role !== 'faculty') throw ApiError.forbidden('Faculty/admin access required.');
  const record = await AcademicRecord.findOneAndUpdate(
    { student: data.student, subject: data.subject, term: data.term },
    { $set: data },
    { upsert: true, new: true, runValidators: true },
  );
  audit({ user: actor }, 'academic.record.create', { targetType: 'academic-record', targetId: record._id });
  return record;
}

export async function createAttendance(data, actor) {
  if (actor.role !== 'admin' && actor.role !== 'faculty') throw ApiError.forbidden('Faculty/admin access required.');
  const att = await AttendanceRecord.findOneAndUpdate(
    { student: data.student, subject: data.subject, term: data.term },
    { $set: { ...data, percentage: data.totalClasses ? Math.round((data.attendedClasses / data.totalClasses) * 100) : 0 } },
    { upsert: true, new: true, runValidators: true },
  );
  audit({ user: actor }, 'academic.attendance.create', { targetType: 'attendance-record', targetId: att._id });
  return att;
}

export async function studentManagement({ query, actor }) {
  return intelligence.studentManagementQuery({ query, actor, Institution, Student: User });
}

export async function listStudentsForFaculty(query, actor) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50 });
  const filter = { role: 'student' };
  if (actor.institution) filter.institution = actor.institution;
  if (query.department) filter.department = query.department;
  if (query.atRisk === 'true') {
    // at-risk computed from latest attendance/marks — fetch and filter in JS for simplicity
  }
  const [items, total] = await Promise.all([
    User.find(filter).select('name email role education avatar createdAt').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getDashboardStats(actor) {
  const filter = actor.role !== 'admin' && actor.institution ? { institution: actor.institution } : {};
  const [students, departments, terms] = await Promise.all([
    User.countDocuments({ role: 'student', ...filter }),
    Department.countDocuments(filter),
    AcademicTerm.countDocuments(filter),
  ]);
  return { students, departments, terms };
}
