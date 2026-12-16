import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Compass, RefreshCw } from 'lucide-react';
import { careerApi } from '../../services/api';
import { useAuth } from '../../store/auth.store';
import { getErrorMessage } from '../../lib/http';
import { PageTitle } from '../../components/common/PageTitle';
import { Badge, Button, CardSkeleton, EmptyState, ErrorState } from '../../components/ui';

const FACTORS = [
  { key: 'skills', label: 'My current skills' },
  { key: 'interest', label: 'My interests' },
  { key: 'academic', label: 'My degree & track' },
  { key: 'preferences', label: 'Roles I prefer' },
];
const BREAKDOWN_LABEL = { interest: 'Interests', skills: 'Skills', academic: 'Degree & track', assessment: 'Test results', preferences: 'Preferences', projects: 'Projects' };

export function CareerRecommend() {
  const user = useAuth((s) => s.user);
  const [weights, setWeights] = useState(null); // null = model defaults; only sent once the student tunes it
  const run = useMutation({
    mutationFn: () => careerApi.recommend(weights ? { weights: Object.fromEntries(Object.entries(weights).map(([k, v]) => [k, Number(v)])) } : {}),
    onError: (err) => toast.error(getErrorMessage(err)),
  });
  const started = useRef(false);
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      run.mutate(); // show recommendations straight away — no form to fill first
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const recs = run.data?.data?.recommendations || [];
  const hasSkills = (user?.skills || []).length > 0;
  return (
    <>
      <PageTitle title="Career match" subtitle="Careers ranked for you — with the exact reason behind every score." actions={<Button icon={RefreshCw} loading={run.isPending} onClick={() => run.mutate()}>Refresh</Button>} />
      {!hasSkills && (
        <p className="card small" role="note">Add your skills in <Link to="/app/profile">your profile</Link> to get sharper matches — right now we mostly use your degree and career track.</p>
      )}
      <details className="card" style={{ margin: '12px 0' }}>
        <summary className="small bold" style={{ cursor: 'pointer' }}>⚙ Tune what matters most to you</summary>
        <div className="grid-2" style={{ marginTop: 10 }}>
          {FACTORS.map((f) => (
            <label key={f.key} className="small">
              {f.label}
              <input type="range" min="0" max="1" step="0.05" style={{ width: '100%' }} value={weights?.[f.key] ?? 0.25} onChange={(e) => setWeights({ skills: 0.25, interest: 0.25, academic: 0.25, preferences: 0.25, ...weights, [f.key]: e.target.value })} />
            </label>
          ))}
        </div>
        <Button size="sm" variant="primary" loading={run.isPending} onClick={() => run.mutate()}>Re-rank</Button>
      </details>

      {run.isPending && !recs.length ? (
        <div className="grid-3"><CardSkeleton lines={5} /><CardSkeleton lines={5} /><CardSkeleton lines={5} /></div>
      ) : run.error ? (
        <ErrorState error={run.error} onRetry={() => run.mutate()} />
      ) : !recs.length ? (
        <EmptyState icon={Compass} title="No matches yet">Add skills or a career track in your profile and try again.</EmptyState>
      ) : (
        <div className="grid-3" aria-live="polite">
          {recs.slice(0, 6).map((r, i) => (
            <article key={r.slug || r.role} className="card stack" style={{ '--gap': '10px' }}>
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div><span className="xs subtle">#{i + 1} match</span><h3 style={{ margin: 0, fontSize: '1.05rem' }}>{r.role}</h3></div>
                <Badge tone={r.score >= 65 ? 'success' : r.score >= 50 ? 'warning' : undefined}>{Math.round(r.score)}%</Badge>
              </div>
              <div role="progressbar" aria-valuenow={Math.round(r.score)} aria-valuemin={0} aria-valuemax={100} aria-label={`${r.role} match`} style={{ height: 8, background: 'var(--border)', borderRadius: 5, overflow: 'hidden' }}><div style={{ width: `${r.score}%`, height: '100%', background: 'var(--primary)' }} /></div>
              <p className="small muted mb-0">{r.explanation}</p>
              {r.existingStrengths?.length > 0 && <div><p className="xs bold mb-0">You already have</p><div className="row" style={{ '--gap': '4px', flexWrap: 'wrap' }}>{r.existingStrengths.slice(0, 5).map((s) => <Badge key={s} tone="success">{s}</Badge>)}</div></div>}
              {r.skillsToDevelop?.length > 0 && <div><p className="xs bold mb-0">Skills to build</p><div className="row" style={{ '--gap': '4px', flexWrap: 'wrap' }}>{r.skillsToDevelop.slice(0, 5).map((s) => <Badge key={s}>{s}</Badge>)}</div></div>}
              {r.breakdown && (
                <details><summary className="xs bold" style={{ cursor: 'pointer' }}>Why this score</summary>
                  {Object.entries(r.breakdown).filter(([k]) => BREAKDOWN_LABEL[k]).map(([k, v]) => (
                    <div key={k} className="row xs" style={{ '--gap': '6px' }}><span style={{ width: 100 }}>{BREAKDOWN_LABEL[k]}</span><div style={{ flex: 1, height: 5, background: 'var(--border)', borderRadius: 3 }}><div style={{ width: `${Math.round(v)}%`, height: '100%', background: 'var(--primary)', borderRadius: 3 }} /></div><span style={{ width: 30, textAlign: 'right' }}>{Math.round(v)}</span></div>
                  ))}
                </details>
              )}
              <Link to={`/learning?role=${encodeURIComponent(r.role)}`} className="small bold">Plan my learning path →</Link>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
