import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { portfolioApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';

export function PortfolioDetail() {
  const { id } = useParams();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['portfolios', id],
    queryFn: () => portfolioApi.get(id),
    enabled: Boolean(id),
  });

  if (isLoading) return <CardSkeleton lines={10} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <ErrorState error={new Error('Not found')} onRetry={refetch} />;

  const p = data;

  return (
    <>
      <PageTitle title={p.title} subtitle={`${p.type} · ${p.verificationLevel}`} />
      <div className="stack" style={{ '--gap': '20px' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>{p.title}</h1>
            <Badge>{p.verificationLevel}</Badge>
          </div>
          <p style={{ lineHeight: 1.6 }}>{p.description || 'No description yet.'}</p>
          {p.summary && <p className="small muted">{p.summary}</p>}
          <div style={{ marginTop: 14 }}>
            <p className="small bold" style={{ marginBottom: 6 }}>Skills & Technologies</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[(p.skills || []).concat(p.technologies || [])].map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            </div>
          </div>
          <div className="row" style={{ '--gap': '16px', marginTop: 14, fontSize: '0.9rem', color: 'var(--muted)' }}>
            <span><b>Type:</b> {p.type}</span>
            <span><b>Domain:</b> {p.domain}</span>
            <span><b>Role(s):</b> {(p.roles || []).join(', ') || '—'}</span>
          </div>
          <div style={{ marginTop: 10 }}>
            {p.repositoryUrl && <a href={p.repositoryUrl} target="_blank" rel="noopener noreferrer" className="small" style={{ color: 'var(--primary)', marginRight: 16 }}>Repository ↗</a>}
            {p.liveDemoUrl && <a href={p.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="small" style={{ color: 'var(--primary)', marginRight: 16 }}>Live Demo ↗</a>}
            {p.documentationUrl && <a href={p.documentationUrl} target="_blank" rel="noopener noreferrer" className="small" style={{ color: 'var(--primary)' }}>Documentation ↗</a>}
          </div>
        </Card>
      </div>
    </>
  );
}
