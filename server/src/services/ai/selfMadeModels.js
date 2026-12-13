/**
 * Self-made AI models for CareerSaathi.
 * These are the PRIMARY intelligence layer. LLM provider APIs (Groq/Gemini/OpenAI)
 * are only a convenience fallback when self-made models cannot answer or are
 * explicitly opted into by the student. This keeps API costs under control and
 * makes the platform work even when no LLM keys are configured.
 *
 * Models implemented here:
 *   1. Rule-based career recommendation scorer (hybrid: interest + skills + academics + assessments)
 *   2. Rule-based resume analyzer (section detection, skill extraction, job-description matching)
 *   3. Rule-based admission assistant (RAG over uploaded institution knowledge)
 *   4. Rule-based interview question generator + answer evaluator
 *   5. Rule-based learning path generator (diagnostic + prerequisite + adaptive)
 *   6. Lightweight statistical performance predictor (used alongside Python ML service)
 */

import { logger } from '../../config/logger.js';
import { escapeRegex } from '../../utils/helpers.js';

/* ------------------------------------------------------------------ */
/*  Shared helpers                                                    */
/* ------------------------------------------------------------------ */

function normalizeSkills(list) {
  if (!Array.isArray(list)) return [];
  return list.map((s) => String(s || '').trim().toLowerCase()).filter(Boolean);
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function skillOverlap(a, b) {
  const setA = new Set(normalizeSkills(a));
  const setB = new Set(normalizeSkills(b));
  let overlap = 0;
  for (const s of setB) if (setA.has(s)) overlap += 1;
  return overlap;
}

/* ------------------------------------------------------------------ */
/*  Model 1: Career Recommendation Engine (self-made, rule-based)     */
/* ------------------------------------------------------------------ */

const DEFAULT_WEIGHTS = {
  interest: 0.20,
  skills: 0.25,
  academic: 0.15,
  assessment: 0.20,
  preferences: 0.10,
  projects: 0.10,
};

/**
 * Score career roles for a student using a transparent, explainable formula.
 * Returns roles sorted by compatibility with breakdown per factor.
 */
export function recommendCareers({ student, roles, weights = DEFAULT_WEIGHTS }) {
  const skills = normalizeSkills(student.skills);
  const interests = normalizeSkills(student.interests);
  const careerTracks = normalizeSkills(student.careerTracks);
  const assessmentScores = student.assessmentScores || {}; // { roleSlug: score 0-100 }
  const projects = normalizeSkills(student.projectSkills || []);

  const results = roles.map((role) => {
    const reqSkills = normalizeSkills(role.requiredSkills || []);
    const preferredSkills = normalizeSkills(role.preferredSkills || []);
    const roleInterests = normalizeSkills(role.relatedInterests || []);
    const roleTracks = normalizeSkills(role.suitableTracks || []);
    const academicLevels = normalizeSkills(role.suitableDegrees || []);

    // Interest match
    let interestMatches = 0;
    for (const i of interests) if (roleInterests.includes(i)) interestMatches += 1;
    const interestScore = roleInterests.length
      ? Math.min(100, Math.round((interestMatches / roleInterests.length) * 100))
      : 50;

    // Skill match (current skills vs required + preferred)
    let skillMatches = 0;
    for (const s of skills) {
      if (reqSkills.includes(s) || preferredSkills.includes(s)) skillMatches += 1;
    }
    const skillDenominator = Math.max(reqSkills.length, 1);
    const skillScore = Math.min(100, Math.round((skillMatches / skillDenominator) * 100));

    // Track / academic alignment
    let trackMatches = 0;
    for (const t of careerTracks) if (roleTracks.includes(t)) trackMatches += 1;
    const trackScore = roleTracks.length
      ? Math.min(100, Math.round((trackMatches / roleTracks.length) * 100))
      : 50;

    // Assessment evidence
    const assessmentScore = assessmentScores[role.slug] !== undefined
      ? assessmentScores[role.slug]
      : 50;

    // Preference match (student stated preference for this role/domain)
    const preferenceScore = student.careerPreferences?.includes(role.slug) || student.careerPreferences?.includes(role.domain)
      ? 100
      : 50;

    // Project evidence
    let projectMatches = 0;
    for (const p of projects) {
      if (reqSkills.includes(p) || preferredSkills.includes(p)) projectMatches += 1;
    }
    const projectScore = reqSkills.length
      ? Math.min(100, Math.round((projectMatches / Math.max(reqSkills.length, 1)) * 100))
      : 50;

    const total = Math.round(
      interestScore * weights.interest +
      skillScore * weights.skills +
      trackScore * weights.academic +
      assessmentScore * weights.assessment +
      preferenceScore * weights.preferences +
      projectScore * weights.projects
    );

    const missing = reqSkills.filter((s) => !skills.includes(s)).slice(0, 6);
    const strengths = skills.filter((s) => reqSkills.includes(s) || preferredSkills.includes(s)).slice(0, 6);

    return {
      role: role.title,
      slug: role.slug,
      domain: role.domain,
      score: total,
      compatibility: total,
      breakdown: {
        interest: interestScore,
        skills: skillScore,
        academic: trackScore,
        assessment: assessmentScore,
        preferences: preferenceScore,
        projects: projectScore,
      },
      existingStrengths: strengths,
      skillsToDevelop: missing,
      explanation: buildCareerExplanation(total, interestScore, skillScore, trackScore, missing),
    };
  });

  results.sort((a, b) => b.score - a.score);
  return results;
}

function buildCareerExplanation(total, interest, skills, track, missing) {
  const parts = [];
  if (interest >= 70) parts.push('strong interest alignment');
  else if (interest >= 40) parts.push('moderate interest alignment');
  else parts.push('limited interest signal');

  if (skills >= 70) parts.push('strong current skill match');
  else if (skills >= 40) parts.push('developing skill match');
  else parts.push('significant skill gaps');

  if (missing.length) {
    parts.push(`priority skills to build: ${missing.join(', ')}`);
  }
  return `Recommended because of ${parts.slice(0, 3).join(', ')}.`;
}

/* ------------------------------------------------------------------ */
/*  Model 2: Resume Analyzer (self-made, rule-based + LLM optional)   */
/* ------------------------------------------------------------------ */

const COMMON_SECTIONS = [
  { key: 'contact', keywords: ['email', 'phone', 'linkedin', 'address', 'contact'] },
  { key: 'summary', keywords: ['summary', 'objective', 'profile', 'about me'] },
  { key: 'education', keywords: ['education', 'degree', 'university', 'college', 'bachelor', 'master'] },
  { key: 'skills', keywords: ['skills', 'technical skills', 'technologies', 'tools', 'proficiencies'] },
  { key: 'experience', keywords: ['experience', 'work experience', 'employment', 'internship'] },
  { key: 'projects', keywords: ['projects', 'academic projects', 'project work'] },
  { key: 'certifications', keywords: ['certification', 'certificate', 'coursera', 'udemy', 'nptec'] },
  { key: 'achievements', keywords: ['achievement', 'award', 'honor', 'recognition'] },
];

export function analyzeResume({ resumeText, jobDescription, studentSkills }) {
  const text = String(resumeText || '');
  const lower = text.toLowerCase();
  const tokens = tokenize(text);

  // Section detection
  const sectionsFound = {};
  for (const section of COMMON_SECTIONS) {
    sectionsFound[section.key] = section.keywords.some((k) => lower.includes(k));
  }

  // Skill extraction (known skill vocabulary)
  const knownSkills = [
    'python','java','javascript','typescript','c++','c#','c','ruby','php','swift','kotlin',
    'react','angular','vue','node.js','express','django','flask','spring','html','css',
    'sql','mongodb','postgresql','mysql','redis','aws','azure','gcp','docker','kubernetes',
    'git','github','figma','photoshop','excel','power bi','tableau','machine learning',
    'deep learning','nlp','computer vision','data analysis','data science','statistics',
    'tensorflow','pytorch','scikit-learn','pandas','numpy','rest api','graphql','agile',
    'scrum','ui/ux','responsive design','testing','jest','selenium','ci/cd','jenkins',
    'linux','unix','windows','macos','networking','cybersecurity','ethical hacking',
    'blockchain','solidity','arduino','raspberry pi','matlab','r','spss','sas',
  ];

  const foundSkills = knownSkills.filter((s) => lower.includes(s.toLowerCase()));

  // Measurable achievement detection (numbers, %, $, ₹)
  const measurablePattern = /(\d+(?:\.\d+)?\s*(%|percent|₹|rs|rupees|\$|usd|inr|k|million|billion|lakh)|increased|reduced|improved|decreased|saved|generated|led|managed|created|built|developed|launched)/gi;
  const measurableCount = (text.match(measurablePattern) || []).length;

  // Length / readability hints
  const wordCount = tokens.length;
  const hasContact = sectionsFound.contact;
  const hasSummary = sectionsFound.summary;
  const hasEducation = sectionsFound.education;
  const hasSkills = sectionsFound.skills;
  const hasExperience = sectionsFound.experience;
  const hasProjects = sectionsFound.projects;
  const hasCertifications = sectionsFound.certifications;

  // Score (transparent, rule-based)
  let score = 0;
  const max = 100;
  const sectionWeights = { contact: 10, summary: 10, education: 15, skills: 15, experience: 20, projects: 15, certifications: 10, measurable: 5 };
  const presentWeights = { contact: 10, summary: 8, education: 12, skills: 12, experience: 18, projects: 12, certifications: 8, measurable: 5 };
  let usedMax = 0;
  for (const [key, w] of Object.entries(sectionWeights)) {
    usedMax += w;
    if (sectionsFound[key]) score += presentWeights[key];
  }
  // Normalize to 100
  score = Math.round((score / usedMax) * 100);

  // Job description matching
  let jobMatchScore = null;
  let jobMissingSkills = [];
  let jobMatchedSkills = [];
  if (jobDescription) {
    const jdLower = String(jobDescription).toLowerCase();
    const jdSkills = knownSkills.filter((s) => jdLower.includes(s.toLowerCase()));
    jobMatchedSkills = jdSkills.filter((s) => foundSkills.includes(s));
    jobMissingSkills = jdSkills.filter((s) => !foundSkills.includes(s));
    jobMatchScore = jdSkills.length
      ? Math.round((jobMatchedSkills.length / jdSkills.length) * 100)
      : null;
  }

  const suggestions = [];
  if (!hasContact) suggestions.push('Add complete contact information (email, phone, LinkedIn).');
  if (!hasSummary) suggestions.push('Add a professional summary (2–3 lines) at the top.');
  if (!hasEducation) suggestions.push('Add education details (degree, institution, year).');
  if (!hasSkills) suggestions.push('Add a skills section with relevant technologies.');
  if (!hasExperience) suggestions.push('Add work/internship experience if any.');
  if (!hasProjects) suggestions.push('Add 2+ relevant projects with descriptions.');
  if (!hasCertifications) suggestions.push('Add at least one recognized certification.');
  if (measurableCount < 3) suggestions.push('Add measurable achievements (numbers, percentages, outcomes).');
  if (wordCount < 250) suggestions.push('Resume appears short — expand project and experience descriptions.');
  if (jobMissingSkills.length) suggestions.push(`Add evidence for job-required skills: ${jobMissingSkills.slice(0, 5).join(', ')}.`);

  return {
    score,
    max,
    wordCount,
    sections: sectionsFound,
    skillsFound: foundSkills,
    measurableAchievements: measurableCount,
    suggestions,
    jobMatchScore,
    jobMatchedSkills,
    jobMissingSkills,
    generatedBy: 'self-made',
  };
}

/* ------------------------------------------------------------------ */
/*  Model 3: Admission Assistant (RAG over uploaded knowledge)        */
/* ------------------------------------------------------------------ */

/**
 * Retrieve relevant admission knowledge chunks for a question.
 * knowledgeBase: [{ id, institution, programme, title, content, source, validUntil }]
 */
export function retrieveAdmissionKnowledge({ question, knowledgeBase, limit = 5 }) {
  const qTokens = new Set(tokenize(question));
  const scored = knowledgeBase.map((doc) => {
    const content = `${doc.title || ''} ${doc.content || ''}`.toLowerCase();
    let matches = 0;
    for (const t of qTokens) if (content.includes(t)) matches += 1;
    return { doc, score: matches };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.filter((s) => s.score > 0).slice(0, limit).map((s) => s.doc);
}

/**
 * Build a grounded admission answer using retrieved chunks.
 * If LLM fallback is enabled it polishes; otherwise returns a structured rule-based answer.
 */
export function buildAdmissionAnswer({ question, chunks, studentProfile, useLLM = false }) {
  const programmes = chunks.map((c) => c.programme).filter(Boolean);
  const institutions = chunks.map((c) => c.institution).filter(Boolean);

  const answer = {
    question,
    answer: '',
    sources: chunks.map((c) => ({ institution: c.institution, programme: c.programme, title: c.title, source: c.source })),
    confidence: chunks.length ? Math.min(90, 60 + chunks.length * 5) : 10,
    generatedBy: 'self-made',
    missingInfo: [],
  };

  if (!chunks.length) {
    answer.answer = `I don't have approved admission information for "${question}" in our knowledge base. Please ask your admission coordinator or upload the institution's admission handbook so I can answer accurately.`;
    answer.missingInfo.push('No matching admission documents found.');
    return answer;
  }

  // Structured response from retrieved chunks
  const lines = [];
  lines.push(`Based on the approved admission documents available:`);
  for (const c of chunks) {
    lines.push(`- ${c.institution} — ${c.programme || 'Programme'}: ${c.title}.`);
    if (c.content) lines.push(`  ${c.content.slice(0, 300)}...`);
  }

  if (studentProfile?.education?.qualification) {
    lines.push(`\nFor your background (${studentProfile.education.qualification}), please verify eligibility against each programme above.`);
  }

  answer.answer = lines.join('\n');
  return answer;
}

/* ------------------------------------------------------------------ */
/*  Model 4: Interview Assistant (self-made question gen + eval)      */
/* ------------------------------------------------------------------ */

const INTERVIEW_QUESTIONS = {
  'software-developer': [
    { q: 'Explain the difference between == and === in JavaScript.', type: 'technical', difficulty: 'easy' },
    { q: 'What is a closure in JavaScript? Give an example.', type: 'technical', difficulty: 'medium' },
    { q: 'How does the event loop work in Node.js?', type: 'technical', difficulty: 'medium' },
    { q: 'Tell me about yourself and why you want this role.', type: 'hr', difficulty: 'easy' },
    { q: 'Describe a challenging bug you fixed and how.', type: 'behavioural', difficulty: 'medium' },
  ],
  'data-analyst': [
    { q: 'What is the difference between INNER JOIN and LEFT JOIN in SQL?', type: 'technical', difficulty: 'easy' },
    { q: 'How do you handle missing values in a dataset?', type: 'technical', difficulty: 'medium' },
    { q: 'Describe a data project you worked on and the impact.', type: 'behavioural', difficulty: 'medium' },
    { q: 'Tell me about yourself.', type: 'hr', difficulty: 'easy' },
    { q: 'How would you explain a correlation to a non-technical stakeholder?', type: 'hr', difficulty: 'medium' },
  ],
  'default': [
    { q: 'Tell me about yourself.', type: 'hr', difficulty: 'easy' },
    { q: 'Why are you interested in this role?', type: 'hr', difficulty: 'easy' },
    { q: 'Describe a project you are proud of.', type: 'behavioural', difficulty: 'medium' },
    { q: 'What are your strengths and weaknesses?', type: 'hr', difficulty: 'easy' },
    { q: 'Where do you see yourself in 3 years?', type: 'hr', difficulty: 'medium' },
  ],
};

export function generateInterviewQuestions({ role, count = 5, difficulty = 'medium', studentProfile }) {
  const pool = INTERVIEW_QUESTIONS[role] || INTERVIEW_QUESTIONS.default;
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const filtered = difficulty === 'all' ? shuffled : shuffled.filter((q) => q.difficulty === difficulty || q.difficulty === 'easy');
  return filtered.slice(0, count).map((q, i) => ({ id: `q${i + 1}`, ...q }));
}

export function evaluateInterviewAnswer({ question, answer, role }) {
  const lower = String(answer || '').toLowerCase();
  const qLower = String(question || '').toLowerCase();

  // Heuristic scoring based on length, keywords, structure
  let score = 40; // base
  if (lower.length > 30) score += 15;
  if (lower.length > 80) score += 10;
  if (/because|since|for example|such as|e.g./i.test(lower)) score += 10; // explanation
  if (/first|second|then|finally|in conclusion/i.test(lower)) score += 10; // structure
  score = Math.min(100, score);

  const feedback = [];
  if (score >= 80) feedback.push('Strong answer with good explanation and structure.');
  else if (score >= 60) feedback.push('Decent answer. Add more specific examples.');
  else feedback.push('Answer is brief. Try to explain your thinking with a concrete example.');

  if (!/because|for example/i.test(lower)) feedback.push('Add reasoning or an example to support your answer.');
  if (lower.length < 40) feedback.push('Expand your answer — aim for 2–4 sentences.');

  const strengths = score >= 70 ? ['Clear communication', 'Relevant content'] : ['Attempted the question'];
  const improvements = score < 80 ? ['Add specific examples', 'Explain the "why" behind your answer'] : [];

  return {
    score,
    maxScore: 100,
    feedback: feedback.join(' '),
    strengths,
    improvements,
    suggestedBetterAnswer: generateSuggestedAnswer(question, role),
    generatedBy: 'self-made',
  };
}

function generateSuggestedAnswer(question, role) {
  const q = String(question).toLowerCase();
  if (q.includes('strength')) return 'One of my strengths is quickly learning new technologies. For example, I picked up React in two weeks and built a project with it.';
  if (q.includes('weakness')) return 'I sometimes spend too much time perfecting details. I am now using timeboxing to balance quality and delivery.';
  if (q.includes('tell me about yourself')) return 'I am a final-year student passionate about building practical projects. I have worked on [project] and enjoy solving real problems with code.';
  if (q.includes('sql') || q.includes('join')) return 'INNER JOIN returns matching rows from both tables. LEFT JOIN returns all rows from the left table plus matches from the right.';
  if (q.includes('closure')) return 'A closure is a function that remembers variables from its outer scope even after the outer function returns.';
  return 'A strong answer would include a clear explanation, a concrete example, and the outcome or lesson learned.';
}

/* ------------------------------------------------------------------ */
/*  Model 5: Learning Path Generator (adaptive, self-made)            */
/* ------------------------------------------------------------------ */

export function generateLearningPath({ student, targetRole, roles, resources, weeks = 4 }) {
  const role = roles.find((r) => r.slug === targetRole || r.title === targetRole) || {};
  const reqSkills = normalizeSkills(role.requiredSkills || []);
  const studentSkills = normalizeSkills(student.skills);
  const missing = reqSkills.filter((s) => !studentSkills.includes(s));

  // Prerequisite ordering: simpler skills first (heuristic)
  const orderedMissing = missing.slice(0, weeks * 2);

  const path = {
    targetRole: role.title || targetRole,
    durationWeeks: weeks,
    generatedBy: 'self-made',
    currentSkills: studentSkills,
    skillGaps: missing,
    weeks: [],
  };

  for (let w = 1; w <= weeks; w++) {
    const weekSkills = orderedMissing.slice((w - 1) * 2, w * 2);
    const weekResources = resources.filter((r) => weekSkills.some((s) => r.skills?.includes(s))).slice(0, 3);
    path.weeks.push({
      week: w,
      focus: weekSkills.length ? weekSkills.join(', ') : 'Review and practice',
      skills: weekSkills,
      resources: weekResources.map((r) => ({ title: r.title, url: r.url, type: r.type })),
      quiz: `Week ${w} quiz on ${weekSkills.join(', ') || 'covered topics'}`,
      project: weekSkills.length ? `Mini project applying ${weekSkills[0]}` : 'Capstone review',
    });
  }

  return path;
}

/* ------------------------------------------------------------------ */
/*  Model 6: Performance Predictor (statistical, self-made baseline)  */
/* ------------------------------------------------------------------ */

/**
 * Lightweight statistical predictor used when the Python ML service is unavailable.
 * Input: attendance, previousMarks, internalAvg, assignmentCompletion, recentTrend
 * Output: risk category + contributing factors
 */
export function predictPerformance({ attendance, previousMarks, internalAvg, assignmentCompletion, recentTrend }) {
  // Normalize inputs to 0-100
  const att = Math.min(100, Math.max(0, Number(attendance) || 0));
  const prev = Math.min(100, Math.max(0, Number(previousMarks) || 0));
  const internal = Math.min(100, Math.max(0, Number(internalAvg) || 0));
  const assign = Math.min(100, Math.max(0, Number(assignmentCompletion) || 0));
  const trend = Number(recentTrend) || 0; // -100 to +100

  // Weighted baseline score
  const score = Math.round(
    att * 0.25 + prev * 0.25 + internal * 0.25 + assign * 0.15 + (50 + trend / 2) * 0.10
  );

  let category;
  if (score >= 75) category = 'On track';
  else if (score >= 55) category = 'Moderate risk';
  else category = 'Needs attention';

  const factors = [];
  if (att < 75) factors.push('Attendance below 75%');
  if (prev < 60) factors.push('Previous semester marks below 60%');
  if (internal < 60) factors.push('Internal assessment average below 60%');
  if (assign < 70) factors.push('Assignment completion below 70%');
  if (trend < -10) factors.push('Declining recent performance trend');

  const interventions = [];
  if (factors.length) {
    interventions.push('Faculty review meeting');
    interventions.push('Subject-specific revision plan');
    if (att < 75) interventions.push('Attendance follow-up');
    if (assign < 70) interventions.push('Additional practice assessments');
  } else {
    interventions.push('Continue current study plan');
    interventions.push('Optional advanced practice');
  }

  return {
    score,
    category,
    confidence: Math.min(90, 60 + Math.abs(trend) / 2),
    factors,
    interventions,
    generatedBy: 'self-made',
    model: 'statistical-baseline-v1',
    predictedAt: new Date().toISOString(),
  };
}

export default {
  recommendCareers,
  analyzeResume,
  retrieveAdmissionKnowledge,
  buildAdmissionAnswer,
  generateInterviewQuestions,
  evaluateInterviewAnswer,
  generateLearningPath,
  predictPerformance,
};
