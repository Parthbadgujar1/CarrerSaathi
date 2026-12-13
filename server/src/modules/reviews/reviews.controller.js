import * as s from './reviews.service.js';

export async function list(req, res) {
  const data = await s.listReviews(req.query, req.user);
  res.json({ success: true, data });
}

export async function getOne(req, res) {
  const data = await s.getReview(req.params.id, req.user);
  res.json({ success: true, data });
}

export async function create(req, res) {
  const review = await s.createReview(req.body, req.user);
  res.status(201).json({ success: true, data: review, message: 'Review created.' });
}

export async function update(req, res) {
  const review = await s.updateReview(req.params.id, req.body, req.user);
  res.json({ success: true, data: review, message: 'Review updated.' });
}

export async function remove(req, res) {
  await s.removeReview(req.params.id, req.user);
  res.json({ success: true, message: 'Review deleted.' });
}

export async function mine(req, res) {
  const data = await s.myReviews(req.user);
  res.json({ success: true, data });
}
