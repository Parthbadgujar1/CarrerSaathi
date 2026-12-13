import {
  runAgent, runParallel, planReviewVerify, listAgents, getAgent,
} from '../../services/ai/orchestrator/agentOrchestrator.js';

export async function getAgents() {
  return listAgents();
}

export async function runSingle({ agent, input, mode }, user) {
  if (mode === 'review') {
    return planReviewVerify(agent, input, user);
  }
  return runAgent(agent, input, user);
}

export async function runMultiple({ inputs }, user) {
  return runParallel(inputs, user);
}

export async function getAgentInfo(agent) {
  const a = getAgent(agent);
  if (!a) throw new Error(`Unknown agent: ${agent}`);
  return { key: agent, name: a.name, domain: a.domain, version: a.version };
}
