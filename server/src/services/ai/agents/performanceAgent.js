/**
 * Performance Prediction Agent.
 * Domain: performance. Specialized in predicting academic risk category
 * from tabular student features using a self-made statistical baseline
 * (with Python ML service preferred when available).
 */
import { CareerSaathiAgent, AgentShield } from './agentBase.js';
import { predictPerformance as selfPredictPerformance } from '../selfMadeModels.js';

export class PerformanceAgent extends CareerSaathiAgent {
  constructor() {
    super({ name: 'performance-agent', domain: 'performance', version: '1.0.0' });
  }

  async plan(input, context) {
    return {
      steps: [
        { step: 1, action: 'Gather latest academic indicators (attendance, marks, internal avg, assignments)' },
        { step: 2, action: 'Compute weighted baseline score (attendance 25%, previous marks 25%, internal 25%, assignments 15%, trend 10%)' },
        { step: 3, action: 'Classify into on-track / moderate-risk / needs-attention' },
        { step: 4, action: 'Identify contributing factors and recommend interventions' },
      ],
      inputsUsed: {
        attendance: input.attendance,
        previousMarks: input.previousMarks,
        internalAvg: input.internalAvg,
        assignmentCompletion: input.assignmentCompletion,
        recentTrend: input.recentTrend,
      },
    };
  }

  async execute(input, context, plan) {
    const prediction = selfPredictPerformance({
      attendance: input.attendance,
      previousMarks: input.previousMarks,
      internalAvg: input.internalAvg,
      assignmentCompletion: input.assignmentCompletion,
      recentTrend: input.recentTrend,
    });

    return {
      ...prediction,
      plan,
      generatedBy: 'self-made',
      disclaimer: 'Prediction supports faculty intervention; it never automatically decides academic outcomes.',
    };
  }
}

export default new PerformanceAgent();
