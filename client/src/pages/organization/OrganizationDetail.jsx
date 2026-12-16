import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { organizationApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Badge, Button, CardSkeleton, ErrorState } from '../../components/ui';
import { useNavigate } from 'react-router-dom';

export function OrganizationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['organizations', id],
    queryFn: () => organizationApi.get(id),
    enabled: Boolean(id),
  });

  if (isLoading) return <CardSkeleton lines={8} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <ErrorState error={new Error('Not found')} onRetry={refetch} />;

  const org = data;
  const isOwnerOrAdmin = user?.role === 'admin' || String(org.createdBy) === String(user?._id);

  return (
    <>
      <PageTitle title={org.name} subtitle={`${org.type} · ${org.industry || 'No industry specified'}`} />
      <div className="stack" style={{ '--gap': '20px' }}>
        <Card>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ width: 72, height: 72, borderRadius: 12, background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', color: 'var(--muted)' }}>{org.name[0]}</div>
            <div className="flex-1">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <h1 style={{ margin: 0, fontSize: '1.5rem' }}>{org.name}</h1>
                {org.verificationStatus === 'verified' && <Badge>Verified</Badge>}
              </div>
              <div className="row" style={{ '--gap': '16px', marginBottom: 8 }}>
                <span className="xs muted">{org.type}</span>
                {org.industry && <span className="xs muted">·</span>}
                {org.industry && <span className="xs muted">{org.industry}</span>}
                {org.headquarters && <span className="xs muted">· {org.headquarters}</span>}
              </div>
              <p className="small muted">{org.description || 'No description yet.'}</p>
              {org.website && (
                <a href={org.website} target="_blank" rel="noopener noreferrer" className="small" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>{org.website}</a>
              )}
            </div>
          </div>
          {isOwnerOrAdmin && (
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <Button variant="primary" onClick={() => navigate(`/organizations/${id}/members`)}>Manage Members</Button>
              <Button variant="outline" onClick={() => navigate(`/organizations/${id}/verification`)}>Verification</Button>
            </div>
          )}
        </Card>

        <Card>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '1.1rem' }}>Stats</h3>
          <div className="grid-3">
            <div style={{ padding: 12, background: 'var(--surface-2)', borderRadius: 8 }}>
              <div className="xs muted">Challenges</div>
              <div className="bold">{org.stats?.challengesPublished || 0}</div>
            </div>
            <div style={{ padding: 12, background: 'var(--surface-2)', borderRadius: 8 }}>
              <div className="xs muted">Members</div>
              <div className="bold">{org.stats?.members || 0}</div>
            </div>
            <div style={{ padding: 12, background: 'var(--surface-2)', borderRadius: 8 }}>
              <div className="xs muted">Verification</div>
              <div className="badge badge">{org.verificationStatus}</div>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
