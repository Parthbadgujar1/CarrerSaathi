import * as s from './academic.service.js';

export async function listDepartments(req, res) {
  const data = await s.listDepartments(req.query, req.user);
  res.json({ success: true, data });
}
export async function createDepartment(req, res) {
  const data = await s.createDepartment(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Department created.' });
}
export async function listTerms(req, res) {
  const data = await s.listTerms(req.query, req.user);
  res.json({ success: true, data });
}
export async function createTerm(req, res) {
  const data = await s.createTerm(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Term created.' });
}
export async function listSubjects(req, res) {
  const data = await s.listSubjects(req.query, req.user);
  res.json({ success: true, data });
}
export async function createSubject(req, res) {
  const data = await s.createSubject(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Subject created.' });
}
export async function getAcademicProfile(req, res) {
  const data = await s.getAcademicProfile(req.user);
  res.json({ success: true, data });
}
export async function upsertAcademicProfile(req, res) {
  const data = await s.upsertAcademicProfile(req.body, req.user);
  res.json({ success: true, data, message: 'Academic profile saved.' });
}
export async function createAcademicRecord(req, res) {
  const data = await s.createAcademicRecord(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Academic record saved.' });
}
export async function createAttendance(req, res) {
  const data = await s.createAttendance(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Attendance saved.' });
}
export async function studentManagement(req, res) {
  const data = await s.studentManagement({ query: req.body.query, actor: req.user });
  res.json({ success: true, data });
}
export async function listStudentsForFaculty(req, res) {
  const data = await s.listStudentsForFaculty(req.query, req.user);
  res.json({ success: true, data });
}
export async function mySummary(req, res) {
  res.json({ success: true, data: await s.mySummary(req.user) });
}
export async function getDashboardStats(req, res) {
  const data = await s.getDashboardStats(req.user);
  res.json({ success: true, data });
}
