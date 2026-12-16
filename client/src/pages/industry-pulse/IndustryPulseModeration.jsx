import { useQuery } from '@tanstack/react-query';
import { industryPulseApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, Badge, CardSkeleton, ErrorState } from '../../components/ui';
import toast from 'react-hot-toast';

export function IndustryPulseModeration() {
  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['industry-pulse', 'moderation'],
    queryFn: () => industryPulseApi.moderation({ status: 'pending' }),
  });

  if (isLoading) return <CardSkeleton lines={6} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  async function moderate(slug, status) {
    try {
      await industryPulseApi.moderate(slug, { status });
      toast.success(`Industry update ${status}.`);
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Failed to moderate.');
    }
  }

  return (
    <>
      <PageTitle title="Industry Pulse Moderation" subtitle="Review and publish pending industry updates." />
      <div className="table-wrap">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Title</th>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Category</th>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Submitted</th>
              <th style={{ padding: '8px 4px', color: 'var(--muted)' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((u) => (
              <tr key={u._id} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '8px 4px' }}>{u.title}</td>
                <td style={{ padding: '8px 4px' }} className="xs muted">{u.category}</td>
                <td style={{ padding: '8px 4px' }} className="xs muted">{new Date(u.createdAt).toDateString()}</td>
                <td style={{ padding: '8px 4px' }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Button variant="outline" size="sm" onClick={() => moderate(u.slug, 'published')} style={{ padding: '4px 10px' }}>Publish</Button>
                    <Button variant="outline" size="sm" onClick={() => moderate(u.slug, 'archived')} style={{ padding: '4px 10px' }}>Archive</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
