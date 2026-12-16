import { useQuery } from '@tanstack/react-query';
import { industryPulseApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

const CATEGORIES = [
  'technology', 'business', 'design', 'engineering', 'finance', 'healthcare',
  'public-sector', 'creative-media', 'sustainability', 'education',
];

export function IndustryPulse() {
  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['industry-pulse', 'list'],
    queryFn: () => industryPulseApi.list({ status: 'published' }),
  });

  if (isLoading) return <div className="grid-3"><CardSkeleton lines={7} /><CardSkeleton lines={7} /><CardSkeleton lines={7} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="Industry Pulse" subtitle="Curated industry intelligence — what happened, why it matters, and what to learn." />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {CATEGORIES.map((c) => (
          <Button key={c} variant="outline" size="sm" onClick={() => {}} style={{ textTransform: 'capitalize' }}>{c}</Button>
        ))}
      </div>
      <div className="grid-3">
        {(data?.items || []).map((u) => (
          <Card key={u._id} className="card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{u.title}</h3>
              <Badge>{u.category}</Badge>
            </div>
            <p className="small muted mb-0">{u.summary}</p>
            <div style={{ marginTop: 10 }}>
              <Button variant="primary" onClick={() => navigate(`/industry-pulse/${u.slug}`)} style={{ width: '100%', padding: '8px' }}>Read Insight</Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
