# CareerSaathi — AI-Powered Education & Career Intelligence Platform

> Built by **Parth Badgujar** for the **SVC Tech AI Buildathon 2026 — Problem Statement 01**.

CareerSaathi follows a student from **admission to their first job**. It implements all seven areas of the problem statement end to end, on top of a complete, secure web platform (roles, mentors, roadmaps, opportunities, tests, wellness, industry challenges).

| # | Problem-statement area | Where | How the AI works |
|---|---|---|---|
| 1 | **AI Admission Assistant** | *Career tools → Admission assistant* | BM25 retrieval over approved institution passages → grounded answer with sources + confidence; optional LLM rewrite restricted to retrieved facts; refuses to guess |
| 2 | **Smart Student Management** | *Staff → Academic* | Plain-English queries ("students with attendance below 75%") over attendance/marks, role-scoped (mentors see only their mentees) |
| 3 | **Student Performance Prediction** | *Career tools → Performance* | **Trained scikit-learn models** (classifier + regressor) served by a FastAPI service; explains the factors costing the most points; falls back to a statistical baseline |
| 4 | **AI Resume Analyzer** | *Career tools → Resume analyzer* | Section/skill/achievement scoring + hybrid job match (65 % skill coverage, 35 % TF-IDF cosine) |
| 5 | **Career Recommendation Engine** | *Career tools → Career match* | Transparent weighted model over skills, interests, degree/track; every score is explained |
| 6 | **Personalized Learning Path** | *Career tools → Learning path* | Skill-gap analysis → week-by-week plan sequenced from the resource library |
| 7 | **AI Interview Preparation** | *Career tools → Interview practice* | Role-aware question bank (53 questions) + rubric evaluator (relevance, structure/STAR, specificity, depth) with model answers |

Open **/solution** in the running app for this mapping with "Open the module" links.

## Screenshots

| | |
|---|---|
| ![Student dashboard](docs/screenshots/05_student_dashboard.jpg) | ![Admission assistant](docs/screenshots/08_admission_assistant.jpg) |
| ![Performance prediction](docs/screenshots/09_performance_prediction.jpg) | ![Resume analyzer](docs/screenshots/10_resume_analyzer.jpg) |
| ![Career match](docs/screenshots/11_career_recommendations.jpg) | ![Learning path](docs/screenshots/12_learning_path.jpg) |
| ![Interview practice](docs/screenshots/13_interview_feedback.jpg) | ![Student management](docs/screenshots/19_student_management.jpg) |

More in `docs/screenshots/`. Full project documentation (architecture, models, dataset, APIs, challenges): [`docs/CareerSaathi-Project-Documentation.pdf`](docs/CareerSaathi-Project-Documentation.pdf).

## Quick start (judges)

**Option A — Docker (one command, includes MongoDB, the ML service and demo data)**

```bash
docker compose up --build
# open http://localhost:5000  → use the one-click demo buttons on the sign-in page
```

**Option B — run locally**

```bash
# 1. MongoDB 6+ must be running (or use an Atlas URI)
cd server && cp .env.example .env        # set JWT_ACCESS_SECRET and DATA_ENCRYPTION_KEY (see comments inside)
npm install
npm run seed && npm run seed:demo        # demo users + academic data + admission knowledge
cd ../client && npm install && npm run build
cd ../server && DEMO_MODE=true npm start # serves API + built UI on http://localhost:5000

# optional — the trained ML model for performance prediction
cd ../ml-service && pip install -r requirements.txt && uvicorn main:app --port 8000
# then start the API with PYTHON_ML_URL=http://localhost:8000
```

**Demo accounts** (created by the seed, shown as one-click buttons when `DEMO_MODE=true`)

| Role | Email | Password |
|---|---|---|
| Student | student@careersaathi.test | Student@12345 |
| Mentor | mentor@careersaathi.test | Mentor@12345 |
| Admin | admin@careersaathi.test | Admin@12345 |
| Industry partner | partner@careersaathi.test | Student@12345 |

All data is fictional. **Never set `DEMO_MODE=true` on a real deployment.**

## Architecture

```
React 19 + Vite (SPA)  ──HTTPS/JSON + Socket.IO──►  Express 5 API  ──►  MongoDB
                                                      │   │
                                                      │   └─► ML service (FastAPI + scikit-learn): performance prediction
                                                      └─► LLM providers (Gemini · Groq · OpenAI) — optional, key-pooled, metered
```

* `client/` React SPA — role-based dashboards, hubs with tab navigation, accessible UI, dark mode
* `server/` Express API — modules per feature (`src/modules/*`), services (`src/services`), self-made models (`src/services/ai`), jobs, realtime
* `ml-service/` dataset generator, training script, metrics, FastAPI service, tests
* `docs/` API reference and deployment guides

### AI engines — three layers, one daily quota
1. **Self-made models** — free and unlimited (resume, career, learning, interview, admission retrieval, baseline prediction)
2. **Trained Python ML service** — performance prediction (optional; 4 s timeout then automatic fallback)
3. **LLM providers** — optional polish and chat; key rotation, circuit breakers, cache; metered by an admin-set limit

The app is fully functional with **no API keys at all**.

## Machine-learning details (performance prediction)

* Dataset: `ml-service/data/student_performance.csv` — 3,000 **synthetic** records generated by `generate_dataset.py` from a documented causal story (hidden ability + conscientiousness → attendance, study hours, marks; final score = noisy function; the risk label comes from the *outcome*, not a rule on the inputs). Replace it with an anonymised institutional export and run `python train.py`.
* Models compared with 5-fold CV; best refit and evaluated on a held-out 20 %.
* Held-out results: **risk classifier 83.7 % accuracy (macro-F1 0.79) vs 58.7 % for the earlier rule formula**; **score regressor MAE 4.3 points, R² 0.85** vs 11.4 for a mean baseline. See `ml-service/models/metrics.json` and `ml-service/figures/`.
* Honest limits: the data is synthetic and mostly linear, so a linear model wins; real campus data will need re-validation and fairness checks.

```bash
cd ml-service && python generate_dataset.py && python train.py && pytest -q
```

## Tests

```bash
cd server
npm run smoke          # 180 end-to-end checks (auth, roles, sessions, tests, exports, security)
npm run smoke:collab   # 60+ checks: authorization/privacy, partner flow, opportunity tracker, all seven AI areas
```

Both run against a live server + MongoDB (see `server/tests/`).

## Security & privacy highlights

JWT access tokens + rotating refresh cookies with reuse detection; account lockout; role- and ownership-checked services (no client-supplied ids are trusted); mentors limited to their mentees; AES-encrypted wellness journals; rate limits; input sanitisation; CSP/Helmet; spreadsheet-injection-safe exports; audit log; data export/deletion.

## Configuration

See `server/.env.example` and `client/.env.example` (no secrets are committed). Deployment guides: `docs/DEPLOYMENT-RAILWAY.md`, `docs/DEPLOYMENT-HOSTINGER.md`. Endpoint index: `docs/API.md`.

## License

MIT © 2026 Parth Badgujar
