/**
 * Career Recommendation Agent.
 * Domain: career. Specialized in explainable career recommendations using
 * the self-made hybrid scorer (interest + skills + academics + assessments +
 * preferences + projects).
 */
import { CareerSaathiAgent, AgentShield } from './agentBase.js';
import { recommendCareers as selfRecommendCareers } from '../selfMadeModels.js';

export class CareerAgent extends CareerSaathiAgent {
  constructor() {
    super({ name: 'career-agent', domain: 'career', version: '1.0.0' });
  }

  async plan(input, context) {
    const student = context.user || {};
    const roles = input.roles || [];
    return {
      steps: [
        { step: 1, action: 'Aggregate student profile (skills, interests, tracks, assessments)' },
        { step: 2, action: 'Score each career role using hybrid self-made model' },
        { step: 3, action: 'Identify skill gaps and existing strengths per role' },
        { step: 4, action: 'Rank and explain top recommendations' },
      ],
      inputsUsed: { studentId: student._id, roleCount: roles.length },
    };
  }

  async execute(input, context, plan) {
    const student = context.user || {};
    const roles = input.roles || [];
    const weights = input.weights;

    const recommendations = selfRecommendCareers({ student, roles, weights });

    return {
      recommendations,
      totalRolesScored: roles.length,
      plan,
      generatedBy: 'self-made',
      disclaimer: 'Recommendations are guidance only, not a definitive employability measure.',
    };
  }
}

export default new CareerAgent();
