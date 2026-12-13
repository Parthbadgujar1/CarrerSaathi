/**
 * Personalized Learning Path Agent.
 * Domain: learning. Specialized in generating adaptive learning sequences
 * from diagnostic results, skill gaps, and prerequisites using self-made
 * prerequisite ordering and weekly target generation.
 */
import { CareerSaathiAgent, AgentShield } from './agentBase.js';
import { generateLearningPath as selfGeneratePath } from '../selfMadeModels.js';

export class LearningAgent extends CareerSaathiAgent {
  constructor() {
    super({ name: 'learning-agent', domain: 'learning', version: '1.0.0' });
  }

  async plan(input, context) {
    return {
      steps: [
        { step: 1, action: 'Map student current skills against target role requirements' },
        { step: 2, action: 'Identify skill gaps and prerequisites' },
        { step: 3, action: 'Order skills by prerequisite dependency (simple heuristic)' },
        { step: 4, action: 'Allocate skills across weekly targets' },
        { step: 5, action: 'Assign learning resources and practice quizzes per week' },
      ],
      inputsUsed: { targetRole: input.targetRole, weeks: input.weeks },
    };
  }

  async execute(input, context, plan) {
    const student = {
      skills: context.user?.skills || [],
      interests: context.user?.interests || [],
      careerTracks: context.user?.careerTracks || [],
      projectSkills: [],
    };

    const roles = input.roles || [];
    const resources = input.resources || [];
    const path = selfGeneratePath({
      student,
      targetRole: input.targetRole,
      roles,
      resources,
      weeks: input.weeks || 4,
    });

    return {
      ...path,
      plan,
      generatedBy: 'self-made',
      disclaimer: 'The path adapts as you complete assessments; regenerate when goals change.',
    };
  }
}

export default new LearningAgent();
