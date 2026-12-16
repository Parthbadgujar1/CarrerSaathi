import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { challengeApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, Badge, CardSkeleton, ErrorState } from '../../components/ui';
import toast from 'react-hot-toast';

export function ChallengeApplications() {
  const { id } = useParams();
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['challenges', id, 'applications'],
    queryFn: () => challengeApi.applications(id, {}),
    enabled: Boolean(id),
  });

  if (isLoading) return <CardSkeleton lines={6} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  async function review(appId, status) {
    try {
      await challengeApi.reviewApplication(id, appId, { status, reviewNotes: '' });
      toast.success(`Application ${status}.`);
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Failed to review application.');
    }
  }

  return (
    <>
      <PageTitle title="Challenge Applications" subtitle="Review and accept/reject student applications." />
      <div className="stack" style={{ '--gap': '20px' }}>
        <div className="table-wrap">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Applicant</th>
                <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Status</th>
                <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Applied</th>
                <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {(data?.items || []).map((a) => (
                <tr key={a._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '8px 4px' }}>{a.applicant?.name || a.applicant}</td>
                  <td style={{ padding: '8px 4px' }}><span className={`badge badge`}>{a.status}</span></td>
                  <td style={{ padding: '8px 4px' }} className="xs muted">{new Date(a.createdAt).toDateString()}</td>
                  <td style={{ padding: '8px 4px' }}>
                    {a.status === 'pending' && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Button variant="outline" size="sm" onClick={() => review(a._id, 'accepted')} style={{ padding: '4px 10px' }}>Accept</Button>
                        <Button variant="outline" size="sm" onClick={() => review(a._id, 'rejected')} style={{ padding: '4px 10px' }}>Reject</Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
