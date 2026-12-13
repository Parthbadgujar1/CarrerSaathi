/**
 * AI usage quota management.
 *
 * Free tier: 15 AI chats per 24-hour rolling window per student.
 * After the limit:
 *   - Pay for more usage (top-up), OR
 *   - Wait until the 24-hour window resets.
 *
 * This keeps LLM API costs under control. Self-made AI models (see selfMadeModels.js)
 * are the first priority and are unlimited; LLM-provider calls are metered.
 */

import { User } from '../../models/index.js';
import { logger } from '../../config/logger.js';
import { dayKey, startOfDay, addDays } from '../../utils/helpers.js';

const FREE_DAILY_LIMIT = 15;

/**
 * Get the start of the current 24-hour window (IST).
 */
export function getQuotaWindow() {
  return startOfDay(); // Asia/Kolkata via helpers
}

/**
 * Check remaining AI quota for a user.
 * Returns { limit, used, remaining, resetAt, unlimited: boolean }
 */
export async function getAIQuota(user) {
  const now = new Date();
  const windowStart = getQuotaWindow();
  const resetAt = addDays(windowStart, 1);

  // Premium/unlimited users (paid) — check a flag on user
  const isUnlimited = Boolean(user?.aiQuota?.unlimited);

  let used = 0;
  if (!isUnlimited) {
    const count = await countAIUsageSince(user._id, windowStart);
    used = count;
  }

  const remaining = isUnlimited ? null : Math.max(0, FREE_DAILY_LIMIT - used);

  return {
    limit: isUnlimited ? null : FREE_DAILY_LIMIT,
    used,
    remaining,
    resetAt,
    unlimited: isUnlimited,
    canUse: isUnlimited || remaining > 0,
  };
}

/**
 * Record one AI usage (LLM-provider call). Returns false if quota exceeded.
 * Self-made model calls do NOT consume quota — only metered LLM calls do.
 */
export async function consumeAIQuota(user, { provider, model, kind, success, latencyMs, error }) {
  const quota = await getAIQuota(user);
  if (!quota.canUse) {
    return { allowed: false, reason: 'DAILY_QUOTA_EXCEEDED', resetAt: quota.resetAt, used: quota.used, limit: quota.limit };
  }

  // Increment usage counter on the user (simple approach, stored in user.aiQuota)
  const todayKey = dayKey();
  const current = user.aiQuota || {};
  const daily = current.daily || {};
  daily[todayKey] = (daily[todayKey] || 0) + 1;

  await User.updateOne(
    { _id: user._id },
    { $set: { 'aiQuota.daily': daily, 'aiQuota.updatedAt': new Date() } },
  );

  // Also log detailed AI usage
  await logAIUsage(user._id, { provider, model, kind, success, latencyMs, error });

  return { allowed: true, used: daily[todayKey], limit: quota.limit };
}

/**
 * Top-up / purchase more AI credits (adds to a credit balance).
 * admin or payment webhook sets this.
 */
export async function addAICredits(userId, credits, actor) {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');
  const current = user.aiQuota || {};
  current.credits = (current.credits || 0) + credits;
  current.updatedAt = new Date();
  await User.updateOne({ _id: userId }, { $set: { aiQuota: current } });
  return current;
}

/**
 * Grant unlimited AI access (paid plan).
 */
export async function setUnlimitedAI(userId, actor, until = null) {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');
  const current = user.aiQuota || {};
  current.unlimited = true;
  current.unlimitedUntil = until;
  current.updatedAt = new Date();
  await User.updateOne({ _id: userId }, { $set: { aiQuota: current } });
  return current;
}

/* ------------------------------------------------------------------ */
/*  Internal                                                          */
/* ------------------------------------------------------------------ */

async function countAIUsageSince(userId, since) {
  // Try reading from the user's daily counter first (fast)
  const user = await User.findById(userId).select('aiQuota').lean();
  const todayKey = dayKey(since);
  const daily = user?.aiQuota?.daily || {};
  return daily[todayKey] || 0;
}

async function logAIUsage(userId, data) {
  // Best-effort; stored as a lightweight record. We can reuse AiLog if imported here,
  // but to avoid circular deps we keep a minimal counter on the user document.
  // Detailed logs are written to the AI log collection by the AI service layer.
  return null;
}
