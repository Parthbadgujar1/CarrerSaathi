import { useQuery } from '@tanstack/react-query';
import { tagApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

const CATEGORIES = ['skill', 'role', 'domain', 'industry', 'project-type', 'opportunity-type', 'education', 'eligibility', 'location', 'work-mode'];

export function TagList() {
  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['tags', 'list'],
    queryFn: () => tagApi.list({}),
  });

  if (isLoading) return <div className="grid-4"><CardSkeleton lines={5} /><CardSkeleton lines={5} /><CardSkeleton lines={5} /><CardSkeleton lines={5} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="Skill & Role Taxonomy" subtitle="Canonical tags used for matching students, projects, and opportunities." />
      <div className="grid-4">
        {CATEGORIES.map((cat) => {
          const items = (data?.items || []).filter((t) => t.category === cat);
          return (
            <Card key={cat}>
              <h3 style={{ margin: '0 0 10px 0', fontSize: '1rem' }}>{cat}</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {items.map((t) => (
                  <Badge key={t._id}>{t.name}</Badge>
                ))}
                {items.length === 0 && <span className="xs muted">None</span>}
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
