/**
 * Resume Analyzer Agent.
 * Domain: resume. Specialized in parsing resume text, section detection,
 * skill extraction, measurable-achievement detection, and job-description
 * matching using self-made rules (LLM polish optional + metered).
 */
import { CareerSaathiAgent, AgentShield } from './agentBase.js';
import { analyzeResume as selfAnalyzeResume } from '../selfMadeModels.js';

export class ResumeAgent extends CareerSaathiAgent {
  constructor() {
    super({ name: 'resume-agent', domain: 'resume', version: '1.0.0' });
  }

  async plan(input, context) {
    return {
      steps: [
        { step: 1, action: 'Extract and normalize resume text' },
        { step: 2, action: 'Detect sections (contact, summary, education, skills, experience, projects, certifications)' },
        { step: 3, action: 'Extract known skills and measurable achievements' },
        { step: 4, action: 'If job description provided, compute skill match and gaps' },
        { step: 5, action: 'Generate structured improvement suggestions' },
      ],
      inputsUsed: { hasJobDescription: Boolean(input.jobDescription), hasSkills: Boolean(input.studentSkills) },
    };
  }

  async execute(input, context, plan) {
    const result = selfAnalyzeResume({
      resumeText: input.resumeText,
      jobDescription: input.jobDescription,
      studentSkills: input.studentSkills || [],
    });

    return {
      ...result,
      plan,
      generatedBy: 'self-made',
      disclaimer: 'This is CareerSaathi\u2019s own transparent evaluation, not an official ATS score.',
    };
  }
}

export default new ResumeAgent();
