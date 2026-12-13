# CareerSaathi — Investigation & Hardening Report

**Scope:** full project (Express 5 + MongoDB API, React 19 + Vite client, Docker/Railway deployment).
**Method:** built and ran the project against a real MongoDB 7, ran the original 110-check smoke suite as a baseline
(171/171 passing), read the server core (config, middleware, auth, tokens, models, AI layer, sockets) and the client core
(HTTP layer, auth store, routing, guards, dashboard, assistant), probed suspected issues against the running app, fixed
what was proven, and added regression checks. Result: **180 / 180 checks passing**, client build clean, `npm audit` 0 (client).

**Overall verdict:** well engineered. Validation, auth (refresh-token rotation with reuse detection, lockouts), encryption of
wellness data, AI provider fallbacks with caching and quotas, skeleton/empty/error states are all above typical student-project
level. The problems found were deployment- and real-world-edge-case issues, which is exactly what stops a good app from working
reliably in production.

## A. Fixed (each verified)

| # | Severity | Problem | Fix |
|---|---|---|---|
| 1 | **High** | Production runs with MongoDB `autoIndex` off and nothing created indexes, so the **unique email index and TTL cleanup indexes never existed in production** (duplicate accounts possible; sessions/tokens never expired from the DB). | `ensureIndexes()` runs once at startup (idempotent, background, logged). Verified in `NODE_ENV=production`. |
| 2 | **High** | CORS rejected requests with 403 whenever the site was opened through an address other than the configured one (www vs apex, custom domain next to platform domain, IP). Socket.IO had the same rule. | One shared rule (`config/cors.js`): configured origins **or** Origin host == request Host. Foreign origins still blocked (tested). |
| 3 | Medium | Missing `/assets/*.js` returned `200 text/html`. After a redeploy, cached pages got HTML instead of JavaScript and showed a blank screen. | Any missing path with a file extension is a real 404. |
| 4 | Medium | `sitemap.xml` was just the home page HTML; `robots.txt` had no sitemap. | Dynamic `sitemap.xml` (static pages + every published roadmap) and `robots.txt` with absolute URLs. Per-page meta description added. |
| 5 | Medium | **Excel formula injection:** free-text profile fields (college, branch…) were exported raw; `=HYPERLINK(...)` would execute when an admin opened the file. | `safeCell()` applied to student and test-result exports (tested with a hostile college name). |
| 6 | Medium | Roadmap resource URLs used zod `.url()`, which accepts `javascript:` and `data:`. | http(s)-only `httpUrl` schema (tested). |
| 7 | Medium | Dockerfile never passed `VITE_*` values into the build, so Railway deployments showed default business name/contact details. | `ARG`s added; documented. |
| 8 | Medium | A network blip or restart during page load was treated as "logged out" and bounced the student to login. | Bootstrap retries, then shows a "can't reach server — Try again" screen. Only a definite "no session" means guest. |
| 9 | Medium | Ask Saathi conversations (stress/career topics) persisted in `localStorage` on shared college computers. | Tab-only `sessionStorage`; also wiped on sign-out. |
| 10 | Low | AI daily quota reset at server-timezone midnight, not IST. | IST day boundary. |
| 11 | Low | 1,500 requests / 15 min per IP is easy to exhaust when a whole campus shares one public IP. | Default 4,000, configurable via `API_RATE_LIMIT`. |
| 12 | Medium | README claimed 0 vulnerabilities; audit showed several (some high). | Client **0**. Server: all high-severity cleared (override for `unzipper`); 5 moderate remain inside ExcelJS's zip *writer* (`glob`), not reachable from user input. |
| 13 | Medium | Bulk roadmap import in upsert mode replaced step keys, orphaning enrolled students' progress. | Existing keys are reused when a step title is unchanged (tested). |
| 14 | Low | A revoked session (sign-out everywhere, password change) kept its realtime socket open. | Sockets re-check their session every 2 minutes and disconnect when revoked. |
| 15 | Low | Shutdown waited on idle keep-alive connections. | `closeIdleConnections()` on shutdown. |
| 16 | Low | README had stray UTF-16 bytes and machine-specific notes; `start-local.ps1` had hardcoded `D:\` paths. | Cleaned; script auto-detects MongoDB and uses `./data` (override with `MONGOD_PATH`, `CS_DATA_DIR`). |

## B. Still open (recommended next)

1. **Not reviewed line-by-line:** the Wellness, Connect/communities, resume builder, mentor and admin client pages, and most
   individual server controllers were only sampled. Do a focused authorization review (can student A read student B's data?) on
   each remaining controller; the smoke suite covers the main role boundaries but not every endpoint.
2. **No live AI test:** no provider keys were available. Test each configured provider from Admin → System before launch.
3. **No browser/mobile visual testing and no load test.** Run Lighthouse on the public pages and a basic load test (k6/Artillery)
   against the deployed instance.
4. **AI daily quota is not atomic:** simultaneous requests can exceed it slightly (cost impact is small).
5. **bcrypt truncates passwords at 72 bytes;** the schema allows 128 characters. Cap at 72 bytes or pre-hash.
6. **AI-generated resource links** are restricted to known hosts but deep links can still 404; consider a periodic link checker.
7. **Single instance assumptions:** the scheduler and in-memory caches assume one replica (matches `railway.json`). If you scale
   out, move jobs behind a lock.
8. **Backups & monitoring:** enable MongoDB Atlas backups and an uptime monitor on `/api/health/ready`.

## C. Go-live checklist

- Set strong `JWT_ACCESS_SECRET` and `DATA_ENCRYPTION_KEY`, real SMTP, `CLIENT_URL` (https), and remove `SEED_*` demo accounts.
- Set the `VITE_*` business variables **before** the build; change later = redeploy.
- Confirm the log line **"Database indexes verified"** on first production boot (if an index fails, it names the collection —
  usually pre-existing duplicate emails that must be merged first).
- Upload the bulk roadmap file (`careersaathi-roadmaps-bulk.txt`); 30 roadmaps, validated against your parser and API.
