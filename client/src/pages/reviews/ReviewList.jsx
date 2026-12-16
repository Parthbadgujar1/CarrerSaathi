import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { reviewApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

export function ReviewList() {
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['reviews', 'list'],
    queryFn: () => reviewApi.list({ forMe: user?.role === 'student' ? 'true' : undefined }),
    enabled: Boolean(user),
  });

  if (isLoading) return <div className="grid-3"><CardSkeleton lines={7} /><CardSkeleton lines={7} /><CardSkeleton lines={7} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="Project Reviews" subtitle="Mentor and company feedback on projects." />
      <div className="grid-3">
        {(data?.items || []).map((r) => (
          <Card key={r._id} className="card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{r.project?.title || 'Project Review'}</h3>
              <Badge>{r.status}</Badge>
            </div>
            <p className="small muted mb-0">{r.summary || 'No summary yet.'}</p>
            <div className="row" style={{ '--gap': '8px', marginTop: 10, fontSize: '0.85rem', color: 'var(--muted)' }}>
              <span><b>Reviewer:</b> {r.reviewer?.name}</span>
              <span>·</span>
              <span>{r.reviewerRole}</span>
              {r.percentage !== undefined && <span>· {r.percentage}%</span>}
            </div>
            <div style={{ marginTop: 10 }}>
              <Button variant="primary" onClick={() => navigate(`/projects/${r.project?._id}`)} style={{ width: '100%', padding: '8px' }}>View Project</Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
