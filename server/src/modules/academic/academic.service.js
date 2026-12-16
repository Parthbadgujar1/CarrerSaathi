import {
  Institution, Department, AcademicTerm, Subject, AcademicProfile,
  AcademicRecord, AttendanceRecord, Assignment, AssignmentSubmission, User,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { intelligence } from '../../services/intelligence/intelligence.service.js';
import { audit } from '../../services/audit.service.js';
import { menteeIds } from '../../utils/access.js';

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
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  audit({ user }, 'academic.profile.upsert', { targetType: 'academic-profile', targetId: profile._id });
  return profile;
}

export async function createAcademicRecord(data, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Faculty/admin access required.');
  const record = await AcademicRecord.findOneAndUpdate(
    { student: data.student, subject: data.subject, term: data.term },
    { $set: data },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  audit({ user: actor }, 'academic.record.create', { targetType: 'academic-record', targetId: record._id });
  return record;
}

export async function createAttendance(data, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Faculty/admin access required.');
  const att = await AttendanceRecord.findOneAndUpdate(
    { student: data.student, subject: data.subject, term: data.term },
    { $set: { ...data, percentage: data.totalClasses ? Math.round((data.attendedClasses / data.totalClasses) * 100) : 0 } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
  audit({ user: actor }, 'academic.attendance.create', { targetType: 'attendance-record', targetId: att._id });
  return att;
}

/** Students the actor may see: admins → all students; mentors → their active mentees; everyone else → none. */
async function managedStudentIds(actor) {
  if (actor.role === 'admin') return null; // null = no restriction
  if (actor.role === 'mentor') return menteeIds(actor._id);
  throw ApiError.forbidden('Only mentors and admins can use student management.');
}

/** Latest academic signals (attendance %, average marks) for a set of students. */
async function academicSignals(ids) {
  const [att, marks, profiles] = await Promise.all([
    AttendanceRecord.aggregate([{ $match: { student: { $in: ids } } }, { $group: { _id: '$student', pct: { $avg: '$percentage' } } }]),
    AcademicRecord.aggregate([{ $match: { student: { $in: ids } } }, { $group: { _id: '$student', marks: { $avg: '$totalMarks' } } }]),
    AcademicProfile.find({ student: { $in: ids } }).populate('department', 'name').select('student semester course department studentId').lean(),
  ]);
  const a = new Map(att.map((x) => [String(x._id), Math.round(x.pct)]));
  const m = new Map(marks.map((x) => [String(x._id), Math.round(x.marks)]));
  const pr = new Map(profiles.map((x) => [String(x.student), x]));
  return { a, m, pr };
}

export async function studentManagement({ query, actor }) {
  const scopeIds = await managedStudentIds(actor);
  const filter = { role: 'student', status: 'active' };
  if (scopeIds) filter._id = { $in: scopeIds };
  const students = await User.find(filter).select('name email avatar education.college education.degree').limit(500).lean();
  const { a, m, pr } = await academicSignals(students.map((u) => u._id));
  const rows = students.map((u) => {
    const profile = pr.get(String(u._id));
    const attendance = a.get(String(u._id)) ?? null;
    const marks = m.get(String(u._id)) ?? null;
    return {
      id: u._id, name: u.name, email: u.email, department: profile?.department?.name || u.education?.degree || '',
      semester: profile?.semester ?? null, attendancePercentage: attendance, latestMarks: marks,
      risk: (attendance != null && attendance < 75) || (marks != null && marks < 60) ? 'at-risk' : 'ok',
    };
  });
  const q = String(query || '').toLowerCase();
  let results = rows;
  if (/attendance|drop/.test(q)) results = results.filter((r) => r.attendancePercentage != null && r.attendancePercentage < 75);
  if (/at-risk|at risk|support|struggl/.test(q)) results = results.filter((r) => r.risk === 'at-risk');
  const dept = /(computer science|cse|mechanical|civil|electrical|electronics|commerce|management)/.exec(q)?.[1];
  if (dept) results = results.filter((r) => `${r.department}`.toLowerCase().includes(dept === 'cse' ? 'computer' : dept));
  return {
    query,
    results: results.slice(0, 100),
    summary: `Found ${results.length} student(s) matching your question among ${rows.length} you are allowed to see.`,
    generatedBy: 'self-made',
  };
}

export async function listStudentsForFaculty(query, actor) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50 });
  const scopeIds = await managedStudentIds(actor);
  const filter = { role: 'student' };
  if (scopeIds) filter._id = { $in: scopeIds };
  const [items, total] = await Promise.all([
    User.find(filter).select('name email role education avatar createdAt').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getDashboardStats(actor) {
  const scopeIds = await managedStudentIds(actor);
  const [students, departments, terms] = await Promise.all([
    User.countDocuments({ role: 'student', ...(scopeIds ? { _id: { $in: scopeIds } } : {}) }),
    Department.countDocuments({}),
    AcademicTerm.countDocuments({}),
  ]);
  return { students, departments, terms };
}

/** A student's own read-only academic summary: profile + per-subject attendance and marks (maintained by the institution). */
export async function mySummary(user) {
  const [profile, attendance, records] = await Promise.all([
    AcademicProfile.findOne({ student: user._id }).populate('department', 'name code').populate('institution', 'name').lean(),
    AttendanceRecord.find({ student: user._id }).populate('subject', 'name code').lean(),
    AcademicRecord.find({ student: user._id }).populate('subject', 'name code').lean(),
  ]);
  const bySubject = new Map();
  for (const a of attendance) bySubject.set(String(a.subject?._id), { subject: a.subject?.name, code: a.subject?.code, attendance: a.percentage });
  for (const r of records) bySubject.set(String(r.subject?._id), { ...(bySubject.get(String(r.subject?._id)) || { subject: r.subject?.name, code: r.subject?.code }), internal: r.internalMarks, total: r.totalMarks, grade: r.grade });
  const rows = [...bySubject.values()];
  const avg = (k) => { const v = rows.map((r) => r[k]).filter((x) => typeof x === 'number'); return v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : null; };
  return { profile, subjects: rows, averages: { attendance: avg('attendance'), internal: avg('internal'), total: avg('total') } };
}
