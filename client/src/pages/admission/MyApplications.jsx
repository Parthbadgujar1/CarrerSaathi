import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { admissionApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, CardSkeleton, ErrorState } from '../../components/ui';

export function MyApplications() {
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['admission', 'my-applications'],
    queryFn: () => admissionApi.myApplications(),
    enabled: Boolean(user),
  });

  if (isLoading) return <CardSkeleton lines={6} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="My Admission Applications" subtitle="Track your applications to programmes." />
      <div className="table-wrap">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Programme</th>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Institution</th>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Status</th>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Applied</th>
            </tr>
          </thead>
          <tbody>
            {(data || []).map((a) => (
              <tr key={a._id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '8px 4px' }}>{a.programme?.name}</td>
                <td style={{ padding: '8px 4px' }} className="xs muted">{a.institution?.name}</td>
                <td style={{ padding: '8px 4px' }}><span className="badge badge-outline">{a.status}</span></td>
                <td style={{ padding: '8px 4px' }} className="xs muted">{new Date(a.appliedAt).toDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}