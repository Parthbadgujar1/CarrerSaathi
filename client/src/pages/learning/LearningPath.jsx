import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../store/auth.store';
import { learningApi, careerApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, Badge } from '../../components/ui';
import toast from 'react-hot-toast';

export function LearningPath() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [params] = useSearchParams();
  const [form, setForm] = useState({ targetRole: params.get('role') || '', weeks: 4 });

  async function generate(e) {
    e?.preventDefault();
    setLoading(true);
    try {
      const res = await learningApi.generate({ targetRole: form.targetRole, weeks: Number(form.weeks) });
      setResult(res.data);
    } catch (err) {
      toast.error(err?.message || 'Learning path generation failed.');
    } finally {
      setLoading(false);
    }
  }

  const auto = useRef(false);
  useEffect(() => {
    if (!auto.current && params.get('role')) { auto.current = true; generate(); } // arriving from Career match: build the plan straight away
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <PageTitle title="Personalized Learning Path" subtitle="Adaptive learning sequence based on your skill gaps and target role." />
      <div className="stack" style={{ '--gap': '16px' }}>
        <Card>
          <form onSubmit={generate} className="stack" style={{ '--gap': '12px' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>Generate Learning Path</h3>
            <div className="row" style={{ '--gap': '12px' }}>
              <TextField className="flex-1" label="Target Role" value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })} placeholder="e.g. Data Analyst" />
              <TextField className="flex-1" label="Weeks" type="number" value={form.weeks} onChange={(e) => setForm({ ...form, weeks: e.target.value })} placeholder="4" />
            </div>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px', width: 'fit-content' }}>{loading ? 'Generating…' : 'Generate Path'}</Button>
          </form>
        </Card>

        {result && (
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: '1.3rem' }}>Your Learning Path</h3>
              <Badge>{result.generatedBy}</Badge>
            </div>
            <p className="small muted"><b>Target:</b> {result.targetRole} &nbsp;·&nbsp; <b>Duration:</b> {result.durationWeeks} weeks</p>
            <div style={{ marginTop: 10 }}>
              <p className="small bold" style={{ marginBottom: 6 }}>Skill gaps</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {result.skillGaps?.map((s, i) => <Badge key={i}>{s}</Badge>)}
              </div>
            </div>
            {result.rationale && <p className="small muted" style={{ marginTop: 10 }}>{result.rationale}{result.roadmap && <> <a href={`/roadmaps/${result.roadmap.slug}`}>Open the full roadmap →</a></>}</p>}
            <div style={{ marginTop: 14 }}>
              {result.weeks?.map((w) => (
                <div key={w.week} style={{ marginBottom: 12, padding: 12, background: 'var(--surface-2)', borderRadius: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, gap: 8, flexWrap: 'wrap' }}>
                    <strong>Week {w.week}</strong>
                    <span className="badge">{w.focus}</span>
                  </div>
                  {(w.activities || []).map((a) => (
                    <div key={a.title} style={{ margin: '8px 0' }}>
                      <div className="small bold">{a.isProject ? '🛠 ' : ''}{a.title} <span className="xs subtle">· ~{a.hours} h</span></div>
                      {a.description && <p className="xs muted mb-0">{a.description}</p>}
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
                        {a.resources.map((r) => <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className="xs" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>{r.title}</a>)}
                      </div>
                    </div>
                  ))}
                  {!(w.activities || []).length && <p className="small muted" style={{ marginBottom: 6 }}>{w.project}</p>}
                  {w.quiz && <p className="xs subtle mb-0" style={{ marginTop: 6 }}>✔ {w.quiz}</p>}
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}