export { CareerAgent } from './careerAgent.js';
export { ResumeAgent } from './resumeAgent.js';
export { InterviewAgent } from './interviewAgent.js';
export { AdmissionAgent } from './admissionAgent.js';
export { LearningAgent } from './learningAgent.js';
export { PerformanceAgent } from './performanceAgent.js';
export { StudentManagementAgent } from './studentManagementAgent.js';

import { CareerAgent as C } from './careerAgent.js';
import { ResumeAgent as R } from './resumeAgent.js';
import { InterviewAgent as I } from './interviewAgent.js';
import { AdmissionAgent as A } from './admissionAgent.js';
import { LearningAgent as L } from './learningAgent.js';
import { PerformanceAgent as P } from './performanceAgent.js';
import { StudentManagementAgent as S } from './studentManagementAgent.js';

export const defaultAgents = {
  career: new C(),
  resume: new R(),
  interview: new I(),
  admission: new A(),
  learning: new L(),
  performance: new P(),
  'student-management': new S(),
};
