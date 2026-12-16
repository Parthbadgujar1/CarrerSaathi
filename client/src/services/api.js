/**
 * Domain API services. Components never call axios directly — they use these
 * functions (usually through React Query) so endpoints live in one place.
 */
import { http, unwrap } from '../lib/http';

const clean = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null));

export const publicApi = {
  stats: () => unwrap(http.get('/public/stats')),
  config: () => unwrap(http.get('/public/config')),
  contact: (body) => unwrap(http.post('/public/contact', body)),
  search: (q) => unwrap(http.get('/public/search', { params: { q } })),
};

export const userApi = {
  updateProfile: (body) => unwrap(http.patch('/users/me', body)),
  updatePreferences: (body) => unwrap(http.patch('/users/me/preferences', body)),
  sessions: () => unwrap(http.get('/users/me/sessions')),
  revokeSession: (id) => unwrap(http.delete(`/users/me/sessions/${id}`)),
  exportData: () => http.get('/users/me/export', { responseType: 'blob' }),
  requestDeletion: (body) => unwrap(http.post('/users/me/deletion', body)),
  unsubscribe: (token) => unwrap(http.post('/users/unsubscribe', { token })),
};

export const studentApi = {
  dashboard: () => unwrap(http.get('/students/me/dashboard')),
  progress: (period) => unwrap(http.get('/students/me/progress', { params: { period } })),
  careerKit: () => unwrap(http.get('/students/me/career-kit')),
  updateCareerKit: (items) => unwrap(http.put('/students/me/career-kit', { items })),
  resume: () => unwrap(http.get('/students/me/resume')),
  saveResume: (body) => unwrap(http.put('/students/me/resume', body)),
  mentorNotes: () => unwrap(http.get('/students/me/mentor-notes')),
};

export const roadmapApi = {
  list: (params) => unwrap(http.get('/roadmaps', { params: clean(params) })),
  get: (slug) => unwrap(http.get(`/roadmaps/${slug}`)),
  enrollments: () => unwrap(http.get('/roadmaps/me/enrollments')),
  enroll: (id) => unwrap(http.post(`/roadmaps/${id}/enroll`)),
  unenroll: (id) => unwrap(http.delete(`/roadmaps/${id}/enroll`)),
  toggleStep: (id, key, done) => unwrap(http.patch(`/roadmaps/${id}/steps`, { key, done })),
  quiz: () => unwrap(http.get('/roadmaps/quiz')),
  generateQuiz: () => unwrap(http.post('/roadmaps/quiz/generate', {}, { timeout: 60_000 })),
  recommend: (payload) => unwrap(http.post('/roadmaps/recommend', payload)),
  generate: (body) => unwrap(http.post('/roadmaps/generate', body, { timeout: 90_000 })),
  saveDraft: (draftKey) => unwrap(http.post('/roadmaps/save-draft', { draftKey })),
  adminList: () => unwrap(http.get('/roadmaps/admin/all')),
  adminCreate: (body) => unwrap(http.post('/roadmaps/admin', body)),
  adminUpdate: (id, body) => unwrap(http.put(`/roadmaps/admin/${id}`, body)),
  adminDelete: (id) => unwrap(http.delete(`/roadmaps/admin/${id}`)),
  adminBulk: (roadmaps, mode) => unwrap(http.post('/roadmaps/admin/bulk', { roadmaps, mode }, { timeout: 120_000 })),
};

export const aiApi = {
  chat: (message, history) => unwrap(http.post('/ai/chat', { message, history }, { timeout: 60_000 })),
  quota: () => unwrap(http.get('/ai/quota')),
};

