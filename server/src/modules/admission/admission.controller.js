import * as s from './admission.service.js';

export async function listInstitutions(req, res) {
  const data = await s.listInstitutions(req.query);
  res.json({ success: true, data });
}
export async function getInstitution(req, res) {
  const data = await s.getInstitution(req.params.id);
  res.json({ success: true, data });
}
export async function createInstitution(req, res) {
  const data = await s.createInstitution(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Institution created.' });
}
export async function listProgrammes(req, res) {
  const data = await s.listProgrammes(req.query);
  res.json({ success: true, data });
}
export async function createProgramme(req, res) {
  const data = await s.createProgramme(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Programme created.' });
}
export async function submitKnowledge(req, res) {
  const data = await s.submitAdmissionKnowledge(req.body, req.user);
  res.status(201).json({ success: true, data, message: 'Admission knowledge submitted.' });
}
export async function listKnowledge(req, res) {
  const data = await s.listAdmissionKnowledge(req.query, req.user);
  res.json({ success: true, data });
}
export async function approveKnowledge(req, res) {
  const data = await s.approveAdmissionKnowledge(req.params.id, req.user);
  res.json({ success: true, data, message: 'Knowledge approved.' });
}
export async function admissionChat(req, res) {
  const data = await s.admissionChat({ question: req.body.question, institution: req.body.institution, preferLLM: req.body.preferLLM, user: req.user });
  res.json({ success: true, data });
}
export async function apply(req, res) {
  const data = await s.applyToProgramme({ institution: req.body.institution, programme: req.body.programme, documents: req.body.documents }, req.user);
  res.status(201).json({ success: true, data, message: 'Application submitted.' });
}
export async function myApplications(req, res) {
  const data = await s.myAdmissionApplications(req.user);
  res.json({ success: true, data });
}
export async function reviewApplication(req, res) {
  const data = await s.reviewAdmissionApplication(req.params.id, { status: req.body.status, decisionNotes: req.body.decisionNotes }, req.user);
  res.json({ success: true, data, message: `Application ${data.status}.` });
}
