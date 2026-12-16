import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { organizationApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, CardSkeleton, ErrorState } from '../../components/ui';
import toast from 'react-hot-toast';

export function OrganizationVerification() {
  const { id } = useParams();
  const { user } = useAuth();

  const { data: org, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['organizations', id],
    queryFn: () => organizationApi.get(id),
    enabled: Boolean(id),
  });

  const [doc, setDoc] = useState({ documentType: 'incorporation', documentUrl: '' });
  const [submitting, setSubmitting] = useState(false);

  if (isLoading) return <CardSkeleton lines={6} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!org) return <ErrorState error={new Error('Not found')} onRetry={refetch} />;

  const isOwner = String(org.createdBy) === String(user?._id);

  async function submit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await organizationApi.submitVerification(id, doc);
      toast.success('Verification documents submitted.');
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Failed to submit verification.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageTitle title="Organization Verification" subtitle="Submit documents to verify your organization and publish challenges." />
      <div className="stack" style={{ '--gap': '20px' }}>
        <Card>
          <h3 style={{ margin: '0 0 10px 0' }}>Current Status</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <span className={`badge ${org.verificationStatus === 'verified' ? 'badge' : 'badge'}`}>{org.verificationStatus}</span>
            <span className="xs muted">{org.verificationStatus === 'verified' ? 'Your organization is verified.' : org.verificationStatus === 'pending' ? 'Verification is pending admin review.' : 'Not yet verified. Submit documents below.'}</span>
          </div>
          {org.verificationDocuments?.length && (
            <div>
              <h4 style={{ margin: '0 0 6px 0', fontSize: '0.9rem' }}>Submitted Documents</h4>
              <ul className="small muted">
                {org.verificationDocuments.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        {isOwner && org.verificationStatus !== 'verified' && (
          <Card>
            <form onSubmit={submit} className="stack" style={{ '--gap': '12px' }}>
              <h3 style={{ margin: '0 0 10px 0' }}>Submit Verification Document</h3>
              <div className="row" style={{ '--gap': '10px' }}>
                <SelectField label="Document type" required value={doc.documentType} onChange={(e) => setDoc({ ...doc, documentType: e.target.value })} options={[
                  { value: 'incorporation', label: 'Incorporation Certificate' },
                  { value: 'gstin', label: 'GSTIN' },
                  { value: 'pan', label: 'PAN' },
                  { value: 'trade-license', label: 'Trade License' },
                  { value: 'college-affiliation', label: 'College Affiliation' },
                  { value: 'ngo-registration', label: 'NGO Registration' },
                  { value: 'other', label: 'Other' },
                ]} />
                <TextField className="flex-1" label="Document URL" required value={doc.documentUrl} onChange={(e) => setDoc({ ...doc, documentUrl: e.target.value })} placeholder="https://..." />
              </div>
              <Button type="submit" variant="primary" disabled={submitting} style={{ padding: '8px 16px' }}>
                {submitting ? 'Submitting…' : 'Submit for Verification'}
              </Button>
            </form>
          </Card>
        )}
      </div>
    </>
  );
}