export const opportunityApi = {
  list: (params) => unwrap(http.get('/opportunities', { params: clean(params) })),
  manage: (params) => unwrap(http.get('/opportunities/manage', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/opportunities/${id}`)),
  create: (body) => unwrap(http.post('/opportunities', body)),
  update: (id, body) => unwrap(http.put(`/opportunities/${id}`, body)),
  remove: (id) => unwrap(http.delete(`/opportunities/${id}`)),
  external: () => unwrap(http.get('/opportunities/external')),
  myApplications: () => unwrap(http.get('/opportunities/applications/me')),
  track: (id, body) => unwrap(http.put(`/opportunities/${id}/application`, body)),
  untrack: (id) => unwrap(http.delete(`/opportunities/${id}/application`)),
};

export const meetingApi = {
  list: (params) => unwrap(http.get('/meetings', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/meetings/${id}`)),
  create: (body) => unwrap(http.post('/meetings', body)),
  update: (id, body) => unwrap(http.put(`/meetings/${id}`, body)),
  cancel: (id) => unwrap(http.post(`/meetings/${id}/cancel`)),
  rsvp: (id, attending) => unwrap(http.post(`/meetings/${id}/rsvp`, { attending })),
};

export const mentorshipApi = {
  directory: (params) => unwrap(http.get('/mentorship/mentors', { params: clean(params) })),
  request: (mentorId, message) => unwrap(http.post('/mentorship/requests', { mentorId, message })),
  mine: () => unwrap(http.get('/mentorship/mine')),
  respond: (id, accept) => unwrap(http.post(`/mentorship/${id}/respond`, { accept })),
  end: (id) => unwrap(http.post(`/mentorship/${id}/end`)),
  students: (params) => unwrap(http.get('/mentorship/students', { params: clean(params) })),
  student: (id) => unwrap(http.get(`/mentorship/students/${id}`)),
  addNote: (id, body) => unwrap(http.post(`/mentorship/students/${id}/notes`, body)),
  updateNote: (id, body) => unwrap(http.patch(`/mentorship/notes/${id}`, body)),
  deleteNote: (id) => unwrap(http.delete(`/mentorship/notes/${id}`)),
};

export const chatApi = {
  conversations: () => unwrap(http.get('/chat/conversations')),
  direct: (userId) => unwrap(http.post('/chat/direct', { userId })),
  messages: (id, before) => unwrap(http.get(`/chat/conversations/${id}/messages`, { params: clean({ before }) })),
  send: (id, text) => unwrap(http.post(`/chat/conversations/${id}/messages`, { text })),
  read: (id) => unwrap(http.post(`/chat/conversations/${id}/read`)),
  remove: (messageId) => unwrap(http.delete(`/chat/messages/${messageId}`)),
};

