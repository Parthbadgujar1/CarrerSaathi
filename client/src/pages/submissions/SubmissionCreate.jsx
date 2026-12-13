import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/auth.store';
import { submissionApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, SelectField, TextAreaField } from '../../components/ui';
import toast from 'react-hot-toast';

const STATUSES = ['draft', 'submitted'];

export function SubmissionCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    project: '',
    milestone: '',
    title: '',
    description: '',
    status: 'draft',
    evidence: '',
    files: '',
  });

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await submissionApi.create({
        ...form,
        evidence: form.evidence.split(',').map((s) => ({ type: 'other', url: s.trim(), label: '' })).filter((e) => e.url),
        files: form.files.split(',').map((s) => s.trim()).filter(Boolean),
      });
      toast.success('Submission created.');
      navigate('/submissions');
    } catch (err) {
      toast.error(err?.message || 'Failed to create submission.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Create Submission" subtitle="Submit project deliverables for review." />
      <Card style={{ maxWidth: 640, margin: '0 auto' }}>
        <form onSubmit={onSubmit} className="stack" style={{ '--gap': '14px' }}>
          <TextField label="Project ID" required value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })} placeholder="24-char project ID" />
          <TextField label="Milestone ID (optional)" value={form.milestone} onChange={(e) => setForm({ ...form, milestone: e.target.value })} placeholder="24-char milestone ID" />
          <TextField label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <TextAreaField label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="Describe what you submitted." />
          <SelectField label="Status" required value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={STATUSES.map((s) => ({ value: s, label: s }))} />
          <TextField label="Evidence URLs (comma-separated)" value={form.evidence} onChange={(e) => setForm({ ...form, evidence: e.target.value })} placeholder="github.com/..., demo-url" />
          <TextField label="File URLs (comma-separated)" value={form.files} onChange={(e) => setForm({ ...form, files: e.target.value })} placeholder="signed-storage-url" />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <Button type="button" variant="outline" onClick={() => navigate('/submissions')}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px' }}>{loading ? 'Submitting…' : 'Create Submission'}</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
