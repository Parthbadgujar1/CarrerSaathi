import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { organizationApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, CardSkeleton, ErrorState } from '../../components/ui';
import toast from 'react-hot-toast';

export function OrganizationMembers() {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['organizations', id, 'members'],
    queryFn: () => organizationApi.members(id, {}),
    enabled: Boolean(id),
  });

  if (isLoading) return <CardSkeleton lines={6} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const [addForm, setAddForm] = useState({ userId: '', role: 'member', department: '', canPublish: false, canReviewApps: false, canReviewSubs: false });
  const [adding, setAdding] = useState(false);

  async function addMember(e) {
    e.preventDefault();
    setAdding(true);
    try {
      await organizationApi.addMember(id, {
        user: addForm.userId,
        role: addForm.role,
        department: addForm.department,
        canPublishChallenges: addForm.canPublish,
        canReviewApplications: addForm.canReviewApps,
        canReviewSubmissions: addForm.canReviewSubs,
      });
      toast.success('Member added.');
      queryClient.invalidateQueries({ queryKey: ['organizations', id, 'members'] });
      setAddForm({ userId: '', role: 'member', department: '', canPublish: false, canReviewApps: false, canReviewSubs: false });
    } catch (err) {
      toast.error(err?.message || 'Failed to add member.');
    } finally {
      setAdding(false);
    }
  }

  return (
    <>
      <PageTitle title="Organization Members" subtitle="Manage who can publish challenges and review submissions." />
      <div className="stack" style={{ '--gap': '20px' }}>
        <Card>
          <form onSubmit={addMember} className="stack" style={{ '--gap': '12px' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>Add Member</h3>
            <div className="row" style={{ '--gap': '10px' }}>
              <TextField className="flex-1" label="User ID (24-char)" required value={addForm.userId} onChange={(e) => setAddForm({ ...addForm, userId: e.target.value })} />
              <SelectField label="Role" value={addForm.role} onChange={(e) => setAddForm({ ...addForm, role: e.target.value })} options={[{ value: 'member', label: 'Member' }, { value: 'recruiter', label: 'Recruiter' }, { value: 'admin', label: 'Admin' }]} />
              <TextField className="flex-1" label="Department" value={addForm.department} onChange={(e) => setAddForm({ ...addForm, department: e.target.value })} placeholder="Engineering" />
            </div>
            <div className="row" style={{ '--gap': '10px', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={addForm.canPublish} onChange={(e) => setAddForm({ ...addForm, canPublish: e.target.checked })} />
                <label style={{ margin: 0, cursor: 'pointer', fontSize: '0.85rem' }}>Can publish challenges</label>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={addForm.canReviewApps} onChange={(e) => setAddForm({ ...addForm, canReviewApps: e.target.checked })} />
                <label style={{ margin: 0, cursor: 'pointer', fontSize: '0.85rem' }}>Can review applications</label>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input type="checkbox" checked={addForm.canReviewSubs} onChange={(e) => setAddForm({ ...addForm, canReviewSubs: e.target.checked })} />
                <label style={{ margin: 0, cursor: 'pointer', fontSize: '0.85rem' }}>Can review submissions</label>
              </div>
            </div>
            <Button type="submit" variant="primary" disabled={adding} style={{ padding: '8px 16px' }}>
              {adding ? 'Adding…' : 'Add Member'}
            </Button>
          </form>
        </Card>

        <Card>
          <h3 style={{ margin: '0 0 10px 0' }}>Current Members</h3>
          <div className="table-wrap">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>User</th>
                  <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Role</th>
                  <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Department</th>
                  <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Permissions</th>
                </tr>
              </thead>
              <tbody>
                {(data?.items || []).map((m) => (
                  <tr key={m._id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '8px 4px' }}>{m.user?.name || m.user}</td>
                    <td style={{ padding: '8px 4px' }}><span className="badge badge">{m.role}</span></td>
                    <td style={{ padding: '8px 4px' }} className="xs muted">{m.department || '—'}</td>
                    <td style={{ padding: '8px 4px' }} className="xs muted">{[m.canPublishChallenges && 'publish', m.canReviewApplications && 'review-apps', m.canReviewSubmissions && 'review-subs'].filter(Boolean).join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  );
}
