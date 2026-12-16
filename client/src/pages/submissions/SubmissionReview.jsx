import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { submissionApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, SelectField, TextAreaField, Badge } from '../../components/ui';
import toast from 'react-hot-toast';

export function SubmissionReview() {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    select: (res) => res?.data, // API envelope is { success, data }: pages work with the inner payload
    queryKey: ['submissions', id],
    queryFn: () => submissionApi.get(id),
    enabled: Boolean(id),
  });

  const [review, setReview] = useState({ status: 'accepted', score: '', feedback: '', rubric: '' });
  const [reviewing, setReviewing] = useState(false);

  if (isLoading) return <CardSkeleton lines={8} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <ErrorState error={new Error('Not found')} onRetry={refetch} />;

  const s = data;

  async function submitReview(e) {
    e.preventDefault();
    setReviewing(true);
    try {
      await submissionApi.review(id, {
        status: review.status,
        score: review.score ? Number(review.score) : undefined,
        feedback: review.feedback,
        rubric: review.rubric ? JSON.parse(review.rubric) : {},
      });
      toast.success(`Submission ${review.status}.`);
      queryClient.invalidateQueries({ queryKey: ['submissions', 'list'] });
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Failed to review submission.');
    } finally {
      setReviewing(false);
    }
  }

  return (
    <>
      <PageTitle title="Review Submission" subtitle={s.title} />
      <div className="stack" style={{ '--gap': '20px' }}>
        <Card>
          <h3 style={{ margin: '0 0 10px 0' }}>{s.title}</h3>
          <p className="small muted">{s.description || 'No description.'}</p>
          <div className="row" style={{ '--gap': '16px', marginTop: 10, fontSize: '0.85rem', color: 'var(--muted)' }}>
            <span><b>Project:</b> {s.project?.title}</span>
            <span><b>Status:</b> <span className="badge badge">{s.status}</span></span>
            <span><b>Submitted by:</b> {s.submittedBy?.name}</span>
          </div>
          {s.evidence?.length && (
            <div style={{ marginTop: 10 }}>
              <p className="small bold" style={{ marginBottom: 6 }}>Evidence</p>
              <ul className="small muted">
                {s.evidence.map((e, i) => (
                  <li key={i}>{e.url}</li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card>
          <form onSubmit={submitReview} className="stack" style={{ '--gap': '12px' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>Review</h3>
            <SelectField label="Decision" required value={review.status} onChange={(e) => setReview({ ...review, status: e.target.value })} options={[
              { value: 'accepted', label: 'Accepted' },
              { value: 'revisions-requested', label: 'Revisions Requested' },
              { value: 'rejected', label: 'Rejected' },
            ]} />
            <TextField label="Score (0-100)" type="number" value={review.score} onChange={(e) => setReview({ ...review, score: e.target.value })} placeholder="85" />
            <TextAreaField label="Feedback" value={review.feedback} onChange={(e) => setReview({ ...review, feedback: e.target.value })} rows={3} placeholder="Constructive feedback for the student." />
            <TextField label="Rubric (JSON)" value={review.rubric} onChange={(e) => setReview({ ...review, rubric: e.target.value })} placeholder='{"code quality": 8, "documentation": 7}' />
            <Button type="submit" variant="primary" disabled={reviewing} style={{ padding: '10px 20px' }}>{reviewing ? 'Reviewing…' : 'Submit Review'}</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
