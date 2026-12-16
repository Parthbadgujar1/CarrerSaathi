import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { industryPulseApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, CardSkeleton, ErrorState } from '../../components/ui';

export function IndustryPulseDetail() {
  const { slug } = useParams();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['industry-pulse', slug],
    queryFn: () => industryPulseApi.get(slug),
    enabled: Boolean(slug),
  });

  if (isLoading) return <CardSkeleton lines={10} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <ErrorState error={new Error('Not found')} onRetry={refetch} />;

  const u = data;

  return (
    <>
      <PageTitle title={u.title} subtitle={u.category} />
      <div className="stack" style={{ '--gap': '20px' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>{u.title}</h1>
            <Badge>{u.category}</Badge>
          </div>
          <p style={{ lineHeight: 1.6, fontSize: '1.05rem' }}>{u.content || u.summary}</p>
          <div style={{ marginTop: 14 }}>
            <p className="small bold" style={{ marginBottom: 6 }}>Why This Matters</p>
            <p className="small muted">{u.whyItMatters || '—'}</p>
          </div>
          {u.skillsBecomingRelevant?.length && (
            <div style={{ marginTop: 14 }}>
              <p className="small bold" style={{ marginBottom: 6 }}>Skills Becoming Relevant</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {u.skillsBecomingRelevant.map((s) => (
                  <Badge key={s}>{s}</Badge>
                ))}
              </div>
            </div>
          )}
          {u.rolesConnected?.length && (
            <div style={{ marginTop: 14 }}>
              <p className="small bold" style={{ marginBottom: 6 }}>Connected Roles</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {u.rolesConnected.map((r) => (
                  <Badge key={r}>{r}</Badge>
                ))}
              </div>
            </div>
          )}
          {u.suggestedLearning && (
            <div style={{ marginTop: 14 }}>
              <p className="small bold" style={{ marginBottom: 6 }}>Suggested Learning</p>
              <p className="small muted">{u.suggestedLearning}</p>
            </div>
          )}
          {u.suggestedProject && (
            <div style={{ marginTop: 14 }}>
              <p className="small bold" style={{ marginBottom: 6 }}>Suggested Project</p>
              <p className="small muted">{u.suggestedProject}</p>
            </div>
          )}
          {u.sourceUrl && (
            <a href={u.sourceUrl} target="_blank" rel="noopener noreferrer" className="small" style={{ color: 'var(--primary)', marginTop: 10, display: 'inline-block' }}>Source ↗</a>
          )}
        </Card>
      </div>
    </>
  );
}
