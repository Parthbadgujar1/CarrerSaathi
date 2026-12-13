import * as s from './portfolios.service.js';

export async function list(req, res) {
  const data = await s.listPortfolios(req.query, req.user);
  res.json({ success: true, data });
}

export async function getOne(req, res) {
  const data = await s.getPortfolio(req.params.id, req.user);
  res.json({ success: true, data });
}

export async function create(req, res) {
  const portfolio = await s.createPortfolio(req.body, req.user);
  res.status(201).json({ success: true, data: portfolio, message: 'Portfolio entry created.' });
}

export async function update(req, res) {
  const portfolio = await s.updatePortfolio(req.params.id, req.body, req.user);
  res.json({ success: true, data: portfolio, message: 'Portfolio entry updated.' });
}

export async function remove(req, res) {
  await s.removePortfolio(req.params.id, req.user);
  res.json({ success: true, message: 'Portfolio entry deleted.' });
}

export async function mine(req, res) {
  const data = await s.getMyPortfolio(req.user);
  res.json({ success: true, data });
}

export async function publicForUser(req, res) {
  const data = await s.getPublicPortfolio(req.params.userId, req.user);
  res.json({ success: true, data });
}

// ------ Skill evidence ------
export async function listSkillEvidence(req, res) {
  const data = await s.listSkillEvidence(req.query, req.user);
  res.json({ success: true, data });
}

export async function createSkillEvidence(req, res) {
  const evidence = await s.createSkillEvidence(req.body, req.user);
  res.status(201).json({ success: true, data: evidence, message: 'Skill evidence added.' });
}

export async function updateSkillEvidence(req, res) {
  const evidence = await s.updateSkillEvidence(req.params.id, req.body, req.user);
  res.json({ success: true, data: evidence, message: 'Skill evidence updated.' });
}

export async function removeSkillEvidence(req, res) {
  await s.removeSkillEvidence(req.params.id, req.user);
  res.json({ success: true, message: 'Skill evidence deleted.' });
}

export async function verifySkillEvidence(req, res) {
  const evidence = await s.verifySkillEvidence(req.params.id, req.body, req.user);
  res.json({ success: true, data: evidence, message: `Skill evidence ${evidence.verified ? 'verified' : 'unverified'}.` });
}
