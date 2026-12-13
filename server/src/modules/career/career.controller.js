import * as s from './career.service.js';

export async function listRoles(req, res) {
  const data = await s.listRoles(req.query);
  res.json({ success: true, data });
}
export async function createRole(req, res) {
  const data = await s.createRole(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Career role created.' });
}
export async function recommend(req, res) {
  const data = await s.recommendCareers({ body: req.body, actor: req.user });
  res.json({ success: true, data });
}
export async function listRecommendations(req, res) {
  const data = await s.listRecommendations(req.query, req.user);
  res.json({ success: true, data });
}
export async function assessSkill(req, res) {
  const data = await s.assessSkill(req.body, req.user);
  res.json({ success: true, data, message: 'Skill assessed.' });
}
export async function listSkillAssessments(req, res) {
  const data = await s.listSkillAssessments(req.user);
  res.json({ success: true, data });
}
