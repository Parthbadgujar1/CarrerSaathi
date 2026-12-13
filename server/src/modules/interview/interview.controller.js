import * as s from './interview.service.js';

export async function createSession(req, res) {
  const data = await s.createSession(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Interview session started.' });
}
export async function generateQuestions(req, res) {
  const data = await s.generateQuestions(req.body, req.user);
  res.json({ success: true, data });
}
export async function listSessions(req, res) {
  const data = await s.listSessions(req.query, req.user);
  res.json({ success: true, data });
}
export async function getSession(req, res) {
  const data = await s.getSession(req.params.id, req.user);
  res.json({ success: true, data });
}
export async function submitResponse(req, res) {
  const data = await s.submitResponse(req.body, req.user);
  res.json({ success: true, data });
}
export async function completeSession(req, res) {
  const data = await s.completeSession(req.params.id, req.user);
  res.json({ success: true, data });
}
export async function listReports(req, res) {
  const data = await s.listReports(req.query, req.user);
  res.json({ success: true, data });
}
