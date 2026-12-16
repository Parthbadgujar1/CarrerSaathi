import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { projectApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

export function ProjectList() {
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['projects', 'list'],
    queryFn: () => projectApi.list({ forMe: user?.role === 'student' ? 'true' : undefined }),
    enabled: Boolean(user),
  });

  if (isLoading) return <div className="grid-3"><CardSkeleton lines={7} /><CardSkeleton lines={7} /><CardSkeleton lines={7} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="Projects" subtitle="Industry projects from accepted challenges. Build verified career evidence." />
      <div className="grid-3">
        {(data?.items || []).map((p) => (
          <Card key={p._id} className="card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{p.title}</h3>
              <Badge>{p.status}</Badge>
            </div>
            <p className="small muted mb-0">{p.description || 'No description yet.'}</p>
            <div className="row" style={{ '--gap': '8px', marginTop: 10, fontSize: '0.85rem', color: 'var(--muted)' }}>
              <span>{p.domain || 'General'}</span>
              <span>·</span>
              <span>{(p.skillsUsed || []).slice(0, 3).join(', ')}</span>
              {p.verified && <span className="badge" style={{ background: '#e7f6f4', color: '#0e7c77' }}>{p.verificationLevel}</span>}
            </div>
            <div style={{ marginTop: 10 }}>
              <Button variant="primary" onClick={() => window.location.href = `/projects/${p._id}`} style={{ width: '100%', padding: '8px' }}>View Project</Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
