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

import { bm25Rank, tfidfCosine, terms } from './textSimilarity.js';
import { INTERVIEW_BANK, interviewFamily, findQuestion } from './interviewBank.js';

const SKILL_ALIASES = {
  js: 'javascript', 'java script': 'javascript', ts: 'typescript', reactjs: 'react', 'react.js': 'react', node: 'node.js', nodejs: 'node.js', 'node js': 'node.js',
  py: 'python', ml: 'machine learning', dl: 'deep learning', ai: 'ai', 'ms excel': 'excel', 'microsoft excel': 'excel', powerbi: 'power bi', 'power-bi': 'power bi',
  postgres: 'postgresql', mongo: 'mongodb', k8s: 'kubernetes', 'rest apis': 'rest api', restapi: 'rest api', 'c plus plus': 'c++', cpp: 'c++', dsa: 'data structures',
  'ui/ux': 'figma', gcp: 'google cloud', 'github actions': 'ci/cd', cicd: 'ci/cd', 'html5': 'html', 'css3': 'css',
};
const canonical = (s) => {
  const k = String(s || '').trim().toLowerCase();
  return SKILL_ALIASES[k] || k;
};


const SKILL_ALT = {
  javascript: ['js'], 'node.js': ['nodejs', 'node'], react: ['reactjs', 'react.js'], 'machine learning': ['ml'], postgresql: ['postgres'], mongodb: ['mongo'],
  kubernetes: ['k8s'], 'ci/cd': ['cicd', 'github actions'], 'rest api': ['rest apis', 'restful', 'rest'], 'power bi': ['powerbi'], python: ['py'], 'deep learning': ['dl'],
};
const escapeRe = (x) => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** Whole-word skill detection ("java" must not match "javascript"; "c" / "r" only count when listed on their own). */
function hasSkill(lowerText, skill) {
  if (skill === 'c' || skill === 'r') {
    const tokens = lowerText.split(/[,;:|\n•·\/()]+/).map((t) => t.trim());
    return tokens.includes(skill) || new RegExp(`\\b${skill}\\s+(programming|language)\\b`).test(lowerText);
  }
  return [skill, ...(SKILL_ALT[skill] || [])].some((n) => new RegExp(`(^|[^a-z0-9+#])${escapeRe(n)}($|[^a-z0-9+#])`).test(lowerText));
}

function normalizeSkills(list) {
  if (!Array.isArray(list)) return [];
  return list.map(canonical).filter(Boolean);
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

  const foundSkills = knownSkills.filter((s) => hasSkill(lower, s));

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
    const jdSkills = knownSkills.filter((s) => hasSkill(jdLower, s));
    jobMatchedSkills = jdSkills.filter((s) => foundSkills.includes(s));
    jobMissingSkills = jdSkills.filter((s) => !foundSkills.includes(s));
    const coverage = jdSkills.length ? jobMatchedSkills.length / jdSkills.length : null;
    const similarity = tfidfCosine(text, String(jobDescription)); // wording overlap beyond the fixed skill list
    // Hybrid: 65 % required-skill coverage + 35 % TF-IDF similarity (falls back to similarity alone if no known skills are named).
    jobMatchScore = coverage === null ? Math.round(Math.min(1, similarity * 2) * 100) : Math.round((0.65 * coverage + 0.35 * Math.min(1, similarity * 2)) * 100);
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
  const texts = knowledgeBase.map((d) => `${d.title || ''} ${d.title || ''} ${d.programme || ''} ${d.institution || ''} ${d.content || ''}`); // title counted twice = boosted
  const ranked = bm25Rank(question, texts);
  if (!ranked.length) return [];
  const top = ranked[0].score;
  // keep results that are reasonably close to the best one (drops weak, coincidental matches)
  return ranked.filter((r) => r.score >= top * 0.2).slice(0, limit).map((r) => ({ ...knowledgeBase[r.index], relevance: Number((r.score / top).toFixed(2)), rawScore: Number(r.score.toFixed(2)) }));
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
    // Confidence comes from retrieval strength (BM25 score of the best passage), not from how many passages matched.
    confidence: chunks.length ? Math.min(92, Math.round(35 + Math.min(chunks[0].rawScore ?? 4, 12) * 4.5)) : 10,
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
    lines.push(`• ${c.title} (${c.institution})`);
    if (c.content) lines.push(`  ${c.content.length > 320 ? `${c.content.slice(0, 320).replace(/\s+\S*$/, '')}…` : c.content}`);
  }

  if (studentProfile?.education?.qualification) {
    lines.push(`\nFor your background (${studentProfile.education.qualification}), please confirm eligibility with the admissions office before applying.`);
  }

  answer.answer = lines.join('\n');
  return answer;
}

