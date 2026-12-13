/**
 * Interview Preparation Agent.
 * Domain: interview. Specialized in generating role-specific interview
 * questions and evaluating student answers with structured feedback.
 */
import { CareerSaathiAgent, AgentShield } from './agentBase.js';
import {
  generateInterviewQuestions as selfGenerateQuestions,
  evaluateInterviewAnswer as selfEvaluateAnswer,
} from '../selfMadeModels.js';

export class InterviewAgent extends CareerSaathiAgent {
  constructor() {
    super({ name: 'interview-agent', domain: 'interview', version: '1.0.0' });
  }

  async plan(input, context) {
    const mode = input.mode || 'generate';
    return {
      steps: mode === 'generate'
        ? [
            { step: 1, action: 'Select role-specific question pool' },
            { step: 2, action: 'Filter by difficulty and interview type' },
            { step: 3, action: 'Generate and order questions' },
          ]
        : [
            { step: 1, action: 'Analyze student answer against question' },
            { step: 2, action: 'Score relevance, technical correctness, clarity, structure' },
            { step: 3, action: 'Identify strengths and improvements' },
            { step: 4, action: 'Provide a suggested better answer' },
          ],
      inputsUsed: { role: input.role, mode, difficulty: input.difficulty },
    };
  }

  async execute(input, context, plan) {
    if (input.mode === 'evaluate') {
      const evalResult = selfEvaluateAnswer({
        question: input.question,
        answer: input.answer,
        role: input.role || 'default',
      });
      return { evaluation: evalResult, plan, generatedBy: 'self-made' };
    }

    const questions = selfGenerateQuestions({
      role: input.role || 'default',
      count: input.count || 5,
      difficulty: input.difficulty || 'medium',
      studentProfile: context.user || {},
    });
    return { questions, plan, generatedBy: 'self-made' };
  }
}

export default new InterviewAgent();
