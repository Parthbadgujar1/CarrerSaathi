/**
 * ECC-inspired Memory Vault.
 *
 * Persistent student context vault that carries relevant state across AI
 * agent sessions. Inspired by ECC's "unified memory vault (ecc memory)".
 *
 * Stores per-student: skills assessed, career interests, learning paths,
 * interview sessions, resume analyses, performance predictions, and
 * conversation summaries. Agents read/write here so context accumulates.
 */

import { User } from '../../../models/index.js';

const VAULT_KEY = 'csAiVault';

/**
 * Get the full AI vault for a student (lazy-initialized on the user doc).
 */
export async function getVault(userId) {
  const user = await User.findById(userId).select('csAiVault').lean();
  if (!user) return null;
  return user.csAiVault || {};
}

/**
 * Merge new context into the student's AI vault. Never overwrites existing
 * keys unless explicitly provided (immutable-merge semantics).
 */
export async function updateVault(userId, patch) {
  const current = (await getVault(userId)) || {};
  const next = { ...current, ...patch };
  await User.updateOne({ _id: userId }, { $set: { csAiVault: next } });
  return next;
}

/**
 * Record a specific agent interaction in the vault history.
 */
export async function recordInteraction(userId, { agent, domain, input, output, latencyMs }) {
  const current = (await getVault(userId)) || {};
  const history = current.interactionHistory || [];
  history.push({
    agent,
    domain,
    input,
    output,
    latencyMs,
    at: new Date().toISOString(),
  });
  // Keep last 100 interactions
  const trimmed = history.slice(-100);
  await User.updateOne(
    { _id: userId },
    { $set: { 'csAiVault.interactionHistory': trimmed } },
  );
  return trimmed;
}

/**
 * Get a focused context summary for an agent (relevant slice of vault).
 */
export async function getAgentContext(userId, domain) {
  const vault = (await getVault(userId)) || {};
  const context = {
    skills: vault.skills || [],
    interests: vault.interests || [],
    careerTracks: vault.careerTracks || [],
    recentInteractions: (vault.interactionHistory || [])
      .filter((h) => !domain || h.domain === domain)
      .slice(-10),
  };
  if (domain === 'career') context.careerRecommendations = vault.careerRecommendations;
  if (domain === 'resume') context.resumeAnalyses = vault.resumeAnalyses;
  if (domain === 'learning') context.learningPaths = vault.learningPaths;
  if (domain === 'performance') context.performancePredictions = vault.performancePredictions;
  if (domain === 'interview') context.interviewSessions = vault.interviewSessions;
  return context;
}

export const memoryVault = { getVault, updateVault, recordInteraction, getAgentContext };
export default memoryVault;
