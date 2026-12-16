/**
 * Regression tests for the industry-collaboration, AI and opportunity-tracker modules.
 * Run against a live server:  npm run smoke:collab   (set BASE_URL to point elsewhere)
 */
const BASE = process.env.BASE_URL || 'http://localhost:5000';
let passed = 0, failed = 0;
const lines = [];
const check = (name, ok, detail) => {
  if (ok) { passed++; lines.push(`✔ ${name}`); } else { failed++; lines.push(`✘ ${name}  → ${typeof detail === 'string' ? detail : JSON.stringify(detail)?.slice(0, 220)}`); }
};
class C {
  constructor() { this.token = null; }
  async req(method, url, body) {
    const res = await fetch(BASE + '/api/v1' + url, {
      method,
      headers: { 'content-type': 'application/json', 'x-requested-with': 'XMLHttpRequest', ...(this.token ? { authorization: `Bearer ${this.token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, ...json };
  }
  async login(email, password) { const r = await this.req('POST', '/auth/login', { email, password }); this.token = r.data?.accessToken; return r; }
}
const edu = { level: 'UG', degree: 'B.Tech', branch: 'CSE', college: 'Test College', graduationYear: 2027 };
async function newStudent(tag) {
  const c = new C();
  const email = `${tag}.${Date.now()}@careersaathi.test`;
  const r = await c.req('POST', '/auth/register', { name: `Tester ${tag}`, email, password: 'Strong-pass1', education: edu, consents: { terms: true } });
  await c.login(email, 'Strong-pass1');
  return { c, email, id: r.data?.user?._id || (await c.req('GET', '/auth/me')).data?.user?._id };
}

const admin = new C(); await admin.login('admin@careersaathi.test', 'Admin@12345');
const mentor = new C(); await mentor.login('mentor@careersaathi.test', 'Mentor@12345');
const a = await newStudent('a');
const b = await newStudent('b');
check('test students can sign in', a.c.token && b.c.token && a.id && b.id && a.id !== b.id, { a: a.id, b: b.id });

// ---- routes that used to be shadowed by /:id or /:slug
for (const [who, c, url] of [
  ['admin', admin, '/organizations/verification-requests'],
  ['student', a.c, '/portfolios/skill-evidence'],
  ['admin', admin, '/industry-pulse/moderation'],
  ['student', a.c, '/learning'],
  ['student', a.c, '/learning/resources'],
  ['student', a.c, '/learning/activities'],
]) {
  const r = await c.req('GET', url);
  check(`${who} can open ${url}`, r.status === 200, r.status + ' ' + (r.message || ''));
}

// ---- privacy: student data must not leak
const list = await a.c.req('GET', '/academic/manage/students');
check('a student cannot list all students', list.status === 403, list.status);
check('a student cannot read management stats', (await a.c.req('GET', '/academic/manage/stats')).status === 403);
check('admin can list students', (await admin.req('GET', '/academic/manage/students')).status === 200);
check('mentor can use management (own mentees only)', (await mentor.req('GET', '/academic/manage/students')).status === 200);
const q = await admin.req('POST', '/academic/manage/query', { query: 'students with attendance below 75' });
check('student-management query works for admin', q.status === 200 && Array.isArray(q.data?.results), q);

const resB = await b.c.req('POST', '/resume/analyze', { resumeText: 'Education: B.Tech CSE. Skills: JavaScript, React, SQL. Projects: Built a todo app with React and Node. Achievements: Won a college hackathon.', studentSkills: ['React'] });
check('student B can analyze a resume', resB.status === 200 || resB.status === 201, resB);
const peek = await a.c.req('GET', `/resume/analyses?student=${b.id}`);
check('student A cannot read B’s resume analyses via ?student=', peek.status === 200 && (peek.data?.items || []).every((i) => String(i.student?._id || i.student) === String(a.id)), peek);
const predict = await a.c.req('POST', '/performance/predict', { student: b.id, attendance: 80, previousMarks: 70 });
check('student A cannot create a prediction for B', predict.status === 403, predict.status);
const own = await a.c.req('POST', '/performance/predict', { attendance: 80, previousMarks: 70, internalAvg: 65, assignmentCompletion: 90 });
check('student A can predict their own performance', own.status === 200 || own.status === 201, own);
check('mentors only see their mentees’ predictions (none yet)', ((await mentor.req('GET', '/performance')).data?.items || []).every((i) => String(i.student?._id || i.student) !== String(b.id)));
const subs = await a.c.req('GET', '/submissions');
check('student submissions list is scoped (no foreign data)', subs.status === 200 && (subs.data?.items || []).length === 0, subs);
const revs = await a.c.req('GET', '/reviews');
check('student reviews list is scoped', revs.status === 200 && (revs.data?.items || []).length === 0, revs);

// ---- organisation partner accounts (invite → accept → log in)
const orgEmail = `partner.${Date.now()}@careersaathi.test`;
const inv = await admin.req('POST', '/admin/organization-users', { name: 'Partner Person', email: orgEmail });
check('admin can invite an organisation account', inv.status === 201 && inv.data?.user?.role === 'organization', inv);
const token = (inv.data?.inviteLink || '').split('/accept-invite/')[1];
const acc = await new C().req('POST', '/auth/accept-invite', { token, password: 'Partner-pass1' });
check('invited partner can set a password', acc.status === 200, acc);
const org = new C(); await org.login(orgEmail, 'Partner-pass1');
check('partner can sign in', Boolean(org.token));
check('partner can browse organisations', (await org.req('GET', '/organizations')).status === 200);
check('partner cannot see student management', (await org.req('GET', '/academic/manage/students')).status === 403);
check('partner cannot read resume analyses', ((await org.req('GET', '/resume/analyses')).data?.items || []).length === 0);
const created = await org.req('POST', '/organizations', { name: 'Acme Robotics', slug: `acme-${Date.now()}`, type: 'company', description: 'Robots', industry: 'Robotics' });
check('partner can register an organisation', created.status === 201, created);

// ---- industry collaboration end-to-end: verify → post challenge → apply → review applications
const adminOrg = await admin.req('POST', '/organizations', { name: 'Admin Test Org', slug: `admin-org-${Date.now()}`, type: 'company', description: 'x' });
const me = await admin.req('GET', '/auth/me');
check('creating an organisation does not demote the admin account', adminOrg.status === 201 && (me.data?.role ?? me.data?.user?.role) === 'admin', { s: adminOrg.status, me: JSON.stringify(me).slice(0, 120) });
const orgId = created.data?._id;
const strangerAdd = await a.c.req('POST', `/organizations/${orgId}/members`, { email: a.email, role: 'member' });
check('a non-member cannot add organisation members (403, not a crash)', strangerAdd.status === 403, strangerAdd.status);
const ver = await org.req('POST', `/organizations/${orgId}/verification`, { documentType: 'incorporation', documentUrl: 'https://example.com/cert.pdf' });
check('partner can submit verification documents', ver.status === 201 || ver.status === 200, ver);
const queue = await admin.req('GET', '/organizations/verification-requests?status=pending');
const reqItem = (queue.data?.items || []).find((i) => String(i.organization?._id) === String(orgId));
check('verification request appears in the admin queue', Boolean(reqItem), queue);
const approved = reqItem ? await admin.req('POST', `/organizations/verification-requests/${reqItem._id}/review`, { status: 'verified', adminNotes: 'ok' }) : { status: 0 };
check('admin can approve it', approved.status === 200, approved);
const ch = await org.req('POST', '/challenges', {
  title: 'Build a warehouse robot dashboard', slug: `warehouse-${Date.now()}`, problemStatement: 'We need a live dashboard that shows robot positions and battery status.',
  domain: 'Robotics', difficulty: 'beginner', teamSize: 'individual', applyBy: new Date(Date.now() + 14 * 864e5).toISOString(), status: 'open',
});
check('verified partner can publish a challenge', ch.status === 201, ch);
const chId = ch.data?._id;
const open = await a.c.req('GET', '/challenges?status=open');
check('students see the open challenge', (open.data?.items || []).some((c) => c._id === chId), open);
const applied = await a.c.req('POST', `/challenges/${chId}/apply`, { coverLetter: 'I would love to build this.', relevantSkills: ['React'] });
check('student can apply to the challenge', applied.status === 201 || applied.status === 200, applied);
const apps = await org.req('GET', `/challenges/${chId}/applications`);
check('partner sees the application', (apps.data?.items || []).length === 1, apps);
check('another student cannot list applications', (await b.c.req('GET', `/challenges/${chId}/applications`)).status === 403);
check('student sees it in their applications', ((await a.c.req('GET', '/challenges/my-applications')).data?.items || (await a.c.req('GET', '/challenges/my-applications')).data || []).length >= 1);

// ---- opportunity tracker (the end-to-end student flow)
const opps = await a.c.req('GET', '/opportunities?limit=5');
const first = opps.data?.items?.[0];
check('opportunity feed returns items', opps.status === 200 && Boolean(first), opps);
if (first) {
  const tr = await a.c.req('PUT', `/opportunities/${first._id}/application`, { status: 'applied', notes: 'Applied via portal' });
  check('student can track an opportunity', tr.status === 200, tr);
  const mine = await a.c.req('GET', '/opportunities/applications/me');
  check('tracker lists it with status and notes', (mine.data || []).some((i) => i.status === 'applied' && i.notes === 'Applied via portal' && i.opportunity?._id === first._id), mine);
  const other = await b.c.req('GET', '/opportunities/applications/me');
  check('another student does not see it', !(other.data || []).some((i) => i.opportunity?._id === first._id));
  const del = await a.c.req('DELETE', `/opportunities/${first._id}/application`);
  check('student can remove it from the tracker', del.status === 200, del);
}
const ext = await a.c.req('GET', '/opportunities/external');
check('job-board searches only use public boards (Unstop, Indeed, LinkedIn, National Career Service)', ext.status === 200 && (ext.data?.searches || []).every((s) => s.links.every((l) => ['unstop', 'indeed', 'linkedin', 'ncs'].includes(l.source))), ext);
const cfg = await a.c.req('GET', '/public/config');
check('public config carries no promotional links', !JSON.stringify(cfg).match(/ecosystem|portals?/i), cfg);
const bad = await admin.req('POST', '/opportunities', { title: 'Legacy source test', organization: 'X', type: 'job', source: 'legacy-portal', url: 'https://example.com', description: 'x', mode: 'remote' });
check('an unknown source value is rejected on new opportunities', bad.status === 400, bad.status);

// ---- AI engines
const st = await admin.req('GET', '/admin/ai');
check('admin AI status lists every engine', st.status === 200 && st.data?.engines?.length >= 3, st);
const quota = await a.c.req('GET', '/ai/quota');
check('AI quota uses the admin-configured limit', quota.status === 200 && typeof quota.data?.limit === 'number', quota);
const adm = await a.c.req('POST', '/admission/chat', { question: 'What documents are needed for admission?', preferLLM: true });
check('admission assistant answers (falls back cleanly without LLM keys)', adm.status === 200 && !JSON.stringify(adm).includes('Polished by LLM (convenience)'), adm);
const rr = await a.c.req('POST', '/resume/analyze', { resumeText: 'Skills: Java. Projects: banking app.', preferLLM: true });
check('resume analyzer never injects placeholder LLM text', rr.status < 300 && !JSON.stringify(rr).includes('LLM-polished summary (convenience)'), rr);


// ============ Problem Statement 01 — the seven areas, against the demo data (npm run seed:demo) ============
const demo = new C(); await demo.login('student@careersaathi.test', 'Student@12345');
const ad1 = await demo.req('POST', '/admission/chat', { question: 'What is the annual tuition fee for B.Tech?' });
check('1 · admission assistant answers the fee question from approved sources', ad1.status === 200 && /1,20,000/.test(JSON.stringify(ad1)), ad1);
const ad2 = await demo.req('POST', '/admission/chat', { question: 'What documents do I need to bring for admission?' });
check('1 · …and the documents question', ad2.status === 200 && /mark sheets|Aadhaar|photographs/i.test(JSON.stringify(ad2)), ad2);
const ad3 = await demo.req('POST', '/admission/chat', { question: 'Who will win the cricket world cup?' });
check('1 · …and refuses to invent an answer when nothing relevant is approved', ad3.status === 200 && /don.t have approved|not.*knowledge base/i.test(JSON.stringify(ad3)), ad3);

const m1 = await admin.req('POST', '/academic/manage/query', { query: 'students with attendance below 75%' });
check('2 · student management finds low-attendance students (admin)', m1.status === 200 && (m1.data?.results || []).length > 0 && m1.data.results.every((r) => r.attendancePercentage < 75), m1);
const m2 = await mentor.req('POST', '/academic/manage/query', { query: 'show everyone' });
check('2 · a mentor only sees their own mentees', m2.status === 200 && (m2.data?.results || []).length > 0 && (m2.data.results || []).length <= 12, { n: m2.data?.results?.length });

const pStrong = await demo.req('POST', '/performance/predict', { attendance: 95, previousMarks: 85, internalAvg: 82, assignmentCompletion: 95, recentTrend: 8, studyHours: 16, backlogs: 0 });
const pWeak = await demo.req('POST', '/performance/predict', { attendance: 52, previousMarks: 38, internalAvg: 40, assignmentCompletion: 35, recentTrend: -20, studyHours: 3, backlogs: 4 });
check('3 · prediction: strong student is on track, struggling student is flagged', pStrong.data?.score > pWeak.data?.score && /On track/i.test(pStrong.data?.category) && /Needs attention/i.test(pWeak.data?.category), { strong: pStrong.data?.category, weak: pWeak.data?.category });
check('3 · prediction explains itself (factors + next steps)', (pWeak.data?.factors || []).length >= 1 && (pWeak.data?.interventions || []).length >= 1, pWeak.data);
if (process.env.EXPECT_ML === '1') check('3 · the trained Python model is used when the ML service is running', pWeak.data?.generatedBy === 'python-ml' && pWeak.data?.model?.includes('trained on'), pWeak.data);

const resumeText = 'Aarav Sharma\naarav@example.com | +91 9876543210 | linkedin.com/in/aarav\nSummary: B.Tech CSE student interested in web development.\nEducation: B.Tech Computer Science, 2027, CGPA 8.2\nSkills: JavaScript, React, Node.js, SQL, Git\nProjects: Built a placement dashboard with React and Node serving 300 students; reduced load time by 40%.\nExperience: Intern at a startup, built 5 REST APIs.\nCertifications: Meta Front-End Developer';
const rs = await demo.req('POST', '/resume/analyze', { resumeText, jobDescription: 'We need a full stack developer with React, Node.js and SQL experience to build dashboards.' });
check('4 · resume analyzer scores the resume and matches the job description', rs.status < 300 && typeof (rs.data?.analysis?.jobMatchScore ?? rs.data?.jobMatchScore) === 'number', rs);
const cr = await demo.req('POST', '/career/recommend', {});
check('5 · career recommendations are returned with explanations', cr.status < 300 && JSON.stringify(cr).length > 200, cr);
const lp = await demo.req('POST', '/learning/generate', { targetRole: 'Full Stack Developer', weeks: 4 });
check('6 · learning path generated for a target role', lp.status < 300 && JSON.stringify(lp).includes('week') || JSON.stringify(lp).includes('Week'), lp);
const qs = await demo.req('POST', '/interview/questions', { role: 'Software Engineer', count: 3, difficulty: 'medium' });
check('7 · interview questions generated', qs.status < 300 && JSON.stringify(qs).length > 100, qs);
const sess = await demo.req('POST', '/interview/session', { role: 'Software Engineer' });
const ev = await demo.req('POST', '/interview/response', { session: sess.data?._id, question: 'Tell me about a project you are proud of.', questionType: 'behavioural', answer: 'In my placement dashboard project I led a team of three. The situation was slow reports, so my task was to speed them up. I added caching and indexes and the load time dropped by 40 percent, which helped 300 students.' });
const evShort = await demo.req('POST', '/interview/response', { session: sess.data?._id, question: 'Tell me about a project you are proud of.', questionType: 'behavioural', answer: 'It was good.' });
const sc = (r) => r.data?.evaluation?.score ?? r.data?.score ?? r.data?.response?.score ?? r.data?.feedback?.score;
check('7 · a detailed STAR answer scores higher than a one-line answer', ev.status < 300 && evShort.status < 300 && sc(ev) > sc(evShort), { detailed: sc(ev), short: sc(evShort) });
const cfgDemo = await new C().req('GET', '/public/config');
if (process.env.DEMO_MODE === 'true') check('demo mode exposes sample accounts for one-click sign-in', (cfgDemo.data?.demoAccounts || []).length === 4, cfgDemo);
else check('demo accounts are NOT exposed outside demo mode', !cfgDemo.data?.demoAccounts, cfgDemo);

console.log(`\n${lines.join('\n')}\n\n${passed} passed, ${failed} failed  (${BASE})`);
process.exit(failed ? 1 : 0);
