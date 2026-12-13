import * as s from './learning.service.js';

export async function generate(req, res) {
  const data = await s.generatePath(req.body, req.user);
  res.json({ success: true, data });
}
export async function list(req, res) {
  const data = await s.listPaths(req.query, req.user);
  res.json({ success: true, data });
}
export async function getOne(req, res) {
  const data = await s.getPath(req.params.id, req.user);
  res.json({ success: true, data });
}
export async function createResource(req, res) {
  const data = await s.createResource(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Resource created.' });
}
export async function listResources(req, res) {
  const data = await s.listResources(req.query);
  res.json({ success: true, data });
}
export async function logActivity(req, res) {
  const data = await s.logActivity(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Activity logged.' });
}
export async function listActivities(req, res) {
  const data = await s.listActivities(req.query, req.user);
  res.json({ success: true, data });
}
