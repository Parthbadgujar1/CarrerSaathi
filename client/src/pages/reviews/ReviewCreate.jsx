import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/auth.store';
import { reviewApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, SelectField, TextAreaField } from '../../components/ui';
import toast from 'react-hot-toast';

const ROLES_REVIEW = ['mentor', 'company', 'admin'];
const RECOMMENDATIONS = ['hire', 'intern', 'continue-learning', 'reject'];

export function ReviewCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    project: '',
    submission: '',
    rubric: '',
    summary: '',
    strengths: '',
    improvements: '',
    recommendation: 'continue-learning',
    status: 'pending',
  });

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const rubricArray = form.rubric.split('\n').filter(Boolean).map((line) => {
        const [criterion, score] = line.split('|').map((s) => s.trim());
        return { criterion, maxScore: 10, score: Number(score) || 0, feedback: '' };
      });
      await reviewApi.create({
        ...form,
        rubric: rubricArray,
        strengths: form.strengths.split(',').map((s) => s.trim()).filter(Boolean),
        improvements: form.improvements.split(',').map((s) => s.trim()).filter(Boolean),
        recommendation: form.recommendation,
        status: form.status,
      });
      toast.success('Review created.');
      navigate('/reviews');
    } catch (err) {
      toast.error(err?.message || 'Failed to create review.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Create Review" subtitle="Submit structured feedback and evaluation for a project." />
      <Card style={{ maxWidth: 640, margin: '0 auto' }}>
        <form onSubmit={onSubmit} className="stack" style={{ '--gap': '14px' }}>
          <TextField label="Project ID" required value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })} placeholder="24-char project ID" />
          <TextField label="Submission ID (optional)" value={form.submission} onChange={(e) => setForm({ ...form, submission: e.target.value })} placeholder="24-char submission ID" />
          <SelectField label="Reviewer Role" required value={user?.role === 'organization' ? 'company' : user?.role} onChange={(e) => setForm({ ...form })} options={ROLES_REVIEW.map((r) => ({ value: r, label: r }))} />
          <TextField label="Rubric (one per line: criterion|score)" value={form.rubric} onChange={(e) => setForm({ ...form, rubric: e.target.value })} placeholder="Code Quality|8\nDocumentation|7" />
          <TextAreaField label="Summary" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} rows={3} placeholder="Overall summary of the review." />
          <TextField label="Strengths (comma-separated)" value={form.strengths} onChange={(e) => setForm({ ...form, strengths: e.target.value })} placeholder="Good code, Great communication" />
          <TextField label="Improvements (comma-separated)" value={form.improvements} onChange={(e) => setForm({ ...form, improvements: e.target.value })} placeholder="Needs more testing" />
          <SelectField label="Recommendation" value={form.recommendation} onChange={(e) => setForm({ ...form, recommendation: e.target.value })} options={RECOMMENDATIONS.map((r) => ({ value: r, label: r }))} />
          <SelectField label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={[{ value: 'pending', label: 'Pending' }, { value: 'completed', label: 'Completed' }, { value: 'disputed', label: 'Disputed' }]} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <Button type="button" variant="outline" onClick={() => navigate('/reviews')}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px' }}>{loading ? 'Creating…' : 'Create Review'}</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
