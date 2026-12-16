/**
 * Demo data for the SVC Buildathon problem statement ("AI-Powered Education & Career Intelligence Platform").
 * Run AFTER `npm run seed`:   npm run seed:demo
 *
 * Creates (all clearly fictional / sample data):
 *   - a sample institution with programmes and 12 approved admission-knowledge passages   -> AI Admission Assistant
 *   - departments, a term, subjects, 24 students with attendance + marks, mentor links     -> Smart Student Management,
 *                                                                                              Performance Prediction
 *   - a verified partner organisation (+ partner login) with 2 open industry challenges
 *   - application-tracker entries for the main demo student                                -> Opportunities
 */
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { logger } from '../config/logger.js';
import {
  User, Institution, Programme, AdmissionKnowledge, Department, AcademicTerm, Subject, AcademicProfile, AcademicRecord, AttendanceRecord,
  Mentorship, Organization, OrganizationMember, IndustryChallenge, Opportunity, Application,
} from '../models/index.js';
import { ROLES, USER_STATUS, LEGAL_VERSIONS } from '../config/constants.js';
import { randomToken, addDays } from '../utils/helpers.js';

// deterministic pseudo-random numbers so every run produces the same demo class
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(2026);
const normal = () => Math.sqrt(-2 * Math.log(rand() || 1e-9)) * Math.cos(2 * Math.PI * rand());
const clip = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const KNOWLEDGE = [
  ['Eligibility for B.Tech programmes', 'Candidates must have passed Class 12 (or equivalent) with Physics, Chemistry and Mathematics and secured at least 50 percent aggregate marks (45 percent for reserved categories). A valid entrance score (state CET or national JEE Main) is required for admission.', ['eligibility', 'btech']],
  ['Documents required for admission', 'Bring originals and two photocopies of: Class 10 and Class 12 mark sheets, transfer certificate, entrance exam scorecard, domicile certificate, caste certificate (if applicable), Aadhaar card, six passport photographs and the migration certificate for students from other boards.', ['documents']],
  ['B.Tech annual tuition fee', 'The tuition fee for B.Tech is Rs 1,20,000 per year. A one-time admission fee of Rs 10,000 and a caution deposit of Rs 15,000 (refundable at course completion) are charged at the time of joining. Exam fees are collected each semester.', ['fees', 'btech']],
  ['Hostel and mess charges', 'Hostel accommodation is Rs 60,000 per year for a double-sharing room including mess. Hostel seats are allotted on first-come basis after fee payment and are available for first-year students on request.', ['hostel', 'fees']],
  ['Merit scholarships', 'Students scoring above 90 percent in Class 12 receive a 25 percent tuition waiver. Students ranking in the top 1,000 of the entrance exam receive a 50 percent waiver. Scholarships are renewed every year if the student maintains a CGPA of at least 8.0.', ['scholarship']],
  ['Application deadlines for 2026-27', 'Applications for the 2026-27 intake open on 1 March 2026 and close on 30 June 2026. The first merit list is published on 10 July 2026 and classes begin on 3 August 2026. Late applications are accepted until 15 July with a late fee of Rs 1,000.', ['deadline', 'dates']],
  ['Selection process', 'Admission is based on merit: 60 percent weightage to the entrance exam score and 40 percent to Class 12 aggregate. Shortlisted candidates are called for document verification and counselling before the seat is confirmed.', ['selection', 'merit']],
  ['MBA admission requirements', 'MBA applicants need a bachelor degree with at least 50 percent marks and a valid CAT, MAT or CMAT score. A group discussion and personal interview round follows the written test. The MBA programme fee is Rs 1,80,000 per year.', ['mba', 'eligibility', 'fees']],
  ['Refund and withdrawal policy', 'If a student withdraws before the commencement of classes, the full fee except Rs 5,000 processing charges is refunded. Withdrawal within 30 days of commencement receives a 50 percent refund. No refund is possible after 30 days.', ['refund']],
  ['Lateral entry to the second year', 'Diploma holders with at least 60 percent marks can apply for direct admission to the second year of B.Tech through lateral entry. Seats are limited to 10 percent of the sanctioned intake and the process closes on 31 July.', ['lateral', 'diploma']],
  ['Placement support', 'The placement cell conducts aptitude training, mock interviews and resume workshops from the fifth semester. In the last academic year 82 percent of eligible students received at least one offer. The highest package was Rs 14 lakh per annum and the median Rs 4.5 lakh per annum.', ['placement']],
  ['B.Sc Data Science programme', 'The three-year B.Sc Data Science programme requires Class 12 with Mathematics and at least 55 percent marks. The tuition fee is Rs 85,000 per year. The curriculum covers statistics, Python, machine learning and a final-year industry project.', ['bsc', 'data-science', 'fees']],
];

