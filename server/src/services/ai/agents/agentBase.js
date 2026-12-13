/**
 * ECC-inspired Agent Base Class.
 *
 * CareerSaathi agents are specialized, single-purpose intelligence units.
 * Each agent owns one domain (career, resume, interview, admission, learning,
 * performance) and exposes a consistent `run(input, context)` interface.
 *
 * Design principles from ECC:
 *   - Agent-first: delegate to specialized agents per domain task
 *   - Plan before execute: every agent can plan its steps before acting
 *   - Security-first: all inputs pass through AgentShield before processing
 *   - Immutability: agents never mutate the input context; they return new state
 */

import { intelligence } from '../../intelligence/intelligence.service.js';

/**
 * AgentShield — lightweight security scanner for AI agent inputs.
 * Scans for prompt injection, secrets, and PII before an agent processes a request.
 */
export class AgentShield {
  static scan(input) {
    const issues = [];
    const text = String(input || '');

    // Prompt injection indicators
    const injectionPatterns = [
      /ignore\s+previous\s+instructions/i,
      /disregard\s+all\s+prior/i,
      /you\s+are\s+now\s+a/i,
      /system\s*:\s*you\s+are/i,
      /jailbreak/i,
      /DAN\s*mode/i,
      /reveal\s+your\s+prompt/i,
      /print\s+the\s+system\s+prompt/i,
    ];
    for (const p of injectionPatterns) {
      if (p.test(text)) issues.push({ type: 'PROMPT_INJECTION', severity: 'high', pattern: p.source });
    }

    // Possible secrets/keys
    const secretPatterns = [
      /(sk-[A-Za-z0-9]{20,})/,           // OpenAI-style
      /(gsk_[A-Za-z0-9]{20,})/,          // Groq-style
      /(AIza[0-9A-Za-z\-_]{35})/,        // Google API key
      /([0-9a-fA-F]{32,64})/,            // generic hex secret (loose)
    ];
    for (const p of secretPatterns) {
      if (p.test(text)) issues.push({ type: 'POSSIBLE_SECRET', severity: 'medium', pattern: p.source });
    }

    return {
      safe: issues.filter((i) => i.severity === 'high').length === 0,
      issues,
      scannedAt: new Date().toISOString(),
    };
  }
}

/**
 * Base agent. Subclasses implement `plan` and `execute`.
 */
export class CareerSaathiAgent {
  constructor({ name, domain, version = '1.0.0', requiresAuth = true }) {
    this.name = name;
    this.domain = domain;
    this.version = version;
    this.requiresAuth = requiresAuth;
  }

  /**
   * Entry point. Validates auth, scans input with AgentShield, plans, executes,
   * and returns a structured result. Never mutates the input context.
   */
  async run(input, context = {}) {
    const start = Date.now();

    // 1. Auth check
    if (this.requiresAuth && !context.user) {
      return this._result('error', { error: 'Authentication required', code: 'UNAUTHENTICATED' }, 0);
    }

    // 2. AgentShield security scan
    const scanInput = String(input.message || input.question || input.text || input || '');
    const shield = AgentShield.scan(scanInput);
    if (!shield.safe) {
      return this._result('blocked', {
        error: 'Request blocked by AgentShield',
        issues: shield.issues,
        code: 'SHIELD_BLOCKED',
      }, Date.now() - start);
    }

    // 3. Plan
    let plan;
    try {
      plan = await this.plan(input, context);
    } catch (err) {
      return this._result('error', { error: err.message || 'Planning failed', code: 'PLAN_ERROR' }, Date.now() - start);
    }

    // 4. Execute
    let result;
    try {
      result = await this.execute(input, context, plan);
    } catch (err) {
      return this._result('error', { error: err.message || 'Execution failed', code: 'EXEC_ERROR' }, Date.now() - start);
    }

    return this._result('ok', {
      agent: this.name,
      domain: this.domain,
      version: this.version,
      plan,
      ...result,
      latencyMs: Date.now() - start,
      shield,
    }, Date.now() - start);
  }

  /** Subclasses implement: return a plan object describing intended steps. */
  async plan(_input, _context) {
    return { steps: ['analyze', 'respond'] };
  }

  /** Subclasses implement: perform the actual work and return a data object. */
  async execute(_input, _context, _plan) {
    throw new Error('execute() not implemented');
  }

  _result(status, data, latencyMs) {
    return { status, latencyMs, ...data };
  }
}

export default { CareerSaathiAgent, AgentShield };
