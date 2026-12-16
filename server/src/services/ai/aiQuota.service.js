/**
 * AI quota for the self-made + LLM modules.
 *
 * There is ONE quota: the one the rest of the platform uses (admin-configurable limits in Settings, counted from
 * AiLog entries with source "ai"). This file used to keep its own hard-coded counter on a User field that was not in
 * the schema, so nothing was ever counted and nothing was ever limited. It now simply delegates.
 *
 * Self-made models are unlimited and never reach this file; only real LLM-provider calls are metered.
 */
import { User } from '../../models/index.js';
import { getQuota } from './ai.service.js';
import { addDays, startOfDay } from '../../utils/helpers.js';

const isUnlimited = (user) => {
  const q = user?.aiQuota;
  return Boolean(q?.unlimited && (!q.unlimitedUntil || new Date(q.unlimitedUntil) > new Date()));
};

export function getQuotaWindow() {
  return startOfDay(); // midnight IST
}

export async function getAIQuota(user) {
  const q = await getQuota(user);
  const unlimited = isUnlimited(user);
  return {
    limit: unlimited ? null : q.limit,
    used: q.used,
    remaining: unlimited ? null : q.remaining,
    resetAt: addDays(getQuotaWindow(), 1),
    unlimited,
    canUse: Boolean(q.enabled) && (unlimited || q.remaining > 0),
  };
}

/** Counting happens when the call is logged (AiLog, source "ai"); nothing else to record here. */
export async function consumeAIQuota(user) {
  const quota = await getAIQuota(user);
  return quota.canUse
    ? { allowed: true, used: quota.used + 1, limit: quota.limit }
    : { allowed: false, reason: 'DAILY_QUOTA_EXCEEDED', resetAt: quota.resetAt, used: quota.used, limit: quota.limit };
}

export async function addAICredits(userId, credits) {
  const user = await User.findByIdAndUpdate(userId, { $inc: { 'aiQuota.credits': credits } }, { returnDocument: 'after' }).select('aiQuota').lean();
  if (!user) throw new Error('User not found');
  return user.aiQuota;
}

export async function setUnlimitedAI(userId, _actor, until = null) {
  const user = await User.findByIdAndUpdate(userId, { $set: { 'aiQuota.unlimited': true, 'aiQuota.unlimitedUntil': until } }, { returnDocument: 'after' }).select('aiQuota').lean();
  if (!user) throw new Error('User not found');
  return user.aiQuota;
}
