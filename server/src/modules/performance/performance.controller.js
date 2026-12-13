import * as s from './performance.service.js';

export async function predict(req, res) {
  const data = await s.predictPerformance({ body: req.body, actor: req.user });
  res.json({ success: true, data });
}
export async function list(req, res) {
  const data = await s.listPredictions(req.query, req.user);
  res.json({ success: true, data });
}
export async function myLatest(req, res) {
  const data = await s.getMyLatestPrediction(req.user);
  res.json({ success: true, data });
}
