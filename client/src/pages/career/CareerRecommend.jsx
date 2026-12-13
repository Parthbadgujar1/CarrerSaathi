import { useState } from 'react';
import { useAuth } from '../../store/auth.store';
import { careerApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, Badge, TextField } from '../../components/ui';
import toast from 'react-hot-toast';

export function CareerRecommend() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [weights, setWeights] = useState({});

  async function recommend(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await careerApi.recommend({ weights });
      setResult(res.data);
    } catch (err) {
      toast.error(err?.message || 'Recommendation failed.');
    } finally {
      setLoading(false);
  }
  }

  return (
    <>
      <PageTitle title="Career Recommendation Engine" subtitle="Get explainable career recommendations based on your profile." />
      <div className="stack" style={{ '--gap': '16px' }}>
        <Card>
          <form onSubmit={recommend} className="stack" style={{ '--gap': '12px' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>Get Career Recommendations</h3>
            <p className="small muted">Recommendations use a transparent self-made scoring model (interest + skills + academics + assessments + preferences + projects).</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
              {['interest', 'skills', 'academic', 'assessment', 'preferences', 'projects'].map((w) => (
                <TextField key={w} label={w.charAt(0).toUpperCase() + w.slice(1)} type="number" value={weights[w] || ''} onChange={(e) => setWeights({ ...weights, [w]: e.target.value })} style={{ minWidth: 110 }} placeholder="0–1" />
              ))}
            </div>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px', width: 'fit-content' }}>{loading ? 'Computing…' : 'Recommend Careers'}</Button>
          </form>
        </Card>

        {result && result.recommendations && (
          <Card>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '1.2rem' }}>Top Career Recommendations</h3>
            <div className="grid-3">
              {result.recommendations.map((r, i) => (
                <Card key={i} style={{ padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <h4 style={{ margin: 0, fontSize: '1.05rem' }}>{r.role}</h4>
                    <Badge>{Math.round(r.score)}/100</Badge>
                  </div>
                  <p className="small muted" style={{ marginBottom: 6 }}>{r.explanation}</p>
                  <div style={{ marginTop: 8 }}>
                    <p className="xs bold" style={{ marginBottom: 4 }}>Skills to develop</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {r.skillsToDevelop?.slice(0, 4).map((s, j) => <Badge key={j} style={{ fontSize: '0.7rem' }}>{s}</Badge>)}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}