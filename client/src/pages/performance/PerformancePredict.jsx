import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Activity, AlertTriangle, CheckCircle2, Cpu, Lightbulb, TrendingUp } from 'lucide-react';
import { useAuth } from '../../store/auth.store';
import { performanceApi } from '../../services/api';
import { getErrorMessage } from '../../lib/http';
import { PageTitle } from '../../components/common/PageTitle';
import { Badge, Button, EmptyState, TextField } from '../../components/ui';

const FIELDS = [
  { key: 'attendance', label: 'Attendance (%)', ph: 'e.g. 78' },
  { key: 'previousMarks', label: 'Previous semester marks (%)', ph: 'e.g. 64' },
  { key: 'internalAvg', label: 'Internal assessments (%)', ph: 'e.g. 60' },
  { key: 'assignmentCompletion', label: 'Assignments completed (%)', ph: 'e.g. 75' },
  { key: 'recentTrend', label: 'Recent trend (−40 to +40)', ph: '0 = steady, −10 = falling' },
  { key: 'studyHours', label: 'Study hours per week', ph: 'e.g. 10' },
  { key: 'backlogs', label: 'Backlogs (number)', ph: 'e.g. 0' },
];
const TONE = { 'On track': 'success', 'Moderate risk': 'warning', 'Needs attention': 'danger' };
const ICON = { 'On track': CheckCircle2, 'Moderate risk': Activity, 'Needs attention': AlertTriangle };

export function PerformancePredict() {
  const user = useAuth((s) => s.user);
  const [params] = useSearchParams();
  const target = params.get('student'); // staff: predict for a student chosen in Student management
  const [form, setForm] = useState(Object.fromEntries(FIELDS.map((f) => [f.key, ''])));
  const [result, setResult] = useState(null);
  const status = useQuery({ queryKey: ['ai-status-public'], queryFn: () => performanceApi.list({ limit: 1 }), select: (r) => r.data });

  const predict = useMutation({
    mutationFn: () => {
      const body = {};
      FIELDS.forEach((f) => form[f.key] !== '' && (body[f.key] = Number(form[f.key]))); // blank = "use my latest record"
      if (target && user?.role !== 'student') body.student = target;
      return performanceApi.predict(body);
    },
    onSuccess: (res) => {
      setResult(res.data);
      status.refetch();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
  const Icon = result ? ICON[result.category] || Activity : Activity;
  const probs = result?.probabilities ? Object.entries(result.probabilities).sort((a, b) => b[1] - a[1]) : [];

  return (
    <>
      <PageTitle title="Performance prediction" subtitle={target ? 'Prediction for the selected student, using their academic record where fields are blank.' : 'A trained model estimates your final score and academic risk — and explains why.'} />
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form className="card stack" onSubmit={(e) => { e.preventDefault(); predict.mutate(); }} style={{ '--gap': '12px' }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Your academic indicators</h2>
          <p className="small muted mb-0">Leave a field blank to use your latest academic record (or the typical student). Nothing here is shared with anyone else.</p>
          <div className="grid-2" style={{ '--gap': '10px' }}>
            {FIELDS.map((f) => (
              <TextField key={f.key} label={f.label} type="number" inputMode="decimal" placeholder={f.ph} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
            ))}
          </div>
          <div>
            <Button type="submit" variant="primary" icon={TrendingUp} loading={predict.isPending}>Predict my performance</Button>
          </div>
        </form>

        {!result ? (
          <EmptyState icon={Cpu} title="Your prediction will appear here">
            Enter your numbers and press predict. The model was trained on 3,000 student records and is about 84% accurate at placing a student in the right risk band.
          </EmptyState>
        ) : (
          <section className="card stack" aria-live="polite" style={{ '--gap': '14px' }}>
            <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
              <div className="row" style={{ '--gap': '10px' }}>
                <Icon aria-hidden="true" style={{ color: `var(--${TONE[result.category] || 'info'})` }} />
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{result.category}</h2>
              </div>
              <Badge tone={TONE[result.category]}>{result.confidence}% confident</Badge>
            </div>
            <div>
              <div className="row-between small"><span>Predicted final score</span><strong>{result.predicted_final_score ?? result.score} / 100</strong></div>
              <div role="progressbar" aria-valuenow={result.score} aria-valuemin={0} aria-valuemax={100} aria-label="Predicted final score" style={{ height: 10, background: 'var(--border)', borderRadius: 6, overflow: 'hidden', marginTop: 4 }}>
                <div style={{ width: `${result.score}%`, height: '100%', background: `var(--${TONE[result.category] || 'primary'})` }} />
              </div>
            </div>
            {probs.length > 0 && (
              <div>
                <p className="small bold mb-0">How sure is the model?</p>
                {probs.map(([k, p]) => (
                  <div key={k} className="row small" style={{ '--gap': '8px' }}>
                    <span style={{ width: 120 }}>{k.replace('-', ' ')}</span>
                    <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 4 }}><div style={{ width: `${Math.round(p * 100)}%`, height: '100%', background: 'var(--primary)', borderRadius: 4 }} /></div>
                    <span style={{ width: 38, textAlign: 'right' }}>{Math.round(p * 100)}%</span>
                  </div>
                ))}
              </div>
            )}
            {result.factors?.length > 0 && (
              <div>
                <p className="small bold mb-0">What is pulling the score down</p>
                <ul className="small muted" style={{ paddingLeft: 18, margin: '4px 0 0' }}>{result.factors.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
            )}
            {result.strengths?.length > 0 && (
              <div>
                <p className="small bold mb-0">What is helping</p>
                <ul className="small muted" style={{ paddingLeft: 18, margin: '4px 0 0' }}>{result.strengths.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
            )}
            <div>
              <p className="small bold mb-0">Suggested next steps</p>
              <ul className="small muted" style={{ paddingLeft: 18, margin: '4px 0 0' }}>{(result.interventions || []).map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
            <p className="xs subtle mb-0">Model: {result.model} · {result.generatedBy === 'python-ml' ? 'trained machine-learning model' : 'built-in statistical baseline (ML service offline)'}. A guide, not a verdict.</p>
          </section>
        )}
      </div>
    </>
  );
}
