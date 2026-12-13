/**
 * AI Admission Assistant Agent.
 * Domain: admission. Specialized in RAG-based admission guidance over
 * approved institution knowledge chunks with source citations. Falls back
 * to rule-based answers; LLM polish is optional and metered.
 */
import { CareerSaathiAgent, AgentShield } from './agentBase.js';
import {
  retrieveAdmissionKnowledge,
  buildAdmissionAnswer,
} from '../selfMadeModels.js';

export class AdmissionAgent extends CareerSaathiAgent {
  constructor() {
    super({ name: 'admission-agent', domain: 'admission', version: '1.0.0' });
  }

  async plan(input, context) {
    return {
      steps: [
        { step: 1, action: 'Retrieve approved admission knowledge chunks matching the question' },
        { step: 2, action: 'Ground the answer in retrieved chunks with source citations' },
        { step: 3, action: 'Flag any missing or outdated information honestly' },
        { step: 4, action: 'Optionally polish with LLM (metered, optional)' },
      ],
      inputsUsed: { institution: input.institution, questionLength: String(input.question || '').length },
    };
  }

  async execute(input, context, plan) {
    const knowledgeBase = input.knowledgeBase || [];
    const chunks = retrieveAdmissionKnowledge({ question: input.question, knowledgeBase, limit: 5 });

    const studentProfile = {
      education: { qualification: (context.user?.education?.degree) || '' },
    };

    const answer = buildAdmissionAnswer({
      question: input.question,
      chunks,
      studentProfile,
      useLLM: false,
    });

    return {
      answer,
      chunksRetrieved: chunks.length,
      plan,
      generatedBy: 'self-made',
      disclaimer: 'Answers are grounded in uploaded approved admission documents only.',
    };
  }
}

export default new AdmissionAgent();
