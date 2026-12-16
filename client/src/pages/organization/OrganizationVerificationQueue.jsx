import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ClipboardCheck } from 'lucide-react';
import { organizationApi } from '../../services/api';
import { getErrorMessage } from '../../lib/http';
import { fmtDate } from '../../lib/format';
import { PageTitle } from '../../components/common/PageTitle';
import { Badge, Button, CardSkeleton, EmptyState, ErrorState, Tabs } from '../../components/ui';

function Row({ item }) {
  const qc = useQueryClient();
  const [notes, setNotes] = useState('');
  const review = useMutation({
    mutationFn: (status) => organizationApi.reviewVerification(item._id, { status, adminNotes: notes }),
    onSuccess: (res) => {
      toast.success(res.message || 'Done');
      qc.invalidateQueries({ queryKey: ['organizations'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
  return (
    <li className="card stack" style={{ listStyle: 'none', '--gap': '10px' }}>
      <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div>
          <Link to={`/organizations/${item.organization?._id}`} className="bold">{item.organization?.name || 'Organisation'}</Link>
          <div className="xs muted">Submitted by {item.submittedBy?.name} ({item.submittedBy?.email}) on {fmtDate(item.createdAt)}</div>
        </div>
        <Badge tone={item.status === 'verified' ? 'success' : item.status === 'rejected' ? 'danger' : 'warning'}>{item.status}</Badge>
      </div>
      <div className="small">
        <strong>{item.documentType}</strong>:{' '}
        {item.documentUrl ? <a href={item.documentUrl} target="_blank" rel="noopener noreferrer">Open document ↗</a> : 'no document attached'}
      </div>
      {item.status === 'pending' && (
        <>
          <label className="sr-only" htmlFor={`n-${item._id}`}>Notes for the organisation</label>
          <textarea id={`n-${item._id}`} className="textarea" rows={2} maxLength={1000} placeholder="Notes for the organisation (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="row" style={{ '--gap': '8px' }}>
            <Button variant="primary" size="sm" loading={review.isPending} onClick={() => review.mutate('verified')}>Approve</Button>
            <Button size="sm" loading={review.isPending} onClick={() => review.mutate('rejected')}>Reject</Button>
          </div>
        </>
      )}
    </li>
  );
}

export function OrganizationVerificationQueue() {
  const [status, setStatus] = useState('pending');
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['organizations', 'verification-requests', status],
    queryFn: () => organizationApi.verificationRequests({ status, limit: 50 }),
    select: (res) => res.data,
  });
  return (
    <>
      <PageTitle title="Verification queue" subtitle="Check the documents partner organisations submitted, then approve or reject." />
      <Tabs label="Status" value={status} onChange={setStatus} tabs={[{ value: 'pending', label: 'Pending' }, { value: 'verified', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]} />
      <div style={{ marginTop: 16 }}>
        {isLoading ? (
          <CardSkeleton lines={4} />
        ) : error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : !data.items.length ? (
          <EmptyState icon={ClipboardCheck} title={status === 'pending' ? 'Nothing waiting for review' : 'Nothing here yet'}>New verification requests appear here automatically.</EmptyState>
        ) : (
          <ul className="stack" style={{ padding: 0, margin: 0 }}>
            {data.items.map((i) => (
              <Row key={i._id} item={i} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
