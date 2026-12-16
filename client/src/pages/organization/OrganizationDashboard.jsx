import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { organizationApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, CardSkeleton, ErrorState, Button } from '../../components/ui';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';
import { getErrorMessage } from '../../lib/http';
import { TextField } from '../../components/ui';

export function OrganizationDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['organizations', 'directory'],
    queryFn: () => organizationApi.list({}),
    enabled: Boolean(user),
  });

  return (
    <>
      <PageTitle title="Organizations" subtitle="Verified companies, colleges and institutions publishing industry challenges." />
      {isLoading ? (
        <div className="grid-2"><CardSkeleton lines={6} /><CardSkeleton lines={6} /></div>
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className="stack" style={{ '--gap': '24px' }}>
          <section>
            <h2>Organization Directory</h2>
            <p className="small muted">Discover verified organizations and their industry challenges.</p>
            <div className="grid-3">
              {(data?.items || []).map((org) => (
                <Link key={org._id} to={`/organizations/${org._id}`} className="card card-hover card-link" aria-label={`Open ${org.name}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                    {org.logo ? (
                      <img src={org.logo} alt={org.name} style={{ width: 32, height: 32, borderRadius: 8 }} />
                    ) : (
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: 'var(--muted)' }}>{org.name[0]}</div>
                    )}
                    <div>
                      <div className="bold">{org.name}</div>
                      <span className="xs muted">{org.type}</span>
                    </div>
                  </div>
                  <p className="small muted mb-0">{org.description || org.industry || 'No description yet.'}</p>
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <span className="badge badge">
                      {org.verificationStatus === 'verified' ? 'Verified' : org.verificationStatus === 'pending' ? 'Pending' : 'Unverified'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
            {!(data?.items || []).length && <p className="small muted">No organisations are listed yet.</p>}
          </section>

          {user?.role === 'admin' && <AdminTools />}

          {(user?.role === 'organization' || user?.role === 'admin') && (
            <section>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: '0.8rem' }}>O</span>
                Your Organizations
              </h2>
              <p className="small muted">Register an organization to publish industry challenges and review student projects.</p>
              <div style={{ display: 'flex', gap: 12 }}>
                <Button variant="primary" onClick={() => navigate('/organizations/create')} style={{ padding: '10px 16px' }}>
                  Register Organization
                </Button>
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}

/** Admin-only shortcuts: review queue + invite a partner (organisation) account. */
function AdminTools() {
  const [form, setForm] = useState({ name: '', email: '' });
  const invite = useMutation({
    mutationFn: () => adminApi.createOrganizationUser(form),
    onSuccess: (res) => {
      toast.success(res.message || 'Invitation sent');
      setForm({ name: '', email: '' });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
  return (
    <section className="grid-2">
      <Link to="/organizations/verification" className="card card-hover card-link">
        <h2 style={{ marginTop: 0 }}>Verification queue →</h2>
        <p className="small muted mb-0">Review the documents partner organisations submitted and approve or reject them.</p>
      </Link>
      <div className="card stack" style={{ '--gap': '10px' }}>
        <h2 style={{ margin: 0 }}>Invite a partner account</h2>
        <p className="small muted mb-0">The person gets an email to set a password, then can register their organisation and post challenges.</p>
        <TextField label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <TextField label="Work email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <div>
          <Button variant="primary" loading={invite.isPending} disabled={!form.name || !form.email} onClick={() => invite.mutate()}>Send invitation</Button>
        </div>
      </div>
    </section>
  );
}