export const communityApi = {
  list: (params) => unwrap(http.get('/communities', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/communities/${id}`)),
  create: (body) => unwrap(http.post('/communities', body)),
  join: (id) => unwrap(http.post(`/communities/${id}/join`)),
  leave: (id) => unwrap(http.post(`/communities/${id}/leave`)),
  update: (id, body) => unwrap(http.patch(`/communities/${id}`, body)),
  remove: (id) => unwrap(http.delete(`/communities/${id}`)),
  removeMember: (id, userId) => unwrap(http.delete(`/communities/${id}/members/${userId}`)),
};

export const wellnessApi = {
  history: (days = 30) => unwrap(http.get('/wellness', { params: { days } })),
  checkin: (body) => unwrap(http.put('/wellness/today', body)),
  resources: () => unwrap(http.get('/wellness/resources')),
};

export const notificationApi = {
  list: (params) => unwrap(http.get('/notifications', { params: clean(params) })),
  readAll: () => unwrap(http.post('/notifications/read-all')),
  read: (id) => unwrap(http.post(`/notifications/${id}/read`)),
};

export const adminApi = {
  stats: () => unwrap(http.get('/admin/stats')),
  progress: (period) => unwrap(http.get('/admin/progress', { params: { period } })),
  students: (params) => unwrap(http.get('/admin/students', { params: clean(params) })),
  exportFields: () => unwrap(http.get('/admin/students/export-fields')),
  exportStudents: (body) => http.post('/admin/students/export', body, { responseType: 'blob', timeout: 120_000 }),
  user: (id) => unwrap(http.get(`/admin/users/${id}`)),
  setStatus: (id, status) => unwrap(http.patch(`/admin/users/${id}/status`, { status })),
  deleteUser: (id) => unwrap(http.delete(`/admin/users/${id}`)),
  assignMentor: (studentId, mentorId) => unwrap(http.post('/admin/mentorships', { studentId, mentorId })),
  mentors: (params) => unwrap(http.get('/admin/mentors', { params: clean(params) })),
  createMentor: (body) => unwrap(http.post('/admin/mentors', body)),
  approveMentor: (id) => unwrap(http.post(`/admin/mentors/${id}/approve`)),
  rejectMentor: (id) => unwrap(http.post(`/admin/mentors/${id}/reject`)),
  resendInvite: (id) => unwrap(http.post(`/admin/users/${id}/resend-invite`)),
  createAdmin: (body) => unwrap(http.post('/admin/admins', body)),
  createOrganizationUser: (body) => unwrap(http.post('/admin/organization-users', body)),
  settings: () => unwrap(http.get('/admin/settings')),
  updateSettings: (body) => unwrap(http.patch('/admin/settings', body)),
  announce: (body) => unwrap(http.post('/admin/announcements', body)),
  auditLogs: (params) => unwrap(http.get('/admin/audit-logs', { params: clean(params) })),
  contactMessages: (params) => unwrap(http.get('/admin/contact-messages', { params: clean(params) })),
  updateContactMessage: (id, status) => unwrap(http.patch(`/admin/contact-messages/${id}`, { status })),
  deletionRequests: (params) => unwrap(http.get('/admin/deletion-requests', { params: clean(params) })),
  processDeletion: (id) => unwrap(http.post(`/admin/deletion-requests/${id}/process`)),
  emails: (params) => unwrap(http.get('/admin/emails', { params: clean(params) })),
  retryEmail: (id) => unwrap(http.post(`/admin/emails/${id}/retry`)),
  ai: () => unwrap(http.get('/admin/ai')),
  aiTest: (provider) => unwrap(http.post('/admin/ai/test', { provider }, { timeout: 60_000 })),
  aiClearCache: () => unwrap(http.delete('/admin/ai/cache')),
  aiKeys: () => unwrap(http.get('/admin/ai/keys')),
  aiKeyAdd: (body) => unwrap(http.post('/admin/ai/keys', body)),
  aiKeyRemove: (provider, keyId) => unwrap(http.delete(`/admin/ai/keys/${provider}/${keyId}`)),
  aiModels: (body) => unwrap(http.patch('/admin/ai/models', body)),
  updateUser: (id, body) => unwrap(http.patch(`/admin/users/${id}`, body)),
  createStudent: (body) => unwrap(http.post('/admin/students', body)),
};

export const testApi = {
  list: () => unwrap(http.get('/tests')),
  start: (id) => unwrap(http.post(`/tests/${id}/start`)),
  saveAnswers: (attemptId, answers) => unwrap(http.put(`/tests/attempts/${attemptId}/answers`, { answers })),
  submit: (attemptId, answers) => unwrap(http.post(`/tests/attempts/${attemptId}/submit`, answers ? { answers } : {})),
  attempt: (attemptId) => unwrap(http.get(`/tests/attempts/${attemptId}`)),
  resultsMe: () => unwrap(http.get('/tests/results/me')),
};

export const practiceApi = {
  options: () => unwrap(http.get('/practice/options')),
  generate: (body) => unwrap(http.post('/practice/generate', body, { timeout: 90_000 })),
  submit: (id, answers) => unwrap(http.post(`/practice/${id}/submit`, { answers })),
  history: () => unwrap(http.get('/practice/history')),
  get: (id) => unwrap(http.get(`/practice/${id}`)),
};

export const adminTestApi = {
  list: (params) => unwrap(http.get('/admin/tests', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/admin/tests/${id}`)),
  create: (body) => unwrap(http.post('/admin/tests', body)),
  update: (id, body) => unwrap(http.put(`/admin/tests/${id}`, body)),
  setStatus: (id, status) => unwrap(http.patch(`/admin/tests/${id}/status`, { status })),
  duplicate: (id) => unwrap(http.post(`/admin/tests/${id}/duplicate`)),
  remove: (id) => unwrap(http.delete(`/admin/tests/${id}`)),
  results: (id) => unwrap(http.get(`/admin/tests/${id}/results`)),
  exportResults: (id) => http.get(`/admin/tests/${id}/results.xlsx`, { responseType: 'blob', timeout: 120_000 }),
  template: () => http.get('/admin/tests/template.xlsx', { responseType: 'blob' }),
  parseExcel: (file) =>
    file.arrayBuffer().then((buf) =>
      unwrap(http.post('/admin/tests/parse-excel', buf, { params: /\.csv$/i.test(file.name) ? { format: 'csv' } : {}, headers: { 'Content-Type': 'application/octet-stream' }, transformRequest: [(d) => d] })),
    ),
  generateQuestions: (body) => unwrap(http.post('/admin/tests/generate-questions', body, { timeout: 120_000 })),
  audienceOptions: () => unwrap(http.get('/admin/tests/audience-options')),
  audiencePreview: (audience) => unwrap(http.post('/admin/tests/audience-preview', { audience })),
};

