/**
 * ECC-inspired AI Agent Dashboard.
 *
 * Single entry point to all seven CareerSaathi AI agents:
 *   1. Career Recommendation
 *   2. Resume Analyzer
 *   3. Interview Preparation
 *   4. Admission Assistant
 *   5. Personalized Learning Path
 *   6. Performance Prediction
 *   7. Smart Student Management
 *
 * Uses the /ai-agents orchestration layer (plan → execute → verify)
 * with self-made models first, LLM as metered fallback.
 */

import { useState, useEffect } from 'react';
import { useAuth } from '../../store/auth.store';
import { aiAgentApi, admissionApi, academicApi, performanceApi, resumeApi, careerApi, learningApi, interviewApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, Badge, CardSkeleton, ErrorState } from '../../components/ui';
import toast from 'react-hot-toast';

const AGENTS = [
  {
    key: 'career',
    name: 'Career Recommendation',
    icon: '🎯',
    desc: 'Explainable career recommendations based on your profile, skills and goals.',
    module: 'career',
  },
  {
    key: 'resume',
    name: 'Resume Analyzer',
    icon: '📄',
    desc: 'Analyze your resume, extract skills, and match against job descriptions.',
    module: 'resume',
  },
  {
    key: 'interview',
    name: 'Interview Prep',
    icon: '💬',
    desc: 'Role-specific interview questions with AI answer evaluation and feedback.',
    module: 'interview',
  },
  {
    key: 'admission',
    name: 'Admission Assistant',
    icon: '🎓',
    desc: 'RAG-based admission guidance from approved institution documents.',
    module: 'admission',
  },
  {
    key: 'learning',
    name: 'Learning Path',
    icon: '📚',
    desc: 'Adaptive weekly learning plan based on your skill gaps and target role.',
    module: 'learning',
  },
  {
    key: 'performance',
    name: 'Performance Prediction',
    icon: '📈',
    desc: 'Predict academic risk from attendance, marks and assignments.',
    module: 'performance',
  },
  {
    key: 'student-management',
    name: 'Smart Student Mgmt',
    icon: '🏫',
    desc: 'Natural-language queries over authorized student records (faculty/admin).',
    module: 'academic',
  },
];

