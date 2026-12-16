import { useQuery } from '@tanstack/react-query';
import { GraduationCap, LineChart } from 'lucide-react';
import { academicApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Badge, Button, CardSkeleton, EmptyState, ErrorState, StatCard } from '../../components/ui';

const tone = (v, good, ok) => (v == null ? undefined : v >= good ? 'success' : v >= ok ? 'warning' : 'danger');

export function StudentRecord() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['academic', 'me'], queryFn: academicApi.mySummary, select: (r) => r.data });
  if (isLoading) return <CardSkeleton lines={6} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  const { profile, subjects, averages } = data;
  return (
    <>
      <PageTitle title="My academic record" subtitle="Maintained by your institution — this is what the performance model uses when you leave fields blank." actions={<Button variant="primary" to="/performance" icon={LineChart}>Predict my performance</Button>} />
      {!profile && !subjects.length ? (
        <EmptyState icon={GraduationCap} title="No academic record yet">Your institution has not added attendance or marks for you. You can still enter your numbers manually on the prediction page.</EmptyState>
      ) : (
        <div className="stack">
          <div className="grid-4">
            <StatCard label="Department" value={profile?.department?.name || '—'} hint={profile?.course} />
            <StatCard label="Semester" value={profile?.semester ?? '—'} hint={profile?.studentId} />
            <StatCard label="Average attendance" value={averages.attendance != null ? `${averages.attendance}%` : '—'} to="/performance" />
            <StatCard label="Average marks" value={averages.total != null ? `${averages.total}%` : '—'} to="/performance" />
          </div>
          <div className="card" style={{ overflowX: 'auto' }}>
            <table className="table" style={{ width: '100%' }}>
              <thead><tr><th align="left">Subject</th><th align="right">Attendance</th><th align="right">Internal</th><th align="right">Total</th><th align="left">Grade</th></tr></thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s.code || s.subject}>
                    <td>{s.subject} <span className="xs subtle">{s.code}</span></td>
                    <td align="right"><Badge tone={tone(s.attendance, 85, 75)}>{s.attendance != null ? `${s.attendance}%` : '—'}</Badge></td>
                    <td align="right">{s.internal ?? '—'}</td>
                    <td align="right">{s.total ?? '—'}</td>
                    <td>{s.grade || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
