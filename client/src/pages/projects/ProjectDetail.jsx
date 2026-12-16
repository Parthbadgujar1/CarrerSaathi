import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { projectApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';

export function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['projects', id],
    queryFn: () => projectApi.get(id),
    enabled: Boolean(id),
  });

  if (isLoading) return <CardSkeleton lines={10} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <ErrorState error={new Error('Not found')} onRetry={refetch} />;

  const { project, isMember } = data;

  return (
    <>
      <PageTitle title={project.title} subtitle={project.domain || 'Industry project'} />
      <div className="stack" style={{ '--gap': '20px' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>{project.title}</h1>
            <Badge>{project.status}</Badge>
          </div>
          <p style={{ lineHeight: 1.6 }}>{project.description || 'No description yet.'}</p>
          {project.goal && <div style={{ marginTop: 10 }}><p className="small bold" style={{ marginBottom: 4 }}>Goal</p><p className="small muted">{project.goal}</p></div>}
          <div style={{ marginTop: 14 }}>
            <p className="small bold" style={{ marginBottom: 6 }}>Skills & Technologies</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[(project.skillsUsed || []).concat(project.technologies || [])].map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            </div>
          </div>
          <div className="row" style={{ '--gap': '16px', marginTop: 14, fontSize: '0.9rem', color: 'var(--muted)' }}>
            <span><b>Organization:</b> {project.organization?.name}</span>
            <span><b>Domain:</b> {project.domain}</span>
            {project.verified && <span className="badge" style={{ background: '#e7f6f4', color: '#0e7c77' }}>{project.verificationLevel}</span>}
          </div>
          {project.repositoryUrl && (
            <a href={project.repositoryUrl} target="_blank" rel="noopener noreferrer" className="small" style={{ color: 'var(--primary)', marginTop: 8, display: 'inline-block' }}>View Repository ↗</a>
          )}
          {project.liveDemoUrl && (
            <a href={project.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="small" style={{ color: 'var(--primary)', marginTop: 8, display: 'inline-block', marginLeft: 12 }}>Live Demo ↗</a>
          )}
        </Card>

        {(user?.role === 'student' && isMember) && (
          <Card>
            <h3 style={{ margin: '0 0 10px 0' }}>Milestones</h3>
            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              <Button variant="outline" size="sm" onClick={() => window.location.href = `/projects/${id}`} style={{ padding: '6px 12px' }}>Refresh</Button>
            </div>
            <p className="small muted">Milestones are managed by the project leader.</p>
          </Card>
        )}
      </div>
    </>
  );
}
