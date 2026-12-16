import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { admissionApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, Badge, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

export function Programmes() {
  const [searchParams] = useSearchParams();
  const institution = searchParams.get('institution') || '';
  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['admission', 'programmes', institution],
    queryFn: () => admissionApi.programmes({ institution: institution || undefined }),
  });
  const navigate = useNavigate();

  if (isLoading) return <div className="grid-3"><CardSkeleton lines={7} /><CardSkeleton lines={7} /><CardSkeleton lines={7} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="Programmes" subtitle="Courses and programmes you can apply to." />
      <div className="grid-3">
        {(data?.items || []).map((p) => (
          <Card key={p._id} className="card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{p.name}</h3>
              <Badge>{p.level}</Badge>
            </div>
            <p className="small muted mb-0">{p.institution?.name}</p>
            <div className="row" style={{ '--gap': '8px', marginTop: 8, fontSize: '0.85rem', color: 'var(--muted)' }}>
              <span>{p.duration}</span>
              <span>·</span>
              <span>{p.fee || 'Fee N/A'}</span>
            </div>
            <p className="small" style={{ marginTop: 8, marginBottom: 0 }}>{p.eligibility || 'See institution for eligibility.'}</p>
            <div style={{ marginTop: 10 }}>
              <Button variant="primary" onClick={() => navigate(`/admission/apply?programme=${p._id}&institution=${p.institution._id}`)} style={{ width: '100%', padding: '8px' }}>Apply</Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}