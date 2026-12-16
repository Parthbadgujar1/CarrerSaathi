import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { portfolioApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

export function PortfolioPublic() {
  const { userId } = useParams();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['portfolios', 'public', userId],
    queryFn: () => portfolioApi.publicForUser(userId),
    enabled: Boolean(userId),
  });

  if (isLoading) return <CardSkeleton lines={8} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="Portfolio" subtitle="Public projects and achievements." />
      <div className="grid-3">
        {(data || []).map((p) => (
          <Card key={p._id} className="card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{p.title}</h3>
              <Badge>{p.verificationLevel}</Badge>
            </div>
            <p className="small muted mb-0">{p.summary || p.description || 'No description yet.'}</p>
            <div style={{ marginTop: 10 }}>
              <Button variant="primary" onClick={() => navigate(`/portfolios/${p._id}`)} style={{ width: '100%', padding: '8px' }}>View Details</Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
