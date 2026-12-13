import * as s from './ai-agents.service.js';

export async function list(req, res) {
  const data = await s.getAgents();
  res.json({ success: true, data });
}

export async function run(req, res) {
  const data = await s.runSingle(req.body, req.user);
  const statusCode = data.status === 'blocked' ? 403 : data.status === 'error' ? 400 : 200;
  res.status(statusCode).json({ success: data.status === 'ok', data });
}

export async function runParallel(req, res) {
  const data = await s.runMultiple(req.body, req.user);
  res.json({ success: true, data });
}

export async function getInfo(req, res) {
  try {
    const data = await s.getAgentInfo(req.params.agent);
    res.json({ success: true, data });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
}
