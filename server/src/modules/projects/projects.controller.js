import * as s from './projects.service.js';

export async function list(req, res) {
  const data = await s.listProjects(req.query, req.user);
  res.json({ success: true, data });
}

export async function getOne(req, res) {
  const data = await s.getProject(req.params.id, req.user);
  res.json({ success: true, data });
}

export async function create(req, res) {
  const project = await s.createProject(req.params.challengeId, req.body, req.user);
  res.status(201).json({ success: true, data: project, message: 'Project created.' });
}

export async function update(req, res) {
  const project = await s.updateProject(req.params.id, req.body, req.user);
  res.json({ success: true, data: project, message: 'Project updated.' });
}

export async function remove(req, res) {
  await s.removeProject(req.params.id, req.user);
  res.json({ success: true, message: 'Project deleted.' });
}

export async function createMilestone(req, res) {
  const milestone = await s.createMilestone(req.params.id, req.body, req.user);
  res.status(201).json({ success: true, data: milestone, message: 'Milestone added.' });
}

export async function updateMilestone(req, res) {
  const milestone = await s.updateMilestone(req.params.milestoneId, req.body, req.user);
  res.json({ success: true, data: milestone, message: 'Milestone updated.' });
}

export async function listMilestones(req, res) {
  const data = await s.listMilestones(req.params.id, req.user);
  res.json({ success: true, data });
}

export async function stats(req, res) {
  const data = await s.getProjectStats(req.params.id, req.user);
  res.json({ success: true, data });
}
