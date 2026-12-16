import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { challengeApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, Badge, CardSkeleton, ErrorState } from '../../components/ui';
import toast from 'react-hot-toast';

export function ChallengeDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['challenges', id],
    queryFn: () => challengeApi.get(id),
    enabled: Boolean(id),
  });

  if (isLoading) return <CardSkeleton lines={10} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <ErrorState error={new Error('Not found')} onRetry={refetch} />;

  const ch = data;
  const alreadyApplied = Boolean(ch.myApplication);
  const canApply = user?.role === 'student' && ch.status === 'open' && !alreadyApplied;

  async function apply() {
    try {
      await challengeApi.apply(id, { coverLetter: '', motivation: '' });
      toast.success('Application submitted.');
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Failed to apply.');
    }
  }

  async function withdraw() {
    try {
      await challengeApi.withdraw(id);
      toast.success('Application withdrawn.');
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Failed to withdraw.');
    }
  }

  return (
    <>
      <PageTitle title={ch.title} subtitle={ch.domain || 'Industry challenge'} />
      <div className="stack" style={{ '--gap': '20px' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>{ch.title}</h1>
              <div className="row" style={{ '--gap': '8px', marginTop: 8 }}>
                <Badge>{ch.type}</Badge>
                <Badge>{ch.difficulty}</Badge>
                <Badge>{ch.classification}</Badge>
                {ch.stipend && <Badge>Stipend: {ch.stipend}</Badge>}
              </div>
            </div>
            <Badge>{ch.status}</Badge>
          </div>
          <p style={{ fontSize: '1.05rem', lineHeight: 1.6 }}>{ch.problemStatement}</p>
          {ch.background && <div style={{ marginTop: 10 }}><p className="small bold" style={{ marginBottom: 4 }}>Background</p><p className="small muted">{ch.background}</p></div>}
          {ch.expectedOutcome && <div style={{ marginTop: 10 }}><p className="small bold" style={{ marginBottom: 4 }}>Expected Outcome</p><p className="small muted">{ch.expectedOutcome}</p></div>}
          <div style={{ marginTop: 14 }}>
            <p className="small bold" style={{ marginBottom: 6 }}>Required Skills</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(ch.requiredSkills || []).map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            </div>
          </div>
          <div className="row" style={{ '--gap': '16px', marginTop: 14, fontSize: '0.9rem', color: 'var(--muted)' }}>
            <span><b>Organization:</b> {ch.organization?.name}</span>
            <span><b>Mode:</b> {ch.mode}</span>
            <span><b>Duration:</b> {ch.durationWeeks} weeks</span>
            <span><b>Team size:</b> {ch.teamSize} ({ch.minTeamSize}-{ch.maxTeamSize})</span>
            <span><b>Apply by:</b> {new Date(ch.applyBy).toDateString()}</span>
          </div>
        </Card>

        <Card>
          <h3 style={{ margin: '0 0 10px 0' }}>Apply</h3>
          {alreadyApplied ? (
            <div>
              <p>You have already applied to this challenge (status: <b>{ch.myApplication?.status}</b>).</p>
              {ch.myApplication?.status === 'pending' && (
                <Button variant="outline" onClick={withdraw} style={{ marginTop: 8, padding: '8px 16px' }}>Withdraw Application</Button>
              )}
            </div>
          ) : canApply ? (
            <Button variant="primary" onClick={apply} style={{ padding: '10px 20px' }}>Apply to Challenge</Button>
          ) : (
            <p className="small muted">Applications are not open for this challenge at this time.</p>
          )}
        </Card>
      </div>
    </>
  );
}
