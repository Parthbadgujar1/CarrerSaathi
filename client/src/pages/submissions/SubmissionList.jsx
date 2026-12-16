import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { submissionApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

export function SubmissionList() {
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['submissions', 'list'],
    queryFn: () => submissionApi.list({ forMe: user?.role === 'student' ? 'true' : undefined }),
    enabled: Boolean(user),
  });

  if (isLoading) return <div className="grid-3"><CardSkeleton lines={7} /><CardSkeleton lines={7} /><CardSkeleton lines={7} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="Project Submissions" subtitle="Submit deliverables and track review status." />
      <div className="table-wrap">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Title</th>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Project</th>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Status</th>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Submitted</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((s) => (
              <tr key={s._id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '8px 4px' }}>{s.title}</td>
                <td style={{ padding: '8px 4px' }} className="xs muted">{s.project?.title}</td>
                <td style={{ padding: '8px 4px' }}><span className="badge badge">{s.status}</span></td>
                <td style={{ padding: '8px 4px' }} className="xs muted">{s.submittedAt ? new Date(s.submittedAt).toDateString() : 'Draft'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
