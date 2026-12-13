import * as s from './submissions.service.js';

export async function list(req, res) {
  const data = await s.listSubmissions(req.query, req.user);
  res.json({ success: true, data });
}

export async function getOne(req, res) {
  const data = await s.getSubmission(req.params.id, req.user);
  res.json({ success: true, data });
}

export async function create(req, res) {
  const submission = await s.createSubmission(req.body, req.user);
  res.status(201).json({ success: true, data: submission, message: 'Submission created.' });
}

export async function update(req, res) {
  const submission = await s.updateSubmission(req.params.id, req.body, req.user);
  res.json({ success: true, data: submission, message: 'Submission updated.' });
}

export async function remove(req, res) {
  await s.removeSubmission(req.params.id, req.user);
  res.json({ success: true, message: 'Submission deleted.' });
}

export async function review(req, res) {
  const submission = await s.reviewSubmission(req.params.id, req.body, req.user);
  res.json({ success: true, data: submission, message: `Submission ${submission.status}.` });
}

export async function mine(req, res) {
  const data = await s.mySubmissions(req.user);
  res.json({ success: true, data });
}
