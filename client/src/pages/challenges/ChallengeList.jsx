import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { challengeApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, Badge, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

export function ChallengeList() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['challenges', 'list'],
    queryFn: () => challengeApi.list({ status: 'open', forMe: user?.role === 'student' ? 'true' : undefined }),
    enabled: Boolean(user),
  });

  if (isLoading) return <div className="grid-3"><CardSkeleton lines={7} /><CardSkeleton lines={7} /><CardSkeleton lines={7} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="Industry Challenges" subtitle="Real-world challenges from verified companies. Apply, build, and get verified." />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h2>Open Challenges</h2>
        {(user?.role === 'organization' || user?.role === 'admin') && (
          <Button variant="primary" onClick={() => navigate('/challenges/create')} style={{ padding: '8px 16px' }}>Create Challenge</Button>
        )}
      </div>
      <div className="grid-3">
        {(data?.items || []).map((ch) => (
          <Card key={ch._id} className="card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{ch.title}</h3>
                <div className="row" style={{ '--gap': '8px', marginTop: 6 }}>
                  <Badge>{ch.domain || 'General'}</Badge>
                  <Badge>{ch.difficulty}</Badge>
                  <Badge>{ch.classification}</Badge>
                </div>
              </div>
              <Badge>{ch.status}</Badge>
            </div>
            <p className="small muted mb-0" style={{ display: '-webkit-box', overflow: 'hidden', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{ch.problemStatement}</p>
            <div className="row" style={{ '--gap': '8px', marginTop: 10, fontSize: '0.85rem', color: 'var(--muted)' }}>
              <span>{ch.organization?.name || 'Organization'}</span>
              <span>·</span>
              <span>{new Date(ch.applyBy).toDateString()}</span>
              <span>·</span>
              <span>{ch.teamSize}</span>
            </div>
            <div style={{ marginTop: 10 }}>
              <Button variant="primary" onClick={() => navigate(`/challenges/${ch._id}`)} style={{ width: '100%', padding: '8px' }}>
                {ch.myApplicationStatus ? `Application: ${ch.myApplicationStatus}` : 'Apply'}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
