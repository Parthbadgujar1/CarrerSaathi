/**
 * Smart Student Management Agent.
 * Domain: student-management. Specialized in natural-language queries over
 * authorized student records with institution-level data isolation.
 */
import { CareerSaathiAgent, AgentShield } from './agentBase.js';

export class StudentManagementAgent extends CareerSaathiAgent {
  constructor() {
    super({ name: 'student-management-agent', domain: 'student-management', version: '1.0.0' });
  }

  async plan(input, context) {
    const q = String(input.query || '').toLowerCase();
    const steps = [
      { step: 1, action: 'Resolve institution context from actor (data isolation)' },
      { step: 2, action: 'Fetch authorized student records only' },
    ];
    if (q.includes('attendance') || q.includes('drop') || q.includes('at-risk')) {
      steps.push({ step: 3, action: 'Filter for attendance < 75% or marks < 60%' });
    }
    if (q.includes('computer science') || q.includes('cse')) {
      steps.push({ step: 4, action: 'Filter by Computer Science department' });
    }
    steps.push({ step: steps.length + 1, action: 'Summarize results with risk flags' });
    return { steps, inputsUsed: { query: input.query, actorRole: context.user?.role } };
  }

  async execute(input, context, plan) {
    const { query, actor } = input;
    const isAdmin = actor.role === 'admin';
    // Context provides Institution and Student models via the service layer
    const { Institution, Student: User } = input.models || {};

    let students = [];
    if (isAdmin) {
      students = await User.find({ role: 'student' }).populate('user', 'name email avatar role').lean();
    } else if (actor.institution) {
      students = await User.find({ role: 'student', institution: actor.institution })
        .populate('user', 'name email avatar role').lean();
    } else {
      throw new Error('Institution context required for student management queries.');
    }

    let results = students;
    const q = String(query || '').toLowerCase();
    if (q.includes('attendance') || q.includes('drop') || q.includes('at-risk') || q.includes('support')) {
      results = students.filter((s) => {
        const att = s.attendancePercentage != null ? s.attendancePercentage : 100;
        const marks = s.latestMarks != null ? s.latestMarks : 100;
        return att < 75 || marks < 60;
      });
    }
    if (q.includes('computer science') || q.includes('cse')) {
      results = results.filter((s) =>
        String(s.department || '').toLowerCase().includes('computer') || String(s.department || '').includes('cse')
      );
    }

    return {
      query,
      results: results.map((s) => ({
        id: s._id,
        name: s.user?.name || s.name,
        email: s.user?.email || s.email,
        department: s.department,
        semester: s.semester,
        attendancePercentage: s.attendancePercentage,
        latestMarks: s.latestMarks,
        risk: (s.attendancePercentage || 100) < 75 || (s.latestMarks || 100) < 60 ? 'at-risk' : 'ok',
      })),
      totalAuthorized: students.length,
      matched: results.length,
      summary: `Found ${results.length} student record(s) matching your query among ${students.length} authorized record(s).`,
      plan,
      generatedBy: 'self-made',
    };
  }
}

export default new StudentManagementAgent();