/* ------------------------------------------------------------------ */
/*  Model 4: Interview Assistant (self-made question gen + eval)      */
/* ------------------------------------------------------------------ */

export function generateInterviewQuestions({ role, count = 5, difficulty = 'medium' }) {
  const family = interviewFamily(role);
  const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
  const fits = (q) => difficulty === 'all' || q.difficulty === difficulty || q.difficulty === 'easy' || (difficulty === 'hard' && q.difficulty === 'medium');
  // ~2/3 role-specific questions, the rest general HR / behavioural, so every session feels like a real interview
  const roleQs = family === 'default' ? [] : shuffle(INTERVIEW_BANK[family].filter(fits));
  const general = shuffle(INTERVIEW_BANK.default.filter(fits));
  const nRole = family === 'default' ? 0 : Math.min(roleQs.length, Math.ceil(count * 0.67));
  const picked = [...roleQs.slice(0, nRole), ...general.slice(0, count - nRole)];
  const fill = shuffle([...roleQs, ...general]).filter((q) => !picked.includes(q));
  while (picked.length < count && fill.length) picked.push(fill.shift());
  return picked.slice(0, count).map(({ q, type, difficulty: d }, i) => ({ id: `q${i + 1}`, q, type, difficulty: d }));
}

const FILLER = /\b(um+|uh+|basically|actually|you know|kind of|sort of|like i said)\b/g;
const ACTION = /\b(i (built|led|created|designed|developed|fixed|implemented|analy[sz]ed|improved|reduced|increased|organi[sz]ed|solved|launched|decided|learned|tested))\b/;

/**
 * Rubric-based answer evaluation (0-100):
 *   relevance 40  key points of a good answer covered (+ similarity to a model answer)
 *   structure 25  explanation + example for technical answers; situation→action→result (STAR) for behavioural ones
 *   specificity 20  numbers, outcomes, named tools — concrete rather than vague
 *   depth 15  enough substance without rambling
 * Every sub-score drives a specific feedback sentence, so the student learns *what* to change.
 */
