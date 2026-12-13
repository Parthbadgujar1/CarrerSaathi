import { useState } from 'react';
import { useAuth } from '../../store/auth.store';
import { learningApi, careerApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, Badge } from '../../components/ui';
import toast from 'react-hot-toast';

export function LearningPath() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [form, setForm] = useState({ targetRole: '', weeks: 4 });

  async function generate(e) {
    e.preventDefault();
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
            <div style={{ marginTop: 14 }}>
              {result.weeks?.map((w, wi) => (
                <div key={wi} style={{ marginBottom: 12, padding: 10, background: 'var(--surface-2)', borderRadius: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <strong>Week {w.week}</strong>
                    <span className="badge">{w.focus}</span>
                  </div>
                  <p className="small muted" style={{ marginBottom: 6 }}>{w.project || ''}</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {w.resources?.slice(0, 3).map((r, ri) => (
                      <a key={ri} href={r.url} target="_blank" rel="noopener noreferrer" className="small" style={{ color: 'var(--primary)', textDecoration: 'underline', marginRight: 10 }}>{r.title}</a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}