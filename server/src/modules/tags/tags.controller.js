import * as s from './tags.service.js';

export async function list(req, res) {
  const data = await s.listTags(req.query, req.user);
  res.json({ success: true, data });
}

export async function getOne(req, res) {
  const data = await s.getTag(req.params.slug, req.user);
  res.json({ success: true, data });
}

export async function create(req, res) {
  const tag = await s.createTag(req.body, req.user);
  res.status(201).json({ success: true, data: tag, message: 'Tag created.' });
}

export async function update(req, res) {
  const tag = await s.updateTag(req.params.slug, req.body, req.user);
  res.json({ success: true, data: tag, message: 'Tag updated.' });
}

export async function remove(req, res) {
  await s.removeTag(req.params.slug, req.user);
  res.json({ success: true, message: 'Tag deleted.' });
}

export async function merge(req, res) {
  const data = await s.mergeTag(req.params.slug, req.body, req.user);
  res.json({ success: true, data, message: 'Tags merged.' });
}

export async function search(req, res) {
  const data = await s.searchTags(req.query.q, Number.parseInt(req.query.limit, 10) || 20);
  res.json({ success: true, data });
}
