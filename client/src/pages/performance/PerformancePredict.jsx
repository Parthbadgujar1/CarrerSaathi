import { useState } from 'react';
import { useAuth } from '../../store/auth.store';
import { performanceApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, Badge } from '../../components/ui';
import toast from 'react-hot-toast';

export function PerformancePredict() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [form, setForm] = useState({
    attendance: '', previousMarks: '', internalAvg: '', assignmentCompletion: '', recentTrend: '', usePythonML: false,
  });

  async function predict(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await performanceApi.predict({ ...form, student: user?._id });
      setResult(res.data);
    } catch (err) {
      toast.error(err?.message || 'Prediction failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Performance Prediction" subtitle="Predict academic risk from attendance, marks and assignments." />
      <div className="stack" style={{ '--gap': '16px' }}>
        <Card>
          <form onSubmit={predict} className="stack" style={{ '--gap': '12px' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>Enter academic indicators</h3>
            <div className="row" style={{ '--gap': '12px' }}>
              <TextField className="flex-1" label="Attendance %" type="number" value={form.attendance} onChange={(e) => setForm({ ...form, attendance: e.target.value })} placeholder="75" />
              <TextField className="flex-1" label="Previous Marks %" type="number" value={form.previousMarks} onChange={(e) => setForm({ ...form, previousMarks: e.target.value })} placeholder="70" />
            </div>
            <div className="row" style={{ '--gap': '12px' }}>
              <TextField className="flex-1" label="Internal Avg %" type="number" value={form.internalAvg} onChange={(e) => setForm({ ...form, internalAvg: e.target.value })} placeholder="70" />
              <TextField className="flex-1" label="Assignment Completion %" type="number" value={form.assignmentCompletion} onChange={(e) => setForm({ ...form, assignmentCompletion: e.target.value })} placeholder="75" />
            </div>
            <TextField label="Recent Trend (-100 to +100)" type="number" value={form.recentTrend} onChange={(e) => setForm({ ...form, recentTrend: e.target.value })} placeholder="0" />
            <div className="row" style={{ '--gap': '10px', alignItems: 'center' }}>
              <input type="checkbox" checked={form.usePythonML} onChange={(e) => setForm({ ...form, usePythonML: e.target.checked })} />
              <label style={{ margin: 0, cursor: 'pointer', fontSize: '0.9rem' }}>Use Python ML service</label>
            </div>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px', width: 'fit-content' }}>{loading ? 'Predicting…' : 'Predict Performance'}</Button>
          </form>
        </Card>

        {result && (
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: '1.3rem' }}>Prediction Result</h3>
              <Badge>{result.category}</Badge>
            </div>
            <div className="row" style={{ '--gap': '20px', marginBottom: 10, fontSize: '1.2rem' }}>
              <span><b>Score:</b> {result.score}/100</span>
              <span><b>Confidence:</b> {result.confidence}%</span>
              <span><b>Model:</b> {result.model}</span>
            </div>
            {result.factors?.length && (
              <div>
                <p className="small bold" style={{ marginBottom: 6 }}>Factors needing attention</p>
                <ul className="small muted" style={{ paddingLeft: 18, margin: 0 }}>
                  {result.factors.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </div>
            )}
            <div style={{ marginTop: 10 }}>
              <p className="small bold" style={{ marginBottom: 6 }}>Recommended interventions</p>
              <ul className="small muted" style={{ paddingLeft: 18, margin: 0 }}>
                {result.interventions?.map((i, idx) => <li key={idx}>{i}</li>)}
              </ul>
            </div>
          </Card>
        )}
      </div>
    </>
  );
}