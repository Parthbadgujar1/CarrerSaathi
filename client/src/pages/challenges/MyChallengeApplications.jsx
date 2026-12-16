import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { challengeApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, CardSkeleton, ErrorState } from '../../components/ui';

export function MyChallengeApplications() {
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['challenges', 'my-applications'],
    queryFn: () => challengeApi.myApplications(),
    enabled: Boolean(user),
  });

  if (isLoading) return <CardSkeleton lines={6} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="My Challenge Applications" subtitle="Track your applications to industry challenges." />
      <div className="stack" style={{ '--gap': '20px' }}>
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Challenge</th>
                <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Organization</th>
                <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Status</th>
                <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Applied</th>
              </tr>
            </thead>
            <tbody>
              {(data || []).map((a) => (
                <tr key={a._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '8px 4px' }}>{a.challenge?.title}</td>
                  <td style={{ padding: '8px 4px' }} className="xs muted">{a.challenge?.organization?.name}</td>
                  <td style={{ padding: '8px 4px' }}><span className="badge badge">{a.status}</span></td>
                  <td style={{ padding: '8px 4px' }} className="xs muted">{new Date(a.createdAt).toDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