export const healthApi = {
  ready: () => fetch('/api/health/ready').then((r) => r.json()),
};

/* ---------- Organizations ---------- */
export const organizationApi = {
  list: (params) => unwrap(http.get('/organizations', { params: clean(params) })),
  search: (params) => unwrap(http.get('/organizations/search', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/organizations/${id}`)),
  create: (body) => unwrap(http.post('/organizations', body)),
  update: (id, body) => unwrap(http.put(`/organizations/${id}`, body)),
  remove: (id) => unwrap(http.delete(`/organizations/${id}`)),
  members: (id, params) => unwrap(http.get(`/organizations/${id}/members`, { params: clean(params) })),
  addMember: (id, body) => unwrap(http.post(`/organizations/${id}/members`, body)),
  updateMember: (id, userId, body) => unwrap(http.put(`/organizations/${id}/members/${userId}`, body)),
  removeMember: (id, userId) => unwrap(http.delete(`/organizations/${id}/members/${userId}`)),
  submitVerification: (id, body) => unwrap(http.post(`/organizations/${id}/verification`, body)),
  verificationRequests: (params) => unwrap(http.get('/organizations/verification-requests', { params: clean(params) })),
  reviewVerification: (id, body) => unwrap(http.post(`/organizations/verification-requests/${id}/review`, body)),
  stats: (id) => unwrap(http.get(`/organizations/${id}/stats`)),
};

/* ---------- Challenges ---------- */
export const challengeApi = {
  list: (params) => unwrap(http.get('/challenges', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/challenges/${id}`)),
  create: (body) => unwrap(http.post('/challenges', body)),
  update: (id, body) => unwrap(http.put(`/challenges/${id}`, body)),
  remove: (id) => unwrap(http.delete(`/challenges/${id}`)),
  apply: (id, body) => unwrap(http.post(`/challenges/${id}/apply`, body)),
  withdraw: (id) => unwrap(http.delete(`/challenges/${id}/apply`)),
  myApplications: () => unwrap(http.get('/challenges/my-applications')),
  applications: (id, params) => unwrap(http.get(`/challenges/${id}/applications`, { params: clean(params) })),
  reviewApplication: (id, applicationId, body) => unwrap(http.post(`/challenges/${id}/applications/${applicationId}/review`, body)),
  stats: (id) => unwrap(http.get(`/challenges/${id}/stats`)),
};

/* ---------- Projects ---------- */
export const projectApi = {
  list: (params) => unwrap(http.get('/projects', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/projects/${id}`)),
  createForChallenge: (challengeId, body) => unwrap(http.post(`/projects/challenges/${challengeId}`, body)),
  update: (id, body) => unwrap(http.put(`/projects/${id}`, body)),
  remove: (id) => unwrap(http.delete(`/projects/${id}`)),
  createMilestone: (id, body) => unwrap(http.post(`/projects/${id}/milestones`, body)),
  listMilestones: (id) => unwrap(http.get(`/projects/${id}/milestones`)),
  updateMilestone: (milestoneId, body) => unwrap(http.put(`/projects/milestones/${milestoneId}`, body)),
  stats: (id) => unwrap(http.get(`/projects/${id}/stats`)),
};

/* ---------- Submissions ---------- */
export const submissionApi = {
  list: (params) => unwrap(http.get('/submissions', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/submissions/${id}`)),
  create: (body) => unwrap(http.post('/submissions', body)),
  update: (id, body) => unwrap(http.put(`/submissions/${id}`, body)),
  remove: (id) => unwrap(http.delete(`/submissions/${id}`)),
  review: (id, body) => unwrap(http.post(`/submissions/${id}/review`, body)),
  mine: () => unwrap(http.get('/submissions/mine')),
};

