import * as s from './industry-pulse.service.js';

export async function list(req, res) {
  const data = await s.listIndustryUpdates(req.query, req.user);
  res.json({ success: true, data });
}

export async function getOne(req, res) {
  const data = await s.getIndustryUpdate(req.params.slug, req.user);
  res.json({ success: true, data });
}

export async function create(req, res) {
  const update = await s.createIndustryUpdate(req.body, req.user);
  res.status(201).json({ success: true, data: update, message: 'Industry update created.' });
}

export async function update(req, res) {
  const update = await s.updateIndustryUpdate(req.params.slug, req.body, req.user);
  res.json({ success: true, data: update, message: 'Industry update updated.' });
}

export async function remove(req, res) {
  await s.removeIndustryUpdate(req.params.slug, req.user);
  res.json({ success: true, message: 'Industry update deleted.' });
}

export async function moderate(req, res) {
  const data = await s.moderateIndustryUpdate(req.params.slug, req.body, req.user);
  res.json({ success: true, data, message: `Industry update ${data.status}.` });
}

export async function forModeration(req, res) {
  const data = await s.listForModeration(req.query, req.user);
  res.json({ success: true, data });
}

export async function featured(req, res) {
  const limit = Number.parseInt(req.query.limit, 10) || 6;
  const data = await s.featuredIndustryUpdates(limit);
  res.json({ success: true, data });
}
