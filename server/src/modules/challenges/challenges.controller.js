import * as s from './challenges.service.js';

export async function list(req, res) {
  const data = await s.listChallenges(req.query, req.user);
  res.json({ success: true, data });
}

export async function getOne(req, res) {
  const data = await s.getChallenge(req.params.id, req.user);
  res.json({ success: true, data });
}

export async function create(req, res) {
  const challenge = await s.createChallenge(req.body, req.user);
  res.status(201).json({ success: true, data: challenge, message: 'Challenge published.' });
}

export async function update(req, res) {
  const challenge = await s.updateChallenge(req.params.id, req.body, req.user);
  res.json({ success: true, data: challenge, message: 'Challenge updated.' });
}

export async function remove(req, res) {
  await s.removeChallenge(req.params.id, req.user);
  res.json({ success: true, message: 'Challenge deleted.' });
}

export async function apply(req, res) {
  const application = await s.applyToChallenge(req.params.id, req.body, req.user);
  res.status(201).json({ success: true, data: application, message: 'Application submitted.' });
}

export async function listApplications(req, res) {
  const data = await s.listApplications(req.params.id, req.query, req.user);
  res.json({ success: true, data });
}

export async function reviewApplication(req, res) {
  const data = await s.reviewApplication(req.params.id, req.body, req.user);
  res.json({ success: true, data, message: `Application ${data.status}.` });
}

export async function withdraw(req, res) {
  const data = await s.withdrawApplication(req.params.id, req.user);
  res.json({ success: true, data, message: 'Application withdrawn.' });
}

export async function myApplications(req, res) {
  const data = await s.myApplications(req.user);
  res.json({ success: true, data });
}

export async function stats(req, res) {
  const data = await s.getChallengeStats(req.params.id);
  res.json({ success: true, data });
}