export function evaluateInterviewAnswer({ question, answer, role }) {
  const text = String(answer || '').trim();
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/).filter(Boolean);
  const item = findQuestion(question);
  const type = item?.type || 'technical';

  if (words.length < 3) {
    return { score: 5, maxScore: 100, feedback: 'No real answer was given. Even a short attempt helps — start with one clear sentence, then add a reason or an example.', strengths: [], improvements: ['Write at least 3–4 sentences', 'Start with a direct one-line answer'], suggestedBetterAnswer: item?.ideal || generateSuggestedAnswer(question, role), breakdown: { relevance: 0, structure: 0, specificity: 0, depth: 0 }, generatedBy: 'self-made' };
  }

  // relevance (0-40)
  let coverage = 0.5, missing = [];
  if (item?.keywords?.length) {
    const answerTerms = terms(lower);
    // a key point counts when the word (or a stem of it, e.g. fail/failure/failed) appears in the answer
    const hit = item.keywords.filter((k) => lower.includes(k.toLowerCase()) || answerTerms.some((t) => k.length >= 5 && t.length >= 4 && (t.startsWith(k.slice(0, 4).toLowerCase()) || k.toLowerCase().startsWith(t.slice(0, 4)))));
    coverage = hit.length / item.keywords.length;
    missing = item.keywords.filter((k) => !hit.includes(k));
  }
  const similarity = item?.ideal ? Math.min(1, tfidfCosine(text, item.ideal) * 2.2) : coverage;
  const relevance = Math.round(40 * (0.65 * coverage + 0.35 * similarity));

  // structure (0-25)
  let structure = 0;
  const hasExample = /(for example|for instance|such as|e\.g\.|in my project|i once|when i)/.test(lower);
  const hasReason = /(because|since|so that|therefore|which means|as a result|this is why)/.test(lower);
  const hasOrder = /(first|second|then|next|finally|lastly|after that)/.test(lower);
  if (type === 'behavioural' || type === 'scenario') {
    const star = [/(situation|when i|during|in my|at (my|the)|once)/, /(task|goal|needed to|had to|responsible|my role)/, ACTION, /(result|outcome|as a result|reduced|increased|improved|saved|delivered|learned|lesson)/];
    structure = Math.round(25 * (star.filter((r) => r.test(lower)).length / 4));
  } else {
    structure = (hasExample ? 10 : 0) + (hasReason ? 8 : 0) + (hasOrder ? 4 : 0) + (words.length > 25 ? 3 : 0);
  }
  structure = Math.min(25, structure);

  // specificity (0-20)
  const numbers = (text.match(/\d+(\.\d+)?\s?(%|percent|x|ms|seconds?|days?|weeks?|users?|students?|k|lakh|rs)?/gi) || []).length;
  const named = (text.match(/\b[A-Z][a-zA-Z+#.]{2,}\b/g) || []).length;
  // For concept questions a concrete example is what makes an answer specific; for stories it is numbers, tools and actions.
  const specificity = type === 'technical'
    ? Math.min(20, (hasExample ? 10 : 0) + numbers * 4 + Math.min(named, 4) * 2 + (similarity > 0.5 ? 4 : 0))
    : Math.min(20, numbers * 5 + Math.min(named, 4) * 2 + (ACTION.test(lower) ? 4 : 0));

  // depth (0-15)
  const n = words.length;
  let depth = n < 15 ? 2 : n < 30 ? 6 : n < 50 ? 10 : n <= 220 ? 15 : 10;
  const fillerHits = (lower.match(FILLER) || []).length;
  depth = Math.max(0, depth - Math.min(5, fillerHits * 2));

  const score = Math.max(5, Math.min(100, relevance + structure + specificity + depth));

  const feedback = [];
  feedback.push(score >= 80 ? 'Strong answer — relevant, well structured and specific.' : score >= 60 ? 'A decent answer that can be sharper.' : 'The answer needs more substance and structure.');
  if (item?.keywords?.length) feedback.push(missing.length ? `You covered ${item.keywords.length - missing.length} of ${item.keywords.length} key points; also mention: ${missing.slice(0, 3).join(', ')}.` : 'You covered all the key points.');
  if (structure < 14) feedback.push(type === 'behavioural' || type === 'scenario' ? 'Use the STAR flow: Situation, Task, Action, Result.' : 'Add a reason ("because…") and a concrete example.');
  if (specificity < 8) feedback.push('Add something measurable — a number, a tool you used or a result you achieved.');
  if (n < 30) feedback.push('Expand your answer — aim for 4–6 sentences.');
  if (fillerHits > 1) feedback.push('Cut filler words such as "basically" and "actually".');

  const strengths = [];
  if (coverage >= 0.6) strengths.push('Covers the important points');
  if (structure >= 15) strengths.push(type === 'behavioural' || type === 'scenario' ? 'Clear situation → action → result flow' : 'Explains with reasoning and an example');
  if (specificity >= 10) strengths.push('Specific and measurable');
  if (n >= 50 && n <= 220) strengths.push('Right level of detail');
  const improvements = [];
  if (coverage < 0.6) improvements.push('Cover the core concepts the interviewer expects');
  if (structure < 14) improvements.push(type === 'behavioural' || type === 'scenario' ? 'Follow the STAR structure' : 'Give a reason and an example');
  if (specificity < 8) improvements.push('Quantify your impact');
  if (n < 30) improvements.push('Add more detail');

  return {
    score, maxScore: 100, feedback: feedback.join(' '), strengths: strengths.length ? strengths : ['Attempted the question'], improvements,
    suggestedBetterAnswer: item?.ideal || generateSuggestedAnswer(question, role),
    breakdown: { relevance, structure, specificity, depth }, generatedBy: 'self-made',
  };
}

function generateSuggestedAnswer(question) {
  const q = String(question).toLowerCase();
  if (q.includes('strength')) return 'One of my strengths is quickly learning new technologies. For example, I picked up React in two weeks and built a project with it.';
  if (q.includes('weakness')) return 'I sometimes spend too much time perfecting details. I now use timeboxing to balance quality and delivery.';
  return 'A strong answer gives a direct one-line answer first, explains the reasoning, adds a concrete example from your own work, and ends with the result or what you learned.';
}

/* ------------------------------------------------------------------ */
/*  Model 5: Learning Path Generator (adaptive, self-made)            */
/* ------------------------------------------------------------------ */

/**
 * Personalised learning path built from the curated roadmap library:
 *   1. target role -> the roadmap(s) that lead to it (role.suitableTracks, else BM25 over roadmap text)
 *   2. skill gap   -> required/preferred skills of the role the student does not have yet
 *   3. steps       -> every roadmap step scored by how many gap skills it teaches (+ projects), already-completed steps dropped
 *   4. schedule    -> best steps kept in prerequisite order and spread over the weeks, finishing with a project
 */
export function generateLearningPath({ student, targetRole, roles = [], resources = [], roadmaps = [], completedKeys = [], weeks = 4 }) {
  const role = roles.find((r) => r.slug === targetRole || String(r.title).toLowerCase() === String(targetRole).toLowerCase())
    || roles[bm25Rank(targetRole, roles.map((r) => `${r.title} ${r.domain} ${(r.requiredSkills || []).join(' ')}`))[0]?.index] || {};
  const roleTitle = role.title || targetRole;
  const studentSkills = normalizeSkills(student.skills);
  const wanted = normalizeSkills([...(role.requiredSkills || []), ...(role.preferredSkills || []).slice(0, 3)]);
  const gaps = wanted.filter((sk) => !studentSkills.includes(sk));

  // 1. pick the roadmap
  let roadmap = roadmaps.find((r) => (role.suitableTracks || []).includes(r.slug));
  if (!roadmap && roadmaps.length) {
    const hit = bm25Rank(`${roleTitle} ${wanted.join(' ')}`, roadmaps.map((r) => `${r.title} ${(r.roles || []).join(' ')} ${(r.skills || []).join(' ')} ${(r.keywords || []).join(' ')}`))[0];
    roadmap = hit ? roadmaps[hit.index] : null;
  }

  // 2-3. score steps
  const done = new Set(completedKeys);
  const flat = [];
  (roadmap?.phases || []).forEach((phase) => (phase.steps || []).forEach((step) => flat.push({ phase: phase.title, step })));
  const scored = flat.map(({ phase, step }, i) => {
    const text = `${step.title} ${step.description || ''} ${(step.resources || []).map((r) => r.title).join(' ')}`.toLowerCase();
    const covers = gaps.filter((g) => hasSkill(text, g));
    return { phase, step, i, covers, score: covers.length * 3 + (step.isProject ? 1.5 : 0) + (flat.length - i) * 0.01, done: done.has(step.key) };
  }).filter((x) => !x.done);

  const slots = Math.max(weeks, Math.min(scored.length, weeks * 2));
  const project = scored.filter((x) => x.step.isProject).sort((a, b) => b.score - a.score)[0];
  const chosen = scored.filter((x) => x !== project).sort((a, b) => b.score - a.score).slice(0, Math.max(0, slots - (project ? 1 : 0)))
    .sort((a, b) => a.i - b.i); // back to prerequisite order
  if (project) chosen.push(project);

  // 4. spread over weeks
  const planWeeks = [];
  const perWeek = Math.max(1, Math.ceil(chosen.length / weeks));
  for (let w = 1; w <= weeks; w++) {
    const items = chosen.slice((w - 1) * perWeek, w * perWeek);
    const skills = [...new Set(items.flatMap((x) => x.covers))];
    const activities = items.map((x) => ({
      title: x.step.title, description: x.step.description || '', phase: x.phase, isProject: Boolean(x.step.isProject),
      hours: x.step.isProject ? 10 : 6, skills: x.covers,
      resources: (x.step.resources || []).slice(0, 3).map((r) => ({ title: r.title, url: r.url, type: r.type, free: r.free })),
    }));
    const flatRes = activities.flatMap((a) => a.resources).slice(0, 4);
    const extra = !items.length ? resources.filter((r) => gaps.some((g) => r.skills?.includes(g))).slice(0, 3).map((r) => ({ title: r.title, url: r.url, type: r.type })) : [];
    planWeeks.push({
      week: w,
      focus: items.length ? (skills.length ? skills.join(', ') : items[0].phase) : 'Revise, practise and polish your portfolio',
      skills,
      activities,
      resources: flatRes.length ? flatRes : extra,
      project: activities.find((a) => a.isProject)?.title || (skills[0] ? `Mini project applying ${skills[0]}` : 'Review what you built and fix the gaps'),
      quiz: skills.length ? `Self-check: explain ${skills.slice(0, 3).join(', ')} in your own words and build one small example.` : 'Self-check: re-do one earlier exercise without looking at the notes.',
      hours: activities.reduce((s, a) => s + a.hours, 0) || 4,
    });
  }

  return {
    targetRole: roleTitle,
    durationWeeks: weeks,
    generatedBy: 'self-made',
    currentSkills: studentSkills,
    skillGaps: gaps,
    roadmap: roadmap ? { slug: roadmap.slug, title: roadmap.title } : null,
    rationale: roadmap
      ? `Built from the "${roadmap.title}" roadmap. ${gaps.length ? `Steps that teach your ${gaps.length} missing skill(s) (${gaps.slice(0, 4).join(', ')}) are prioritised, in prerequisite order,` : 'You already have the core skills, so the plan focuses on depth and projects,'} and the plan ends with a portfolio project.`
      : 'No matching roadmap was found, so the plan lists your skill gaps with general resources.',
    weeks: planWeeks,
  };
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
