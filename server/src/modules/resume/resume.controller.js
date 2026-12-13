import * as s from './resume.service.js';

export async function upload(req, res) {
  const data = await s.uploadResume(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Resume uploaded.' });
}
export async function listDocuments(req, res) {
  const data = await s.listResumeDocuments(req.user);
  res.json({ success: true, data });
}
export async function analyze(req, res) {
  const data = await s.analyzeResumeIntelligence(req.body, req.user);
  res.json({ success: true, data });
}
export async function listAnalyses(req, res) {
  const data = await s.listAnalyses(req.query, req.user);
  res.json({ success: true, data });
}
export async function getAnalysis(req, res) {
  const data = await s.getAnalysis(req.params.id, req.user);
  res.json({ success: true, data });
}
