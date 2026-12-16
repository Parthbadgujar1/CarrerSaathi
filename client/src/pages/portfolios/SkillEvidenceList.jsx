import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { portfolioApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';

export function SkillEvidenceList() {
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['portfolios', 'skill-evidence'],
    queryFn: () => portfolioApi.skillEvidence({ forMe: 'true' }),
    enabled: Boolean(user),
  });

  if (isLoading) return <div className="grid-3"><CardSkeleton lines={7} /><CardSkeleton lines={7} /><CardSkeleton lines={7} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="Skill Evidence" subtitle="Evidence supporting your claimed skills." />
      <div className="grid-3">
        {(data?.items || []).map((e) => (
          <Card key={e._id} className="card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{e.title}</h3>
              <Badge>{e.verified ? 'Verified' : 'Unverified'}</Badge>
            </div>
            <p className="small muted mb-0">{e.skill}</p>
            <p className="small">{e.description}</p>
            <div className="row" style={{ '--gap': '8px', marginTop: 10, fontSize: '0.85rem', color: 'var(--muted)' }}>
              <span><b>Source:</b> {e.source}</span>
              <span>·</span>
              <span><b>Proficiency:</b> {e.proficiency}/5</span>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