const FIRST = ['Aditya', 'Neha', 'Vihaan', 'Ananya', 'Rahul', 'Sneha', 'Karan', 'Pooja', 'Siddharth', 'Riya', 'Manav', 'Tanya', 'Harsh', 'Kavya', 'Yash', 'Nisha'];
const LAST = ['Verma', 'Joshi', 'Kulkarni', 'Menon', 'Chopra', 'Bose', 'Nair', 'Saxena', 'Pillai', 'Bhatt', 'Kapoor', 'Desai', 'Rao', 'Malhotra', 'Shetty', 'Agarwal'];

async function main() {
  if (!(await connectDB({ retry: false }))) throw new Error('Could not connect to MongoDB');
  if (await Institution.exists({ slug: 'sample-institute-of-technology' })) {
    console.log('Demo data already present.');
    return;
  }
  const admin = await User.findOne({ role: ROLES.ADMIN });
  const mentor = await User.findOne({ email: env.SEED_MENTOR_EMAIL });
  const mainStudent = await User.findOne({ email: env.SEED_STUDENT_EMAIL });
  if (!admin || !mentor || !mainStudent) throw new Error('Run `npm run seed` first.');
  const consents = { terms: true, termsVersion: LEGAL_VERSIONS.terms, privacyVersion: LEGAL_VERSIONS.privacy, acceptedAt: new Date() };

  // ---- institution, programmes, admission knowledge
  const inst = await Institution.create({
    name: 'Sample Institute of Technology (demo)', slug: 'sample-institute-of-technology', type: 'college', location: 'Pune, Maharashtra',
    description: 'A fictional institution used to demonstrate the AI Admission Assistant. All figures are sample data.', website: '', isVerified: true, createdBy: admin._id,
  });
  const programmes = await Programme.insertMany([
    { institution: inst._id, name: 'B.Tech Computer Science', slug: 'btech-computer-science', level: 'ug', duration: '4 years', eligibility: 'Class 12 PCM with 50% and a valid JEE Main / CET score', fee: 'Rs 1,20,000 per year', seats: 120, deadline: new Date('2026-06-30'), documentsRequired: ['Class 12 mark sheet', 'Entrance scorecard', 'Transfer certificate'] },
    { institution: inst._id, name: 'B.Sc Data Science', slug: 'bsc-data-science', level: 'ug', duration: '3 years', eligibility: 'Class 12 with Mathematics and 55%', fee: 'Rs 85,000 per year', seats: 60, deadline: new Date('2026-06-30'), documentsRequired: ['Class 12 mark sheet', 'Aadhaar card'] },
    { institution: inst._id, name: 'MBA', slug: 'mba', level: 'pg', duration: '2 years', eligibility: 'Bachelor degree with 50% and a valid CAT / MAT / CMAT score', fee: 'Rs 1,80,000 per year', seats: 90, deadline: new Date('2026-05-31'), documentsRequired: ['Degree certificate', 'Entrance scorecard'] },
  ]);
  await AdmissionKnowledge.insertMany(
    KNOWLEDGE.map(([title, content, tags]) => ({
      institution: inst._id, title, content, tags, source: 'Sample prospectus 2026-27 (demo data)', isApproved: true, approvedBy: admin._id, approvedAt: new Date(),
      programme: /B\.Tech|Hostel/.test(title) ? programmes[0]._id : /MBA/.test(title) ? programmes[2]._id : /B\.Sc/.test(title) ? programmes[1]._id : undefined,
    })),
  );

  // ---- academic structure
  const dept = await Department.create({ institution: inst._id, name: 'Computer Science', code: 'CSE', headOfDepartment: mentor._id });
  const term = await AcademicTerm.create({ institution: inst._id, department: dept._id, name: '2026-27 Semester 5', startDate: addDays(new Date(), -60), endDate: addDays(new Date(), 60), isCurrent: true });
  const subjects = await Subject.insertMany(['Data Structures', 'Database Systems', 'Operating Systems', 'Computer Networks', 'Engineering Mathematics III'].map((name, i) => ({ department: dept._id, term: term._id, code: `CS30${i + 1}`, name, credits: 4, faculty: mentor._id })));

  // ---- 8 seeded students + 16 more, each with a realistic academic history
  const existing = await User.find({ role: ROLES.STUDENT }).sort({ createdAt: 1 }).limit(8);
  const extra = [];
  for (let i = 0; i < 16; i += 1) {
    extra.push(
      await User.create({
        name: `${FIRST[i]} ${LAST[i]}`, email: `student${String(i + 9).padStart(2, '0')}@careersaathi.test`, password: env.SEED_STUDENT_PASSWORD, role: ROLES.STUDENT, status: USER_STATUS.ACTIVE, emailVerified: true,
        headline: 'B.Tech Computer Science student', education: { level: 'UG', degree: 'B.Tech', branch: 'Computer Science', college: inst.name, graduationYear: 2027, currentYear: 3, cgpa: 6.5 },
        address: { city: 'Pune', state: 'Maharashtra', country: 'India' }, careerTracks: ['full-stack-web-development'], skills: ['Java', 'SQL'], consents, unsubscribeToken: randomToken(24),
      }),
    );
  }
  const cohort = [...existing, ...extra];
  for (const [idx, s] of cohort.entries()) {
    const ability = normal(); const consc = normal();
    // the first student is a strong, steady performer so the dashboards have a good story; ~1 in 5 others struggle
    const strong = s._id.equals(mainStudent._id);
    const a = strong ? 0.9 : ability - (idx % 6 === 5 ? 1.4 : 0);
    const c = strong ? 0.7 : consc - (idx % 6 === 5 ? 1.1 : 0);
    await AcademicProfile.create({ student: s._id, institution: inst._id, department: dept._id, studentId: `CSE26${String(idx + 1).padStart(3, '0')}`, course: 'B.Tech Computer Science', semester: 5, admissionYear: 2023 });
    for (const subj of subjects) {
      const pct = Math.round(clip(85 + 7 * c + 3 * a + normal() * 4, 38, 100));
      const total = Math.round(clip(66 + 11 * a + 2 * c + normal() * 7, 22, 98));
      const internal = Math.round(clip(60 + 10 * a + 3 * c + normal() * 8, 15, 98));
      const classes = 48;
      await AttendanceRecord.create({ student: s._id, subject: subj._id, term: term._id, totalClasses: classes, attendedClasses: Math.round((pct / 100) * classes), percentage: pct });
      await AcademicRecord.create({ student: s._id, subject: subj._id, term: term._id, internalMarks: internal, externalMarks: Math.round(clip(total + normal() * 4, 10, 100)), totalMarks: total, grade: total >= 85 ? 'A' : total >= 70 ? 'B' : total >= 55 ? 'C' : total >= 40 ? 'D' : 'F' });
    }
  }
  for (const s of cohort.slice(0, 12)) await Mentorship.updateOne({ student: s._id, mentor: mentor._id }, { $setOnInsert: { status: 'active' } }, { upsert: true });

  // ---- partner organisation + challenges
  const orgEmail = process.env.SEED_ORG_EMAIL || 'partner@careersaathi.test';
  const orgPass = process.env.SEED_ORG_PASSWORD || env.SEED_STUDENT_PASSWORD;
  const partner = await User.create({ name: 'Partner Demo', email: orgEmail, password: orgPass, role: ROLES.ORGANIZATION, status: USER_STATUS.ACTIVE, emailVerified: true, consents, unsubscribeToken: randomToken(24) });
  const org = await Organization.create({
    name: 'Nimbus Analytics (demo company)', slug: 'nimbus-analytics-demo', type: 'startup', description: 'A fictional analytics start-up that posts real-world challenges for students.', industry: 'Data & Analytics', headquarters: 'Pune',
    createdBy: partner._id, owner: partner._id, verificationStatus: 'verified', isPublicProfile: true,
  });
  await OrganizationMember.create({ organization: org._id, user: partner._id, role: 'owner', canPublishChallenges: true, status: 'active' });
  await IndustryChallenge.insertMany([
    { organization: org._id, postedBy: partner._id, title: 'Predict churn for a subscription app', slug: 'predict-churn-demo', problemStatement: 'Given anonymised usage logs for 10,000 users, build a model that predicts which users will cancel in the next 30 days and explain the top drivers to a non-technical product manager.', domain: 'Data Science', difficulty: 'intermediate', requiredSkills: ['Python', 'Pandas', 'Machine Learning'], mode: 'remote', durationWeeks: 4, applyBy: addDays(new Date(), 21), deliverables: ['Notebook with analysis', 'Two-page summary for management'], status: 'open', certificateProvided: true },
    { organization: org._id, postedBy: partner._id, title: 'Build a campus placement dashboard', slug: 'placement-dashboard-demo', problemStatement: 'Design a web dashboard that shows placement statistics by department, company and package, with filters and an export option. Focus on clarity for placement officers.', domain: 'Web Development', difficulty: 'beginner', requiredSkills: ['React', 'JavaScript', 'SQL'], mode: 'remote', durationWeeks: 3, applyBy: addDays(new Date(), 28), deliverables: ['Deployed dashboard', 'README with setup steps'], status: 'open', certificateProvided: true },
  ]);

  // ---- opportunity tracker for the main student
  const opps = await Opportunity.find({ status: 'active' }).sort({ createdAt: -1 }).limit(6);
  const states = ['applied', 'interview', 'saved', 'saved', 'applied', 'offer'];
  for (const [i, o] of opps.entries()) await Application.updateOne({ user: mainStudent._id, opportunity: o._id }, { $setOnInsert: { status: states[i], notes: i === 1 ? 'Round 2 on Friday — revise SQL joins and React hooks.' : '' } }, { upsert: true });

  console.log(`✔ Demo data ready: ${cohort.length} students with academic records, 1 institution (${KNOWLEDGE.length} knowledge passages), 1 partner (${orgEmail}), 2 challenges`);
}

main()
  .catch((err) => { logger.error('Demo seed failed', { message: err.message, stack: err.stack }); process.exitCode = 1; })
  .finally(() => disconnectDB());
