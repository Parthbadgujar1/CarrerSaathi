import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Search, Sparkles, Users } from 'lucide-react';
import { academicApi } from '../../services/api';
import { getErrorMessage } from '../../lib/http';
import { PageTitle } from '../../components/common/PageTitle';
import { Badge, Button, CardSkeleton, EmptyState, ErrorState, StatCard } from '../../components/ui';

const EXAMPLES = ['students with attendance below 75%', 'students at risk', 'computer science students needing support'];

export function StudentManagement() {
  const [q, setQ] = useState('');
  const stats = useQuery({ queryKey: ['academic', 'stats'], queryFn: academicApi.manageStats, select: (r) => r.data });
  const run = useMutation({
    mutationFn: (query) => academicApi.manageQuery({ query }),
    onError: (err) => toast.error(getErrorMessage(err)),
  });
  const first = useQuery({
    queryKey: ['academic', 'all'],
    queryFn: () => academicApi.manageQuery({ query: 'all students' }),
    select: (r) => r.data,
  });
  const shown = run.data?.data || first.data || { results: [], summary: '' };

  const ask = (query) => {
    setQ(query);
    run.mutate(query);
  };
  return (
    <>
      <PageTitle title="Student management" subtitle="Ask in plain English — you only ever see students you are allowed to manage." />
      <div className="grid-3" style={{ marginBottom: 16 }}>
        <StatCard icon={Users} label="Students in scope" value={stats.data?.students} />
        <StatCard label="Departments" value={stats.data?.departments} />
        <StatCard label="Terms" value={stats.data?.terms} />
      </div>
      <form className="card stack" style={{ '--gap': '10px' }} onSubmit={(e) => { e.preventDefault(); run.mutate(q); }}>
        <label htmlFor="sm-q" className="small bold">Ask about your students</label>
        <div className="row" style={{ '--gap': '8px' }}>
          <input id="sm-q" className="input flex-1" placeholder="e.g. students with attendance below 75%" value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} />
          <Button type="submit" variant="primary" icon={Search} loading={run.isPending}>Ask</Button>
        </div>
        <div className="row" style={{ '--gap': '6px', flexWrap: 'wrap' }}>
          <span className="xs subtle"><Sparkles size={12} aria-hidden="true" /> Try:</span>
          {EXAMPLES.map((ex) => <button key={ex} type="button" className="linklike xs" onClick={() => ask(ex)}>{ex}</button>)}
        </div>
      </form>
      <div style={{ marginTop: 16 }}>
        {first.isLoading ? (
          <CardSkeleton lines={6} />
        ) : first.error ? (
          <ErrorState error={first.error} onRetry={first.refetch} />
        ) : !shown.results?.length ? (
          <EmptyState icon={Users} title="No students match">{shown.summary || 'Try a different question.'}</EmptyState>
        ) : (
          <div className="card" style={{ overflowX: 'auto' }}>
            <p className="small muted" role="status">{shown.summary}</p>
            <table className="table" style={{ width: '100%' }}>
              <thead><tr><th align="left">Student</th><th align="left">Department</th><th align="right">Sem</th><th align="right">Attendance</th><th align="right">Avg marks</th><th align="left">Status</th><th /></tr></thead>
              <tbody>
                {shown.results.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.name}</strong><div className="xs subtle">{r.email}</div></td>
                    <td>{r.department || '—'}</td>
                    <td align="right">{r.semester ?? '—'}</td>
                    <td align="right">{r.attendancePercentage != null ? `${r.attendancePercentage}%` : '—'}</td>
                    <td align="right">{r.latestMarks ?? '—'}</td>
                    <td><Badge tone={r.risk === 'at-risk' ? 'danger' : 'success'}>{r.risk === 'at-risk' ? 'Needs support' : 'On track'}</Badge></td>
                    <td align="right"><Link to={`/performance?student=${r.id}`} className="small bold">Predict →</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
