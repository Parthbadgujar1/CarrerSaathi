import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { CheckCircle2, Lightbulb, Mic, RotateCcw, Send } from 'lucide-react';
import { interviewApi } from '../../services/api';
import { getErrorMessage } from '../../lib/http';
import { fmtDate } from '../../lib/format';
import { PageTitle } from '../../components/common/PageTitle';
import { Badge, Button, EmptyState, SelectField, TextField } from '../../components/ui';

const TYPE_MAP = { technical: 'technical', hr: 'hr', behavioural: 'behavioural', scenario: 'scenario' };
const tone = (s) => (s >= 75 ? 'success' : s >= 50 ? 'warning' : 'danger');

function ScoreBar({ label, value, max }) {
  return (
    <div className="row small" style={{ '--gap': '8px' }}>
      <span style={{ width: 90 }}>{label}</span>
      <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 4 }} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
        <div style={{ width: `${(value / max) * 100}%`, height: '100%', background: 'var(--primary)', borderRadius: 4 }} />
      </div>
      <span style={{ width: 42, textAlign: 'right' }}>{value}/{max}</span>
    </div>
  );
}

export function InterviewSession() {
  const qc = useQueryClient();
  const [setup, setSetup] = useState({ role: '', difficulty: 'medium', totalQuestions: 5 });
  const [stage, setStage] = useState('setup'); // setup | practice | done
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState(null); // evaluation of the current question
  const [scores, setScores] = useState([]);
  const [final, setFinal] = useState(null);

  const past = useQuery({ queryKey: ['interview', 'sessions'], queryFn: () => interviewApi.sessions({ limit: 5 }), select: (r) => r.data.items });

  const start = useMutation({
    mutationFn: async () => {
      const body = { role: setup.role.trim(), difficulty: setup.difficulty, totalQuestions: Number(setup.totalQuestions) };
      const s = await interviewApi.createSession(body);
      const q = await interviewApi.generateQuestions({ role: body.role, count: body.totalQuestions, difficulty: body.difficulty });
      return { session: s.data, questions: q.data?.questions || q.data || [] };
    },
    onSuccess: ({ session: s, questions: q }) => {
      if (!q.length) return toast.error('No questions found for that role. Try a broader role name.');
      setSession(s); setQuestions(q); setIdx(0); setAnswer(''); setResult(null); setScores([]); setFinal(null); setStage('practice');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const submit = useMutation({
    mutationFn: () => {
      const q = questions[idx];
      return interviewApi.submitResponse({ session: session._id, question: q.q, questionType: TYPE_MAP[q.type] || 'technical', difficulty: q.difficulty || 'medium', answer: answer.trim() });
    },
    onSuccess: (res) => {
      setResult(res.data.evaluation);
      setScores((s) => [...s, res.data.evaluation.score]);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const finish = useMutation({
    mutationFn: () => interviewApi.completeSession(session._id),
    onSuccess: (res) => {
      setFinal(res.data);
      setStage('done');
      qc.invalidateQueries({ queryKey: ['interview'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const next = () => {
    if (idx + 1 >= questions.length) return finish.mutate();
    setIdx(idx + 1); setAnswer(''); setResult(null);
  };
  const reset = () => { setStage('setup'); setSession(null); setQuestions([]); setResult(null); setFinal(null); };

  if (stage === 'setup') {
    return (
      <>
        <PageTitle title="Interview practice" subtitle="Answer real questions for your target role and get instant, specific feedback on every answer." />
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <form className="card stack" onSubmit={(e) => { e.preventDefault(); start.mutate(); }} style={{ '--gap': '12px' }}>
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Set up your mock interview</h2>
            <TextField label="Target role" required placeholder="e.g. Full Stack Developer, Data Analyst, HR Executive" value={setup.role} onChange={(e) => setSetup({ ...setup, role: e.target.value })} />
            <div className="grid-2" style={{ '--gap': '10px' }}>
              <SelectField label="Difficulty" value={setup.difficulty} onChange={(e) => setSetup({ ...setup, difficulty: e.target.value })} options={[{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }]} />
              <SelectField label="Questions" value={String(setup.totalQuestions)} onChange={(e) => setSetup({ ...setup, totalQuestions: e.target.value })} options={['3', '5', '8', '10'].map((v) => ({ value: v, label: v }))} />
            </div>
            <div><Button type="submit" variant="primary" icon={Mic} loading={start.isPending} disabled={setup.role.trim().length < 2}>Start interview</Button></div>
          </form>
          <section className="stack">
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Recent sessions</h2>
            {!past.data?.length ? (
              <EmptyState icon={Mic} title="No practice yet">Your finished sessions and scores appear here.</EmptyState>
            ) : (
              <ul className="list-plain">
                {past.data.map((s) => (
                  <li key={s._id} className="list-row"><div className="flex-1"><div className="bold">{s.role}</div><div className="xs muted">{fmtDate(s.createdAt)} · {s.difficulty}</div></div><Badge tone={s.status === 'completed' ? 'success' : 'warning'}>{s.status}</Badge></li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </>
    );
  }

  if (stage === 'done' && final) {
    const overall = final.overallScore ?? 0;
    return (
      <>
        <PageTitle title="Interview complete" subtitle={`${session.role} · ${questions.length} questions`} />
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <section className="card stack" aria-live="polite">
            <div className="row-between"><h2 style={{ margin: 0 }}>Overall score</h2><Badge tone={tone(overall)}>{overall} / 100</Badge></div>
            <div role="progressbar" aria-valuenow={overall} aria-valuemin={0} aria-valuemax={100} style={{ height: 12, background: 'var(--border)', borderRadius: 6, overflow: 'hidden' }}><div style={{ width: `${overall}%`, height: '100%', background: `var(--${tone(overall)})` }} /></div>
            <div><p className="small bold mb-0">Per question</p>{scores.map((sc, i) => <div key={i} className="row small" style={{ '--gap': '8px' }}><span style={{ width: 70 }}>Question {i + 1}</span><Badge tone={tone(sc)}>{sc}</Badge></div>)}</div>
            <div className="row" style={{ '--gap': '8px' }}><Button variant="primary" icon={RotateCcw} onClick={reset}>Practice again</Button></div>
          </section>
          <section className="card stack">
            {final.report?.strengths?.length > 0 && <div><p className="small bold mb-0">What went well</p><ul className="small muted" style={{ paddingLeft: 18, margin: '4px 0 0' }}>{final.report.strengths.map((s) => <li key={s}>{s}</li>)}</ul></div>}
            {final.report?.improvements?.length > 0 && <div><p className="small bold mb-0">Work on next</p><ul className="small muted" style={{ paddingLeft: 18, margin: '4px 0 0' }}>{final.report.improvements.map((s) => <li key={s}>{s}</li>)}</ul></div>}
            {final.report?.recommendations?.length > 0 && <div><p className="small bold mb-0">Recommended practice</p><ul className="small muted" style={{ paddingLeft: 18, margin: '4px 0 0' }}>{final.report.recommendations.map((s) => <li key={s}>{s}</li>)}</ul></div>}
          </section>
        </div>
      </>
    );
  }

  const q = questions[idx];
  return (
    <>
      <PageTitle title="Mock interview" subtitle={`${session.role} · question ${idx + 1} of ${questions.length}`} />
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="card stack" style={{ '--gap': '12px' }}>
          <div className="row" style={{ '--gap': '6px' }}><Badge>{q.type}</Badge><Badge>{q.difficulty}</Badge></div>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{q.q}</h2>
          <label className="sr-only" htmlFor="iv-answer">Your answer</label>
          <textarea id="iv-answer" className="textarea" rows={8} maxLength={5000} placeholder="Type your answer as you would say it in the interview…" value={answer} disabled={Boolean(result)} onChange={(e) => setAnswer(e.target.value)} />
          <div className="row-between">
            <span className="xs subtle">{answer.trim().split(/\s+/).filter(Boolean).length} words</span>
            {!result ? <Button variant="primary" icon={Send} loading={submit.isPending} disabled={answer.trim().length < 3} onClick={() => submit.mutate()}>Submit answer</Button> : <Button variant="primary" loading={finish.isPending} onClick={next}>{idx + 1 >= questions.length ? 'Finish & see report' : 'Next question'}</Button>}
          </div>
        </section>
        {result && (
          <section className="card stack" aria-live="polite" style={{ '--gap': '10px' }}>
            <div className="row-between"><h3 style={{ margin: 0 }}>Feedback</h3><Badge tone={tone(result.score)}>{result.score} / 100</Badge></div>
            {result.breakdown && (<div className="stack" style={{ '--gap': '4px' }}><ScoreBar label="Relevance" value={result.breakdown.relevance} max={40} /><ScoreBar label="Structure" value={result.breakdown.structure} max={25} /><ScoreBar label="Specificity" value={result.breakdown.specificity} max={20} /><ScoreBar label="Depth" value={result.breakdown.depth} max={15} /></div>)}
            <p className="small mb-0">{result.feedback}</p>
            {result.strengths?.length > 0 && <p className="small mb-0"><strong>Strengths:</strong> {result.strengths.join(' · ')}</p>}
            {result.improvements?.length > 0 && <p className="small mb-0"><strong>Improve:</strong> {result.improvements.join(' · ')}</p>}
            <details><summary className="small bold" style={{ cursor: 'pointer' }}>See a strong sample answer</summary><p className="small muted" style={{ marginTop: 6 }}>{result.suggestedBetterAnswer}</p></details>
          </section>
        )}
      </div>
    </>
  );
}
