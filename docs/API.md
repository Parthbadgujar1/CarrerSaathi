# CareerSaathi API reference (v1)

Base URL: `/api/v1`. JSON in, JSON out.

- **Success:** `{ "success": true, "data": …, "message"?: "…" }`
- **Error:** `{ "success": false, "error": { "code", "message", "details"?: [{ field, message }], "requestId" } }`
- **Auth:** send `Authorization: Bearer <accessToken>` (15-minute JWT). Refresh with `POST /auth/refresh`, which uses the httpOnly
  `cs_rt` cookie and requires the header `X-Requested-With: XMLHttpRequest`.
- **Paginated lists** take `?page&limit` and return `{ items, pagination: { page, limit, total, pages } }`.
- **Role tags** below: 🎓 student · 🧭 mentor · 🛡 admin · 🌐 public.

## Health
| Method | Path | Notes |
|---|---|---|
| GET | `/api/health` | Liveness (never touches the DB) |
| GET | `/api/health/ready` | Database, email, AI, realtime and process checks. Returns `503` when the DB is down |

## Auth `/auth`
| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/register` | 🌐 | Student sign-up. `consents.terms` must be `true`. `utm` is optional |
| POST | `/mentor-apply` | 🌐 | Mentor application (pending until an admin approves) |
| POST | `/login` | 🌐 | `{ email, password, remember }`. Locks for 15 min after 5 failures |
| POST | `/refresh` · `/logout` | cookie | Rotating refresh token |
| POST | `/logout-all` | any | Revokes every session |
| GET | `/me` | any | Current user |
| POST | `/forgot-password` · `/reset-password` | 🌐 | Reset link is single-use and valid for 30 min |
| POST | `/verify-email` · `/resend-verification` | 🌐 / any | |
| POST | `/accept-invite` | 🌐 | Activates an invited mentor or admin |
| POST | `/change-password` | any | Returns a fresh access token; signs out other devices |

## Users `/users`
`PATCH /me` (profile) · `PATCH /me/preferences` · `GET /me/sessions` · `DELETE /me/sessions/:id` · `GET /me/export` (JSON download) ·
`POST /me/deletion` `{ password, reason }` · `POST /unsubscribe` `{ token }` 🌐

## Students `/students` 🎓
`GET /me/dashboard` · `GET|PUT /me/career-kit` · `GET|PUT /me/resume` · `GET /me/mentor-notes`

## Roadmaps `/roadmaps`
| Method | Path | Who |
|---|---|---|
| GET | `/` `?q&category` · `/:slug` · `/quiz` | 🌐 (`/:slug` adds progress and skill gap when signed in) |
| GET | `/me/enrollments` | any |
| POST | `/recommend` `{ answers }` | any |
| POST | `/generate` `{ fields[], level, hoursPerWeek, timelineMonths, goal, forceAI }` | any. Response `source` is `library`, `cache` or `ai` |
| POST | `/save-draft` `{ draftKey }` | 🎓 |
| POST / DELETE | `/:id/enroll` | 🎓 |
| PATCH | `/:id/steps` `{ key, done }` | 🎓 |
| GET / POST / PUT / DELETE | `/admin/all`, `/admin`, `/admin/:id` | 🛡 |

## AI `/ai`
`POST /chat` `{ message, history[] }` → `{ reply, source: ai|cache|rules }` · `GET /quota`

## Opportunities `/opportunities`
`GET /` `?q&type&source&track&forMe&page` · `GET /:id` · `GET /external` · `GET /applications/me` 🎓 ·
`PUT|DELETE /:id/application` 🎓 `{ status: saved|applied|interview|offer|rejected, notes }` ·
`GET /manage` 🧭🛡 · `POST /` · `PUT /:id` · `DELETE /:id` 🧭🛡 (mentors can change only their own posts)

## Sessions `/meetings`
`GET /` `?when=upcoming|past&hosted` · `GET /:id` (join details open 15 min before the start) · `POST /:id/rsvp` ·
`POST /` · `PUT /:id` · `POST /:id/cancel` 🧭🛡.
Audiences: `all`, `students`, `mentors`, `tracks`, `mentees`, `users`. Mentors cannot target `all` or `mentors`.

## Mentorship `/mentorship`
`GET /mentors` 🎓 · `POST /requests` 🎓 · `GET /mine` · `POST /:id/respond` 🧭 · `POST /:id/end` ·
`GET /students` `?scope=mine|all` 🧭 · `GET /students/:id` 🧭 · `POST /students/:id/notes` 🧭 · `PATCH|DELETE /notes/:id`

## Chat `/chat`
`GET /conversations` · `POST /direct` `{ userId }` (allowed once a mentorship is active, or for admins) ·
`GET /conversations/:id/messages` `?before` · `POST /conversations/:id/messages` (REST fallback) · `POST /conversations/:id/read` · `DELETE /messages/:id`

Socket.IO (same origin, `auth: { token }`):
- client → server: `chat:join`, `chat:leave`, `chat:send` (with ack), `chat:typing`
- server → client: `chat:message`, `chat:deleted`, `chat:typing`, `notification:new`

## Communities `/communities`
`GET /` `?q&track&joined&status` · `POST /` · `GET /:id` · `POST /:id/join` · `POST /:id/leave` · `PATCH /:id` (moderator or 🛡)

## Wellness `/wellness` 🎓
`GET /` `?days` · `PUT /today` · `GET /resources`

## Notifications `/notifications`
`GET /` · `GET /unread-count` · `POST /read-all` · `POST /:id/read`

## Admin `/admin` 🛡
| Area | Endpoints |
|---|---|
| Dashboard | `GET /stats` |
| Students & users | `GET /students` (filters: `q`, `college`, `degree`, `track`, `graduationYear`, `status`, `verified`, `from`, `to`, `sort`) · `GET /students/export-fields` · `POST /students/export` `{ filters, fields[], ids[] }` → `.xlsx` · `GET /users/:id` · `PATCH /users/:id/status` · `DELETE /users/:id` · `POST /mentorships` (assign mentor) |
| Mentors & admins | `GET /mentors` · `POST /mentors` (invite) · `POST /mentors/:id/approve` · `POST /mentors/:id/reject` · `POST /users/:id/resend-invite` · `POST /admins` |
| Settings | `GET|PATCH /settings` · `POST /announcements` |
| Records | `GET /audit-logs` · `GET|PATCH /contact-messages` · `GET /deletion-requests` · `POST /deletion-requests/:id/process` · `GET /emails` · `POST /emails/:id/retry` |
| AI | `GET /ai` · `POST /ai/test` · `DELETE /ai/cache` |

## Public `/public` 🌐
`GET /stats` · `GET /config` · `POST /contact` (honeypot, rate-limited) · `GET /search?q`

## Error codes (selection)
`VALIDATION_ERROR` 400 · `UNAUTHORIZED` / `TOKEN_EXPIRED` / `SESSION_REVOKED` 401 · `FORBIDDEN` / `ACCOUNT_PENDING` / `CSRF` 403 ·
`NOT_FOUND` / `ROUTE_NOT_FOUND` 404 · `DUPLICATE` 409 · `PAYLOAD_TOO_LARGE` 413 · `ACCOUNT_LOCKED` 423 · `RATE_LIMITED` 429 ·
`DB_UNAVAILABLE` / `SERVER_BUSY` / `TIMEOUT` 503

## Tests, assessments & practice

### Student (`/api/v1/tests`, `/api/v1/practice`)
| Method | Path | Purpose |
|---|---|---|
| GET | `/tests` | Tests assigned to me (state: upcoming/open/closed, attempts left, best score) |
| POST | `/tests/:id/start` | Start or resume an attempt (server-owned deadline; answers never sent) |
| PUT | `/tests/attempts/:id/answers` | Autosave answers (`{answers:{questionId:choice\|null}}`) |
| POST | `/tests/attempts/:id/submit` | Grade and finish (idempotent); review follows the test's `showResults` policy |
| GET | `/tests/attempts/:id` | Resume payload while in progress, result afterwards |
| GET | `/tests/results/me` | My score history |
| GET | `/practice/options` | Roadmaps I follow + whether AI quizzes are available |
| POST | `/practice/generate` | AI quiz for a roadmap/phase/topic; falls back to a 1–5 confidence check without AI/quota |
| POST | `/practice/:id/submit`, GET `/practice/:id`, GET `/practice/history` | Score, review, per-roadmap trend |

### Admin (`/api/v1/admin/tests`)
`GET /template.xlsx` · `POST /parse-excel` (raw `.xlsx` bytes, `?format=csv` for CSV; preview only) · `POST /generate-questions` (AI; uses every configured key with automatic rotation) · `GET /audience-options` · `POST /audience-preview` · CRUD `GET|POST /`, `GET|PUT|DELETE /:id`, `PATCH /:id/status`, `POST /:id/duplicate` · `GET /:id/results` · `GET /:id/results.xlsx`.

Audience filters (degree, graduation year, current year, college, career track) combine with AND; empty means all active students. Questions are locked once any student has attempted. Expired attempts are auto-submitted by a background job.


---

## Endpoint index (auto-generated from the route files)

All `/api/v1` routes except health, public config/stats and login/register require a bearer access token; role rules are enforced per route and again in each service (students can only reach their own data, mentors only their mentees).

| Method | Path |
|---|---|
| `POST` | `/api/v1/auth/register` |
| `POST` | `/api/v1/auth/mentor-apply` |
| `POST` | `/api/v1/auth/login` |
| `POST` | `/api/v1/auth/refresh` |
| `POST` | `/api/v1/auth/logout` |
| `POST` | `/api/v1/auth/logout-all` |
| `GET` | `/api/v1/auth/me` |
| `POST` | `/api/v1/auth/forgot-password` |
| `POST` | `/api/v1/auth/reset-password` |
| `POST` | `/api/v1/auth/verify-email` |
| `POST` | `/api/v1/auth/resend-verification` |
| `POST` | `/api/v1/auth/accept-invite` |
| `POST` | `/api/v1/auth/change-password` |
| `POST` | `/api/v1/users/unsubscribe` |
| `PATCH` | `/api/v1/users/me` |
| `PATCH` | `/api/v1/users/me/preferences` |
| `GET` | `/api/v1/users/me/sessions` |
| `DELETE` | `/api/v1/users/me/sessions/:id` |
| `GET` | `/api/v1/users/me/export` |
| `POST` | `/api/v1/users/me/deletion` |
| `GET` | `/api/v1/students/me/dashboard` |
| `GET` | `/api/v1/students/me/progress` |
| `GET` | `/api/v1/students/me/career-kit` |
| `PUT` | `/api/v1/students/me/career-kit` |
| `GET` | `/api/v1/students/me/resume` |
| `PUT` | `/api/v1/students/me/resume` |
| `GET` | `/api/v1/students/me/mentor-notes` |
| `GET` | `/api/v1/roadmaps` |
| `GET` | `/api/v1/roadmaps/quiz` |
| `GET` | `/api/v1/roadmaps/me/enrollments` |
| `POST` | `/api/v1/roadmaps/quiz/generate` |
| `POST` | `/api/v1/roadmaps/recommend` |
| `POST` | `/api/v1/roadmaps/generate` |
| `POST` | `/api/v1/roadmaps/save-draft` |
| `POST` | `/api/v1/roadmaps/:id/enroll` |
| `DELETE` | `/api/v1/roadmaps/:id/enroll` |
| `PATCH` | `/api/v1/roadmaps/:id/steps` |
| `GET` | `/api/v1/roadmaps/admin/all` |
| `POST` | `/api/v1/roadmaps/admin/bulk` |
| `POST` | `/api/v1/roadmaps/admin` |
| `PUT` | `/api/v1/roadmaps/admin/:id` |
| `DELETE` | `/api/v1/roadmaps/admin/:id` |
| `GET` | `/api/v1/roadmaps/:slug` |
| `POST` | `/api/v1/ai/chat` |
| `GET` | `/api/v1/ai/quota` |
| `GET` | `/api/v1/opportunities` |
| `GET` | `/api/v1/opportunities/external` |
| `GET` | `/api/v1/opportunities/manage` |
| `GET` | `/api/v1/opportunities/applications/me` |
| `GET` | `/api/v1/opportunities/:id` |
| `POST` | `/api/v1/opportunities` |
| `PUT` | `/api/v1/opportunities/:id` |
| `DELETE` | `/api/v1/opportunities/:id` |
| `PUT` | `/api/v1/opportunities/:id/application` |
| `DELETE` | `/api/v1/opportunities/:id/application` |
| `GET` | `/api/v1/meetings` |
| `GET` | `/api/v1/meetings/:id` |
| `POST` | `/api/v1/meetings` |
| `PUT` | `/api/v1/meetings/:id` |
| `POST` | `/api/v1/meetings/:id/cancel` |
| `POST` | `/api/v1/meetings/:id/rsvp` |
| `GET` | `/api/v1/mentorship/mentors` |
| `POST` | `/api/v1/mentorship/requests` |
| `GET` | `/api/v1/mentorship/mine` |
| `POST` | `/api/v1/mentorship/:id/respond` |
| `POST` | `/api/v1/mentorship/:id/end` |
| `GET` | `/api/v1/mentorship/students` |
| `GET` | `/api/v1/mentorship/students/:id` |
| `POST` | `/api/v1/mentorship/students/:id/notes` |
| `PATCH` | `/api/v1/mentorship/notes/:id` |
| `DELETE` | `/api/v1/mentorship/notes/:id` |
| `GET` | `/api/v1/chat/conversations` |
| `POST` | `/api/v1/chat/direct` |
| `GET` | `/api/v1/chat/conversations/:id/messages` |
| `POST` | `/api/v1/chat/conversations/:id/messages` |
| `POST` | `/api/v1/chat/conversations/:id/read` |
| `DELETE` | `/api/v1/chat/messages/:id` |
| `GET` | `/api/v1/communities` |
| `POST` | `/api/v1/communities` |
| `GET` | `/api/v1/communities/:id` |
| `POST` | `/api/v1/communities/:id/join` |
| `POST` | `/api/v1/communities/:id/leave` |
| `PATCH` | `/api/v1/communities/:id` |
| `DELETE` | `/api/v1/communities/:id` |
| `DELETE` | `/api/v1/communities/:id/members/:userId` |
| `GET` | `/api/v1/wellness/resources` |
| `GET` | `/api/v1/wellness` |
| `PUT` | `/api/v1/wellness/today` |
| `GET` | `/api/v1/notifications` |
| `GET` | `/api/v1/notifications/unread-count` |
| `POST` | `/api/v1/notifications/read-all` |
| `POST` | `/api/v1/notifications/:id/read` |
| `GET` | `/api/v1/organizations` |
| `GET` | `/api/v1/organizations/search` |
| `GET` | `/api/v1/organizations/verification-requests` |
| `POST` | `/api/v1/organizations/verification-requests/:id/review` |
| `GET` | `/api/v1/organizations/:id` |
| `POST` | `/api/v1/organizations` |
| `PUT` | `/api/v1/organizations/:id` |
| `DELETE` | `/api/v1/organizations/:id` |
| `GET` | `/api/v1/organizations/:id/members` |
| `POST` | `/api/v1/organizations/:id/members` |
| `PUT` | `/api/v1/organizations/:id/members/:userId` |
| `DELETE` | `/api/v1/organizations/:id/members/:userId` |
| `POST` | `/api/v1/organizations/:id/verification` |
| `GET` | `/api/v1/organizations/:id/stats` |
| `GET` | `/api/v1/challenges` |
| `GET` | `/api/v1/challenges/my-applications` |
| `GET` | `/api/v1/challenges/:id` |
| `POST` | `/api/v1/challenges` |
| `PUT` | `/api/v1/challenges/:id` |
| `DELETE` | `/api/v1/challenges/:id` |
| `POST` | `/api/v1/challenges/:id/apply` |
| `GET` | `/api/v1/challenges/:id/applications` |
| `POST` | `/api/v1/challenges/:id/applications/:applicationId/review` |
| `DELETE` | `/api/v1/challenges/:id/apply` |
| `GET` | `/api/v1/challenges/:id/stats` |
| `POST` | `/api/v1/projects/challenges/:challengeId` |
| `GET` | `/api/v1/projects` |
| `GET` | `/api/v1/projects/:id` |
| `PUT` | `/api/v1/projects/:id` |
| `DELETE` | `/api/v1/projects/:id` |
| `POST` | `/api/v1/projects/:id/milestones` |
| `GET` | `/api/v1/projects/:id/milestones` |
| `PUT` | `/api/v1/projects/milestones/:milestoneId` |
| `GET` | `/api/v1/projects/:id/stats` |
| `POST` | `/api/v1/submissions` |
| `GET` | `/api/v1/submissions` |
| `GET` | `/api/v1/submissions/mine` |
| `GET` | `/api/v1/submissions/:id` |
| `PUT` | `/api/v1/submissions/:id` |
| `DELETE` | `/api/v1/submissions/:id` |
| `POST` | `/api/v1/submissions/:id/review` |
| `GET` | `/api/v1/reviews` |
| `GET` | `/api/v1/reviews/mine` |
| `GET` | `/api/v1/reviews/:id` |
| `POST` | `/api/v1/reviews` |
| `PUT` | `/api/v1/reviews/:id` |
| `DELETE` | `/api/v1/reviews/:id` |
| `GET` | `/api/v1/portfolios` |
| `POST` | `/api/v1/portfolios` |
| `GET` | `/api/v1/portfolios/mine` |
| `GET` | `/api/v1/portfolios/user/:userId` |
| `GET` | `/api/v1/portfolios/skill-evidence` |
| `GET` | `/api/v1/portfolios/:id` |
| `PUT` | `/api/v1/portfolios/:id` |
| `DELETE` | `/api/v1/portfolios/:id` |
| `POST` | `/api/v1/portfolios/skill-evidence` |
| `PUT` | `/api/v1/portfolios/skill-evidence/:id` |
| `DELETE` | `/api/v1/portfolios/skill-evidence/:id` |
| `POST` | `/api/v1/portfolios/skill-evidence/:id/verify` |
| `GET` | `/api/v1/industry-pulse` |
| `GET` | `/api/v1/industry-pulse/featured` |
| `GET` | `/api/v1/industry-pulse/moderation` |
| `GET` | `/api/v1/industry-pulse/:slug` |
| `POST` | `/api/v1/industry-pulse` |
| `PUT` | `/api/v1/industry-pulse/:slug` |
| `DELETE` | `/api/v1/industry-pulse/:slug` |
| `POST` | `/api/v1/industry-pulse/:slug/moderate` |
| `GET` | `/api/v1/tags` |
| `GET` | `/api/v1/tags/search` |
| `GET` | `/api/v1/tags/:slug` |
| `POST` | `/api/v1/tags` |
| `PUT` | `/api/v1/tags/:slug` |
| `DELETE` | `/api/v1/tags/:slug` |
| `POST` | `/api/v1/tags/:slug/merge` |
| `GET` | `/api/v1/admission/institutions` |
| `GET` | `/api/v1/admission/institutions/:id` |
| `GET` | `/api/v1/admission/programmes` |
| `POST` | `/api/v1/admission/institutions` |
| `POST` | `/api/v1/admission/programmes` |
| `POST` | `/api/v1/admission/knowledge` |
| `GET` | `/api/v1/admission/knowledge` |
| `POST` | `/api/v1/admission/knowledge/:id/approve` |
| `POST` | `/api/v1/admission/chat` |
| `POST` | `/api/v1/admission/apply` |
| `GET` | `/api/v1/admission/my-applications` |
| `POST` | `/api/v1/admission/applications/:id/review` |
| `GET` | `/api/v1/academic/departments` |
| `POST` | `/api/v1/academic/departments` |
| `GET` | `/api/v1/academic/terms` |
| `POST` | `/api/v1/academic/terms` |
| `GET` | `/api/v1/academic/subjects` |
| `POST` | `/api/v1/academic/subjects` |
| `GET` | `/api/v1/academic/profile/me` |
| `POST` | `/api/v1/academic/profile/me` |
| `POST` | `/api/v1/academic/records` |
| `POST` | `/api/v1/academic/attendance` |
| `POST` | `/api/v1/academic/manage/query` |
| `GET` | `/api/v1/academic/manage/students` |
| `GET` | `/api/v1/academic/me/summary` |
| `GET` | `/api/v1/academic/manage/stats` |
| `POST` | `/api/v1/performance/predict` |
| `GET` | `/api/v1/performance` |
| `GET` | `/api/v1/performance/my-latest` |
| `POST` | `/api/v1/resume/upload` |
| `GET` | `/api/v1/resume/documents` |
| `POST` | `/api/v1/resume/analyze` |
| `GET` | `/api/v1/resume/analyses` |
| `GET` | `/api/v1/resume/analyses/:id` |
| `GET` | `/api/v1/career/roles` |
| `POST` | `/api/v1/career/roles` |
| `POST` | `/api/v1/career/recommend` |
| `GET` | `/api/v1/career/recommendations` |
| `POST` | `/api/v1/career/skill-assess` |
| `GET` | `/api/v1/career/skill-assessments` |
| `POST` | `/api/v1/learning/generate` |
| `GET` | `/api/v1/learning` |
| `GET` | `/api/v1/learning/resources` |
| `GET` | `/api/v1/learning/activities` |
| `GET` | `/api/v1/learning/:id` |
| `POST` | `/api/v1/learning/resources` |
| `POST` | `/api/v1/learning/activities` |
| `POST` | `/api/v1/interview/session` |
| `POST` | `/api/v1/interview/questions` |
| `GET` | `/api/v1/interview/sessions` |
| `GET` | `/api/v1/interview/sessions/:id` |
| `POST` | `/api/v1/interview/response` |
| `POST` | `/api/v1/interview/sessions/:id/complete` |
| `GET` | `/api/v1/interview/reports` |
| `GET` | `/api/v1/ai-agents/agents` |
| `GET` | `/api/v1/ai-agents/agents/:agent` |
| `POST` | `/api/v1/ai-agents/run` |
| `POST` | `/api/v1/ai-agents/run/parallel` |
| `GET` | `/api/v1/admin/tests/template.xlsx` |
| `POST` | `/api/v1/admin/tests/parse-excel` |
| `POST` | `/api/v1/admin/tests/generate-questions` |
| `GET` | `/api/v1/admin/tests/audience-options` |
| `POST` | `/api/v1/admin/tests/audience-preview` |
| `GET` | `/api/v1/admin/tests` |
| `POST` | `/api/v1/admin/tests` |
| `GET` | `/api/v1/admin/tests/:id` |
| `PUT` | `/api/v1/admin/tests/:id` |
| `PATCH` | `/api/v1/admin/tests/:id/status` |
| `POST` | `/api/v1/admin/tests/:id/duplicate` |
| `DELETE` | `/api/v1/admin/tests/:id` |
| `GET` | `/api/v1/admin/tests/:id/results` |
| `GET` | `/api/v1/admin/tests/:id/results.xlsx` |
| `GET` | `/api/v1/admin/stats` |
| `GET` | `/api/v1/admin/progress` |
| `GET` | `/api/v1/admin/students` |
| `GET` | `/api/v1/admin/students/export-fields` |
| `POST` | `/api/v1/admin/students/export` |
| `GET` | `/api/v1/admin/users/:id` |
| `PATCH` | `/api/v1/admin/users/:id/status` |
| `DELETE` | `/api/v1/admin/users/:id` |
| `POST` | `/api/v1/admin/mentorships` |
| `GET` | `/api/v1/admin/mentors` |
| `POST` | `/api/v1/admin/mentors` |
| `POST` | `/api/v1/admin/mentors/:id/approve` |
| `POST` | `/api/v1/admin/mentors/:id/reject` |
| `POST` | `/api/v1/admin/users/:id/resend-invite` |
| `POST` | `/api/v1/admin/admins` |
| `POST` | `/api/v1/admin/organization-users` |
| `GET` | `/api/v1/admin/settings` |
| `PATCH` | `/api/v1/admin/settings` |
| `POST` | `/api/v1/admin/announcements` |
| `GET` | `/api/v1/admin/audit-logs` |
| `GET` | `/api/v1/admin/contact-messages` |
| `PATCH` | `/api/v1/admin/contact-messages/:id` |
| `GET` | `/api/v1/admin/deletion-requests` |
| `POST` | `/api/v1/admin/deletion-requests/:id/process` |
| `GET` | `/api/v1/admin/emails` |
| `POST` | `/api/v1/admin/emails/:id/retry` |
| `GET` | `/api/v1/admin/ai` |
| `POST` | `/api/v1/admin/ai/test` |
| `DELETE` | `/api/v1/admin/ai/cache` |
| `GET` | `/api/v1/admin/ai/keys` |
| `POST` | `/api/v1/admin/ai/keys` |
| `DELETE` | `/api/v1/admin/ai/keys/:provider/:keyId` |
| `PATCH` | `/api/v1/admin/ai/models` |
| `PATCH` | `/api/v1/admin/users/:id` |
| `POST` | `/api/v1/admin/students` |
| `GET` | `/api/v1/public/stats` |
| `GET` | `/api/v1/public/config` |
| `POST` | `/api/v1/public/contact` |
| `GET` | `/api/v1/public/search` |