export function AIAgentDashboard() {
  const { user } = useAuth();
  const [agents, setAgents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    aiAgentApi.agents()
      .then((r) => setAgents(r.data.agents || AGENTS.map((a) => ({ key: a.key, name: a.name, domain: a.module, version: '1.0.0' }))))
      .catch(() => setAgents(AGENTS.map((a) => ({ key: a.key, name: a.name, domain: a.module, version: '1.0.0' }))))
      .finally(() => setIsLoading(false));
  }, []);

  const agentDef = AGENTS.find((a) => a.key === selected);

  async function runAgent(input) {
    if (!selected) return;
    setLoading(true);
    try {
      const res = await aiAgentApi.run({ agent: selected, input, mode: 'single' });
      setResult(res.data);
      toast.success(`${agentDef.name} completed.`);
    } catch (err) {
      toast.error(err?.message || 'Agent execution failed.');
      setResult({ status: 'error', error: err.message });
    } finally {
      setLoading(false);
    }
  }

  if (isLoading) return <CardSkeleton lines={8} />;

  return (
    <>
      <PageTitle title="AI Agents" subtitle="Seven specialized AI agents powering your education and career journey." />
      <div className="stack" style={{ '--gap': '20px' }}>
        {/* Agent selection grid */}
        <Card>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '1.2rem' }}>Choose an AI Agent</h3>
          <div className="grid-4">
            {AGENTS.map((a) => {
              const isSel = selected === a.key;
              return (
                <Card
                  key={a.key}
                  className={`card-hover ${isSel ? 'border-primary' : ''}`}
                  style={{
                    cursor: 'pointer',
                    padding: 16,
                    border: isSel ? '2px solid var(--primary)' : '1px solid var(--border)',
                    background: isSel ? 'var(--primary-soft)' : undefined,
                  }}
                  onClick={() => setSelected(a.key)}
                >
                  <div style={{ fontSize: '1.6rem', marginBottom: 8 }}>{a.icon}</div>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{a.name}</div>
                  <p className="small muted" style={{ margin: 0 }}>{a.desc}</p>
                </Card>
              );
            })}
          </div>
        </Card>

        {/* Agent execution panel */}
        {selected && agentDef && (
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                {agentDef.icon} {agentDef.name}
              </h3>
              <Badge>{agentDef.module}</Badge>
            </div>

            {/* Input form per agent */}
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.target);
              const input = Object.fromEntries(fd.entries());
              runAgent(input);
            }} className="stack" style={{ '--gap': '12px' }}>
              {selected === 'career' && (
                <>
                  <label className="form-label">Target roles (comma-separated)</label>
                  <input name="roles" className="input" placeholder="Data Analyst, Software Developer" />
                  <label className="form-label">Custom weights (JSON, optional)</label>
                  <input name="weights" className="input" placeholder='{"interest": 0.2, "skills": 0.25}' />
                </>
              )}
              {selected === 'resume' && (
                <>
                  <label className="form-label">Resume text</label>
                  <textarea name="resumeText" className="input" rows={5} placeholder="Paste your resume text..." />
                  <label className="form-label">Job description (optional)</label>
                  <textarea name="jobDescription" className="input" rows={3} placeholder="Paste a job description to match..." />
                  <label className="form-label">Your skills (comma-separated)</label>
                  <input name="studentSkills" className="input" placeholder="Python, React, SQL" />
                </>
              )}
              {selected === 'interview' && (
                <>
                  <label className="form-label">Mode</label>
                  <select name="mode" className="input">
                    <option value="generate">Generate questions</option>
                    <option value="evaluate">Evaluate an answer</option>
                  </select>
                  <label className="form-label">Role</label>
                  <input name="role" className="input" placeholder="e.g. Software Developer" />
                  <label className="form-label">Question (for evaluate mode)</label>
                  <input name="question" className="input" placeholder="e.g. Explain closures in JavaScript" />
                  <label className="form-label">Your answer (for evaluate mode)</label>
                  <textarea name="answer" className="input" rows={3} placeholder="Type your answer..." />
                </>
              )}
              {selected === 'admission' && (
                <>
                  <label className="form-label">Your question</label>
                  <textarea name="question" className="input" rows={3} placeholder="e.g. What are the eligibility requirements for B.Tech CSE?" />
                  <label className="form-label">Institution (optional)</label>
                  <input name="institution" className="input" placeholder="Institution ID" />
                </>
              )}
              {selected === 'learning' && (
                <>
                  <label className="form-label">Target role</label>
                  <input name="targetRole" className="input" placeholder="e.g. Data Analyst" />
                  <label className="form-label">Weeks</label>
                  <input name="weeks" type="number" className="input" placeholder="4" />
                </>
              )}
              {selected === 'performance' && (
                <>
                  <label className="form-label">Attendance %</label>
                  <input name="attendance" type="number" className="input" placeholder="75" />
                  <label className="form-label">Previous marks %</label>
                  <input name="previousMarks" type="number" className="input" placeholder="70" />
                  <label className="form-label">Internal avg %</label>
                  <input name="internalAvg" type="number" className="input" placeholder="70" />
                  <label className="form-label">Assignment completion %</label>
                  <input name="assignmentCompletion" type="number" className="input" placeholder="75" />
                  <label className="form-label">Recent trend (-100 to +100)</label>
                  <input name="recentTrend" type="number" className="input" placeholder="0" />
                </>
              )}
              {selected === 'student-management' && (
                <>
                  <label className="form-label">Your query</label>
                  <textarea name="query" className="input" rows={3} placeholder="e.g. Show CS students with attendance below 75%" />
                </>
              )}
              <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px', width: 'fit-content' }}>
                {loading ? 'Running agent…' : `Run ${agentDef.name}`}
              </Button>
            </form>
          </Card>
        )}

        {/* Result display */}
        {result && (
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Agent Result</h3>
              <Badge>{result.status === 'ok' ? 'Success' : result.status}</Badge>
            </div>
            <div className="row" style={{ '--gap': '16px', marginBottom: 10, fontSize: '0.85rem', color: 'var(--muted)' }}>
              <span><b>Agent:</b> {result.agent || selected}</span>
              <span><b>Latency:</b> {(result.latencyMs || 0)}ms</span>
              <span><b>Source:</b> {result.generatedBy || 'self-made'}</span>
            </div>
            {result.error && (
              <div style={{ background: '#fdecea', color: '#c0392b', padding: 10, borderRadius: 6, marginBottom: 10 }}>
                {result.error}
              </div>
            )}
            {result.answer && (
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, marginBottom: 10 }}>{result.answer}</div>
            )}
            {result.recommendations && (
              <div style={{ marginBottom: 10 }}>
                <p className="small bold" style={{ marginBottom: 6 }}>Recommendations</p>
                <div className="grid-3">
                  {result.recommendations.map((r, i) => (
                    <Card key={i} style={{ padding: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <div style={{ fontWeight: 600 }}>{r.role}</div>
                        <Badge>{Math.round(r.score)}/100</Badge>
                      </div>
                      <p className="small muted">{r.explanation}</p>
                      <div style={{ marginTop: 6 }}>
                        <span className="xs bold">Skills to develop:</span>{' '}
                        {r.skillsToDevelop?.slice(0, 3).join(', ')}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
            {result.questions && (
              <div style={{ marginBottom: 10 }}>
                <p className="small bold" style={{ marginBottom: 6 }}>Questions</p>
                <ol className="small muted" style={{ paddingLeft: 20, margin: 0 }}>
                  {result.questions.map((q, i) => (
                    <li key={i} style={{ marginBottom: 4 }}>{q.q} <span className="badge" style={{ fontSize: '0.7rem', marginLeft: 6 }}>{q.type} · {q.difficulty}</span></li>
                  ))}
                </ol>
              </div>
            )}
            {result.evaluation && (
              <div style={{ marginBottom: 10 }}>
                <p className="small bold" style={{ marginBottom: 6 }}>Answer Evaluation</p>
                <div className="row" style={{ '--gap': '16px', marginBottom: 6 }}>
                  <span><b>Score:</b> {result.evaluation.score}/100</span>
                </div>
                <div style={{ whiteSpace: 'pre-wrap' }}>{result.evaluation.feedback}</div>
                {result.evaluation.improvements?.length && (
                  <div style={{ marginTop: 6 }}>
                    <p className="xs bold">Improvements</p>
                    <ul className="small muted" style={{ paddingLeft: 18, margin: 0 }}>
                      {result.evaluation.improvements.map((imp, i) => <li key={i}>{imp}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {result.summary && (
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, marginBottom: 10 }}>{result.summary}</div>
            )}
            {result.results && (
              <div style={{ marginBottom: 10 }}>
                <p className="small bold" style={{ marginBottom: 6 }}>Student Records</p>
                <div style={{ maxHeight: 300, overflow: 'auto' }}>
                  {result.results.map((r, i) => (
                    <div key={i} style={{ padding: 6, borderBottom: '1px solid var(--border)', fontSize: '0.85rem' }}>
                      <span style={{ fontWeight: 600 }}>{r.name}</span> — {r.department} — <span className={`badge ${r.risk === 'at-risk' ? 'badge-danger' : 'badge-success'}`}>{r.risk}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div style={{ marginTop: 10, fontSize: '0.8rem', color: 'var(--muted)' }}>
              {result.disclaimer || 'Powered by CareerSaathi self-made AI models.'}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}