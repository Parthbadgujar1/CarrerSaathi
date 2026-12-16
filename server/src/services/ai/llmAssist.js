import { runCompletion } from './ai.service.js';
import { getAIQuota } from './aiQuota.service.js';
import { getSettings } from '../settings.service.js';
import { AiLog } from '../../models/index.js';
import { logger } from '../../config/logger.js';

/**
 * Optional LLM polish on top of a self-made, already-correct result.
 *  - respects the admin "AI enabled" switch and the per-user daily quota
 *  - uses the same key pool / provider fallback as every other AI feature
 *  - records ONE usage entry only when a real provider answered
 *  - never throws: on any problem the caller simply keeps its self-made result
 */
export async function llmAssist(user, { kind, system, prompt, json = false, maxTokens = 500, validate }) {
  try {
    const settings = await getSettings();
    if (!settings.aiEnabled) return null;
    const quota = await getAIQuota(user);
    if (!quota.canUse) return null;
    const { output, provider, latencyMs } = await runCompletion({
      system,
      messages: [{ role: 'user', content: prompt }],
      json,
      maxTokens,
      temperature: 0.3,
      validate,
    });
    AiLog.create({ user: user._id, kind, source: 'ai', provider, success: true, latencyMs }).catch(() => {});
    return { output, provider };
  } catch (err) {
    logger.warn('LLM assist skipped', { kind, message: err.message });
    return null;
  }
}
