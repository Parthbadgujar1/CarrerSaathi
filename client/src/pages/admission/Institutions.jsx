import { useQuery } from '@tanstack/react-query';
import { admissionApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, Badge, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

export function Institutions() {
  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['admission', 'institutions'],
    queryFn: () => admissionApi.institutions(),
  });
  const navigate = useNavigate();

  if (isLoading) return <div className="grid-3"><CardSkeleton lines={7} /><CardSkeleton lines={7} /><CardSkeleton lines={7} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageTitle title="Institutions" subtitle="Verified colleges and universities with programmes." />
      <div className="grid-3">
        {(data?.items || []).map((inst) => (
          <Card key={inst._id} className="card-hover">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{inst.name}</h3>
              <Badge>{inst.isVerified ? 'Verified' : 'Unverified'}</Badge>
            </div>
            <p className="small muted mb-0">{inst.location || ''}</p>
            <div style={{ marginTop: 10 }}>
              <Button variant="primary" onClick={() => navigate(`/admission/programmes?institution=${inst._id}`)} style={{ width: '100%', padding: '8px' }}>View Programmes</Button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}