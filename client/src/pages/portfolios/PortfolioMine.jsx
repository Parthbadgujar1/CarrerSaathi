import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { portfolioApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

export function PortfolioMine() {
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['portfolios', 'mine'],
    queryFn: () => portfolioApi.list({ forMe: 'true' }),
    enabled: Boolean(user),
  });

  if (isLoading) return <div className="grid-3"><CardSkeleton lines={7} /><CardSkeleton lines={7} /><CardSkeleton lines={7} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="My Portfolio" subtitle="Your verified projects and achievements." />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h2>My Portfolio Entries</h2>
        <Button variant="primary" onClick={() => navigate('/portfolios/create')} style={{ padding: '8px 16px' }}>Add Entry</Button>
      </div>
      <div className="grid-3">
        {(data || []).map((p) => (
          <Card key={p._id} className="card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{p.title}</h3>
              <Badge>{p.verificationLevel}</Badge>
            </div>
            <p className="small muted mb-0">{p.summary || p.description || 'No description yet.'}</p>
            <div style={{ marginTop: 10 }}>
              <Button variant="primary" onClick={() => navigate(`/portfolios/${p._id}`)} style={{ width: '100%', padding: '8px' }}>View</Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