/* ---------- Reviews ---------- */
export const reviewApi = {
  list: (params) => unwrap(http.get('/reviews', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/reviews/${id}`)),
  create: (body) => unwrap(http.post('/reviews', body)),
  update: (id, body) => unwrap(http.put(`/reviews/${id}`, body)),
  remove: (id) => unwrap(http.delete(`/reviews/${id}`)),
  mine: () => unwrap(http.get('/reviews/mine')),
};

/* ---------- Portfolios ---------- */
export const portfolioApi = {
  list: (params) => unwrap(http.get('/portfolios', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/portfolios/${id}`)),
  create: (body) => unwrap(http.post('/portfolios', body)),
  update: (id, body) => unwrap(http.put(`/portfolios/${id}`, body)),
  remove: (id) => unwrap(http.delete(`/portfolios/${id}`)),
  mine: () => unwrap(http.get('/portfolios/mine')),
  publicForUser: (userId) => unwrap(http.get(`/portfolios/user/${userId}`)),
  skillEvidence: (params) => unwrap(http.get('/portfolios/skill-evidence', { params: clean(params) })),
  createSkillEvidence: (body) => unwrap(http.post('/portfolios/skill-evidence', body)),
  updateSkillEvidence: (id, body) => unwrap(http.put(`/portfolios/skill-evidence/${id}`, body)),
  removeSkillEvidence: (id) => unwrap(http.delete(`/portfolios/skill-evidence/${id}`)),
  verifySkillEvidence: (id) => unwrap(http.post(`/portfolios/skill-evidence/${id}/verify`)),
};

/* ---------- Industry Pulse ---------- */
export const industryPulseApi = {
  list: (params) => unwrap(http.get('/industry-pulse', { params: clean(params) })),
  get: (slug) => unwrap(http.get(`/industry-pulse/${slug}`)),
  create: (body) => unwrap(http.post('/industry-pulse', body)),
  update: (slug, body) => unwrap(http.put(`/industry-pulse/${slug}`, body)),
  remove: (slug) => unwrap(http.delete(`/industry-pulse/${slug}`)),
  featured: (limit) => unwrap(http.get('/industry-pulse/featured', { params: { limit } })),
  moderate: (slug, body) => unwrap(http.post(`/industry-pulse/${slug}/moderate`, body)),
  moderation: (params) => unwrap(http.get('/industry-pulse/moderation', { params: clean(params) })),
};

/* ---------- Tags ---------- */
export const tagApi = {
  list: (params) => unwrap(http.get('/tags', { params: clean(params) })),
  search: (q, limit) => unwrap(http.get('/tags/search', { params: { q, limit } })),
  get: (slug) => unwrap(http.get(`/tags/${slug}`)),
  create: (body) => unwrap(http.post('/tags', body)),
  update: (slug, body) => unwrap(http.put(`/tags/${slug}`, body)),
  remove: (slug) => unwrap(http.delete(`/tags/${slug}`)),
  merge: (slug, body) => unwrap(http.post(`/tags/${slug}/merge`, body)),
};

/* ---------- Admission ---------- */
export const admissionApi = {
  institutions: (params) => unwrap(http.get('/admission/institutions', { params: clean(params) })),
  createInstitution: (body) => unwrap(http.post('/admission/institutions', body)),
  createProgramme: (body) => unwrap(http.post('/admission/programmes', body)),
  knowledge: (params) => unwrap(http.get('/admission/knowledge', { params: clean(params) })),
  createKnowledge: (body) => unwrap(http.post('/admission/knowledge', body)),
  approveKnowledge: (id) => unwrap(http.post(`/admission/knowledge/${id}/approve`)),
  institution: (id) => unwrap(http.get(`/admission/institutions/${id}`)),
  programmes: (params) => unwrap(http.get('/admission/programmes', { params: clean(params) })),
  chat: (body) => unwrap(http.post('/admission/chat', body)),
  myApplications: () => unwrap(http.get('/admission/my-applications')),
  apply: (body) => unwrap(http.post('/admission/apply', body)),
  quota: () => unwrap(http.get('/ai/quota')),
};

