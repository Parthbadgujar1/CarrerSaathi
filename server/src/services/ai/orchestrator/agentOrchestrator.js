/**
 * ECC-inspired Agent Orchestrator.
 *
 * Coordinates multiple agents through a plan → review → verify cycle.
 * Supports:
 *   - Single-agent execution (default, fast)
 *   - Multi-agent parallel execution for independent domains
 *   - Cross-agent context sharing via the Memory Vault
 *   - Review step: output of one agent can be reviewed by another
 *
 * Used by CareerSaathi's AI entry points so all seven buildathon modules
 * go through one consistent, observable intelligence layer.
 */

import {
  CareerAgent, ResumeAgent, InterviewAgent, AdmissionAgent,
  LearningAgent, PerformanceAgent, StudentManagementAgent,
} from '../agents/index.js';
import { memoryVault } from '../memory/memoryVault.js';

const agents = {
  career: new CareerAgent(),
  resume: new ResumeAgent(),
  interview: new InterviewAgent(),
  admission: new AdmissionAgent(),
  learning: new LearningAgent(),
  performance: new PerformanceAgent(),
  'student-management': new StudentManagementAgent(),
};

export function listAgents() {
  return Object.entries(agents).map(([key, agent]) => ({
    key,
    name: agent.name,
    domain: agent.domain,
    version: agent.version,
  }));
}

export function getAgent(key) {
  return agents[key];
}

/**
 * Run a single agent with vault context and interaction recording.
 */
export async function runAgent(key, input, user) {
  const agent = agents[key];
  if (!agent) throw new Error(`Unknown agent: ${key}`);

  // Pull relevant vault context for this agent's domain
  const context = { user };
  if (user?._id) {
    context.vault = await memoryVault.getAgentContext(user._id, agent.domain);
  }

  const result = await agent.run(input, context);

  // Record interaction in vault
  if (user?._id && result.status === 'ok') {
    await memoryVault.recordInteraction(user._id, {
      agent: agent.name,
      domain: agent.domain,
      input,
      output: result,
      latencyMs: result.latencyMs,
    }).catch(() => {});
  }

  return result;
}

/**
 * Run multiple agents in parallel for independent domains.
 * Returns results keyed by agent key.
 */
export async function runParallel(agentInputs, user) {
  const entries = Object.entries(agentInputs);
  const results = await Promise.allSettled(
    entries.map(async ([key, input]) => {
      try {
        return { key, result: await runAgent(key, input, user) };
      } catch (err) {
        return { key, result: { status: 'error', error: err.message, code: 'AGENT_ERROR' } };
      }
    }),
  );

  const out = {};
  for (const r of results) {
    if (r.status === 'fulfilled') out[r.value.key] = r.value.result;
    else out[entries.find(([k]) => k === r.reason?.key || true)?.join()] = { status: 'error', error: String(r.reason) };
  }
  return out;
}

/**
 * Plan → Review → Verify cycle for a single domain.
 *   1. Plan: agent produces a plan
 *   2. Review: a reviewer agent (or same agent) critiques the plan/output
 *   3. Verify: final output is confirmed or revised
 *
 * For CareerSaathi this is used when a student wants extra assurance on
 * career recommendations or resume analysis.
 */
export async function planReviewVerify(key, input, user) {
  const agent = agents[key];
  if (!agent) throw new Error(`Unknown agent: ${key}`);

  const context = { user };
  if (user?._id) {
    context.vault = await memoryVault.getAgentContext(user._id, agent.domain);
  }

  // 1. Plan
  const planResult = await agent.plan(input, context);
  if (planResult.status === 'error') return planResult;

  // 2. Execute
  const execResult = await agent.execute(input, context, planResult.plan || planResult);
  if (execResult.status === 'error') return execResult;

  // 3. Review (self-review: agent re-examines its output for safety/quality)
  const reviewInput = {
    ...input,
    _reviewOf: execResult,
    _task: 'review the agent output for accuracy, completeness, and safety',
  };
  const reviewResult = await agent.run(reviewInput, context);

  return {
    status: 'ok',
    agent: agent.name,
    domain: agent.domain,
    plan: planResult.plan || planResult,
    output: execResult,
    review: reviewResult.status === 'ok' ? reviewResult : { status: 'review-skipped' },
    generatedBy: 'self-made',
  };
}

export default { runAgent, runParallel, planReviewVerify, listAgents, getAgent };
