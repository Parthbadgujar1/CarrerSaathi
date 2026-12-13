import * as s from './organizations.service.js';
import { ApiError } from '../../utils/ApiError.js';

export async function list(req, res) {
  const data = await s.listOrganizations(req.query, req.user);
  res.json({ success: true, data });
}

export async function getOne(req, res) {
  const data = await s.getOrganization(req.params.id, req.user);
  res.json({ success: true, data });
}

export async function create(req, res) {
  const org = await s.createOrganization(req.body, req.user);
  res.status(201).json({ success: true, data: org, message: 'Organization registered.' });
}

export async function update(req, res) {
  const org = await s.updateOrganization(req.params.id, req.body, req.user);
  res.json({ success: true, data: org, message: 'Organization updated.' });
}

export async function remove(req, res) {
  await s.removeOrganization(req.params.id, req.user);
  res.json({ success: true, message: 'Organization deleted.' });
}

export async function listMembers(req, res) {
  const data = await s.listMembers(req.params.id, req.query);
  res.json({ success: true, data });
}

export async function addMember(req, res) {
  const doc = await s.addMember(req.params.id, req.body, req.user);
  res.status(201).json({ success: true, data: doc, message: 'Member added.' });
}

export async function updateMember(req, res) {
  const doc = await s.updateMember(req.params.id, req.params.userId, req.body, req.user);
  res.json({ success: true, data: doc, message: 'Member updated.' });
}

export async function removeMember(req, res) {
  await s.removeMember(req.params.id, req.params.userId, req.user);
  res.json({ success: true, message: 'Member removed.' });
}

export async function submitVerification(req, res) {
  const doc = await s.submitVerification(req.params.id, req.body, req.user);
  res.status(201).json({ success: true, data: doc, message: 'Verification documents submitted.' });
}

export async function listVerificationRequests(req, res) {
  const data = await s.listVerificationRequests(req.query, req.user);
  res.json({ success: true, data });
}

export async function reviewVerification(req, res) {
  const result = await s.reviewVerification(req.params.id, req.body, req.user);
  res.json({ success: true, data: result, message: `Verification ${result.verification.status}.` });
}

export async function getStats(req, res) {
  const data = await s.getOrganizationStats(req.params.id);
  res.json({ success: true, data });
}

export async function search(req, res) {
  const data = await s.searchOrganizations(req.query.q, Number.parseInt(req.query.limit, 10) || 10);
  res.json({ success: true, data });
}