/* ---------- Academic ---------- */
export const academicApi = {
  profile: () => unwrap(http.get('/academic/profile/me')),
  profileUpdate: (body) => unwrap(http.post('/academic/profile/me', body)),
  departments: (params) => unwrap(http.get('/academic/departments', { params: clean(params) })),
  terms: (params) => unwrap(http.get('/academic/terms', { params: clean(params) })),
  subjects: (params) => unwrap(http.get('/academic/subjects', { params: clean(params) })),
  records: (body) => unwrap(http.post('/academic/records', body)),
  attendance: (body) => unwrap(http.post('/academic/attendance', body)),
  manageQuery: (body) => unwrap(http.post('/academic/manage/query', body)),
  manageStudents: (params) => unwrap(http.get('/academic/manage/students', { params: clean(params) })),
  manageStats: () => unwrap(http.get('/academic/manage/stats')),
  mySummary: () => unwrap(http.get('/academic/me/summary')),
};

/* ---------- Performance ---------- */
export const performanceApi = {
  predict: (body) => unwrap(http.post('/performance/predict', body)),
  list: (params) => unwrap(http.get('/performance', { params: clean(params) })),
  myLatest: () => unwrap(http.get('/performance/my-latest')),
};

/* ---------- Resume ---------- */
export const resumeApi = {
  upload: (body) => unwrap(http.post('/resume/upload', body)),
  documents: () => unwrap(http.get('/resume/documents')),
  analyze: (body) => unwrap(http.post('/resume/analyze', body)),
  analyses: (params) => unwrap(http.get('/resume/analyses', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/resume/analyses/${id}`)),
};

/* ---------- Career ---------- */
export const careerApi = {
  roles: (params) => unwrap(http.get('/career/roles', { params: clean(params) })),
  recommend: (body) => unwrap(http.post('/career/recommend', body)),
  recommendations: (params) => unwrap(http.get('/career/recommendations', { params: clean(params) })),
  assessSkill: (body) => unwrap(http.post('/career/skill-assess', body)),
  skillAssessments: () => unwrap(http.get('/career/skill-assessments')),
};

/* ---------- Learning ---------- */
export const learningApi = {
  generate: (body) => unwrap(http.post('/learning/generate', body)),
  list: (params) => unwrap(http.get('/learning', { params: clean(params) })),
  get: (id) => unwrap(http.get(`/learning/${id}`)),
  resources: (params) => unwrap(http.get('/learning/resources', { params: clean(params) })),
  activities: (params) => unwrap(http.get('/learning/activities', { params: clean(params) })),
  logActivity: (body) => unwrap(http.post('/learning/activities', body)),
};

/* ---------- Interview ---------- */
export const interviewApi = {
  createSession: (body) => unwrap(http.post('/interview/session', body)),
  generateQuestions: (body) => unwrap(http.post('/interview/questions', body)),
  sessions: (params) => unwrap(http.get('/interview/sessions', { params: clean(params) })),
  getSession: (id) => unwrap(http.get(`/interview/sessions/${id}`)),
  submitResponse: (body) => unwrap(http.post('/interview/response', body)),
  completeSession: (id) => unwrap(http.post(`/interview/sessions/${id}/complete`)),
  reports: (params) => unwrap(http.get('/interview/reports', { params: clean(params) })),
};

/* ---------- AI Agents (ECC-enhanced orchestration layer) ---------- */
export const aiAgentApi = {
  agents: () => unwrap(http.get('/ai-agents/agents')),
  agentInfo: (agent) => unwrap(http.get(`/ai-agents/agents/${agent}`)),
  run: (body) => unwrap(http.post('/ai-agents/run', body)),
  runParallel: (body) => unwrap(http.post('/ai-agents/run/parallel', body)),
};

/** Triggers a browser download for a blob response. */
export function downloadBlob(response, fallbackName) {
  const disposition = response.headers?.['content-disposition'] || '';
  const name = disposition.match(/filename="?([^"]+)"?/)?.[1] || fallbackName;
  const url = URL.createObjectURL(response.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
