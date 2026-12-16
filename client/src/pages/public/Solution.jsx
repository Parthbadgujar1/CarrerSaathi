import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Bot, Brain, ClipboardList, FileText, GraduationCap, LineChart, Mic, School, ShieldCheck, Target } from 'lucide-react';
import { useDocumentTitle } from '../../hooks';
import { Button } from '../../components/ui';

/** The seven areas of the hackathon problem statement, mapped to what is built and how the AI works. */
const AREAS = [
  {
    icon: School, title: 'AI Admission Assistant', to: '/admission/chat',
    what: 'Answers admission questions (eligibility, fees, documents, deadlines) from approved institution documents and cites its sources.',
    how: 'Retrieval-augmented generation: BM25 ranking over approved passages → grounded answer → optional LLM rewrite that may use only the retrieved facts. If nothing relevant exists it says so instead of guessing.',
  },
  {
    icon: ClipboardList, title: 'Smart Student Management', to: '/academic',
    what: 'Staff ask plain-English questions ("students with attendance below 75%") over departments, terms, attendance and marks; mentors only ever see their own mentees.',
    how: 'Natural-language filter over structured academic data with role-based access control and an audit trail.',
  },
  {
    icon: LineChart, title: 'Student Performance Prediction', to: '/performance',
    what: 'Predicts the final score and risk band (on track / moderate / needs attention) and explains which factors cost the most points.',
    how: 'Trained scikit-learn models (logistic regression classifier + ridge regressor) on a documented 3,000-record dataset. 84% accuracy vs 59% for the old rule formula; MAE 4.3 points. Falls back to a statistical baseline if the ML service is offline.',
  },
  {
    icon: FileText, title: 'AI Resume Analyzer', to: '/resume',
    what: 'Scores a resume (sections, skills, measurable achievements) and compares it with a job description, listing the missing skills.',
    how: 'Explainable scoring + hybrid job match: 65% required-skill coverage and 35% TF-IDF cosine similarity. Optional LLM adds up to four grounded suggestions.',
  },
  {
    icon: Target, title: 'Career Recommendation Engine', to: '/career',
    what: 'Ranks careers for a student and explains every score with matched and missing skills.',
    how: 'Transparent weighted model over interests, skills, tracks and academic signals — every recommendation shows its reasoning.',
  },
  {
    icon: BookOpen, title: 'Personalized Learning Path Generator', to: '/learning',
    what: 'Builds a week-by-week plan for a target role from the student’s current skills and the curated resource library.',
    how: 'Skill-gap analysis against the role, resources sequenced by prerequisite, progress tracked per activity.',
  },
  {
    icon: Mic, title: 'AI Interview Preparation Assistant', to: '/interview',
    what: 'Generates role-specific questions, scores typed answers on structure, relevance and depth, and shows a model answer.',
    how: 'Rubric-based evaluator (keyword coverage, STAR structure, length, specificity) with improvement tips per question.',
  },
];

export default function Solution() {
  useDocumentTitle('AI solution');
  return (
    <div className="container" style={{ padding: '32px 0 64px' }}>
      <header style={{ maxWidth: 820 }}>
        <p className="small bold" style={{ color: 'var(--primary)', margin: 0 }}>SVC Buildathon 2026 · Problem Statement 01</p>
        <h1 style={{ marginTop: 6 }}>AI-Powered Education &amp; Career Intelligence Platform</h1>
        <p className="muted">
          CareerSaathi follows a student from admission to their first job. All seven areas of the problem statement are implemented end to end —
          each runs on its own explainable model, and none of them blocks the app if an external AI provider is unavailable.
        </p>
        <div className="row" style={{ '--gap': '10px', flexWrap: 'wrap' }}>
          <Button variant="primary" to="/login" iconRight={ArrowRight}>Try it (demo sign-in)</Button>
          <Button to="/roadmaps">Browse the roadmap library</Button>
        </div>
      </header>

      <section aria-label="The seven AI modules" className="grid-2" style={{ marginTop: 32, alignItems: 'stretch' }}>
        {AREAS.map((a, i) => (
          <article key={a.title} className="card stack" style={{ '--gap': '8px' }}>
            <div className="row" style={{ '--gap': '10px' }}>
              <span className="stat-icon" aria-hidden="true"><a.icon /></span>
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>{i + 1}. {a.title}</h2>
            </div>
            <p className="small mb-0">{a.what}</p>
            <p className="small muted mb-0"><strong>How it works:</strong> {a.how}</p>
            <div><Link to={a.to} className="small bold">Open the module →</Link></div>
          </article>
        ))}
      </section>

      <section style={{ marginTop: 32 }} className="grid-3">
        <div className="card"><Brain aria-hidden="true" /><h3>Three engines, one quota</h3><p className="small muted mb-0">Free self-made models for the core features, an optional trained Python ML service, and LLM providers (Gemini, Groq, OpenAI) with key rotation and automatic fallback — metered by one admin-set daily limit.</p></div>
        <div className="card"><ShieldCheck aria-hidden="true" /><h3>Privacy by design</h3><p className="small muted mb-0">Role-based access everywhere, mentors see only their mentees, encrypted wellness journals, data export and deletion, audit log.</p></div>
        <div className="card"><GraduationCap aria-hidden="true" /><h3>Beyond the brief</h3><p className="small muted mb-0">Industry challenges with verified partners, project reviews and a portfolio, mentors, live sessions, tests, wellness support and an opportunity tracker.</p></div>
      </section>
      <p className="small muted" style={{ marginTop: 24 }}><Bot size={14} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> Built by Parth Badgujar.</p>
    </div>
  );
}
