import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/auth.store';
import { projectApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, SelectField, TextAreaField } from '../../components/ui';
import toast from 'react-hot-toast';

const STATUSES = ['proposed', 'active', 'on-hold', 'completed', 'cancelled', 'disputed'];

export function ProjectCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [challengeId, setChallengeId] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    goal: '',
    status: 'proposed',
    domain: '',
    skillsUsed: '',
    technologies: '',
    deliverables: '',
    repositoryUrl: '',
    liveDemoUrl: '',
    documentationUrl: '',
    dueAt: '',
  });

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await projectApi.createForChallenge(challengeId, {
        ...form,
        skillsUsed: form.skillsUsed.split(',').map((s) => s.trim()).filter(Boolean),
        technologies: form.technologies.split(',').map((s) => s.trim()).filter(Boolean),
        deliverables: form.deliverables.split(',').map((s) => s.trim()).filter(Boolean),
        dueAt: form.dueAt || undefined,
      });
      toast.success('Project created.');
      navigate(`/projects/${challengeId}`);
    } catch (err) {
      toast.error(err?.message || 'Failed to create project.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Create Project" subtitle="Start a project from an accepted industry challenge." />
      <Card style={{ maxWidth: 640, margin: '0 auto' }}>
        <form onSubmit={onSubmit} className="stack" style={{ '--gap': '14px' }}>
          <TextField label="Challenge ID" required value={challengeId} onChange={(e) => setChallengeId(e.target.value)} placeholder="24-char challenge ID" />
          <TextField label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <SelectField label="Status" required value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={STATUSES.map((s) => ({ value: s, label: s }))} />
          <TextAreaField label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="What is this project about?" />
          <TextAreaField label="Goal" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} rows={3} placeholder="What will the project achieve?" />
          <TextField label="Domain" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="e.g. AI/ML" />
          <TextField label="Skills Used (comma-separated)" value={form.skillsUsed} onChange={(e) => setForm({ ...form, skillsUsed: e.target.value })} placeholder="Python, React" />
          <TextField label="Technologies (comma-separated)" value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} placeholder="TensorFlow, PostgreSQL" />
          <TextField label="Deliverables (comma-separated)" value={form.deliverables} onChange={(e) => setForm({ ...form, deliverables: e.target.value })} placeholder="Report, Code, Demo" />
          <TextField label="Repository URL" value={form.repositoryUrl} onChange={(e) => setForm({ ...form, repositoryUrl: e.target.value })} placeholder="https://github.com/..." />
          <TextField label="Live Demo URL" value={form.liveDemoUrl} onChange={(e) => setForm({ ...form, liveDemoUrl: e.target.value })} placeholder="https://..." />
          <TextField label="Documentation URL" value={form.documentationUrl} onChange={(e) => setForm({ ...form, documentationUrl: e.target.value })} placeholder="https://..." />
          <TextField label="Due Date" type="date" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <Button type="button" variant="outline" onClick={() => navigate('/projects')}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px' }}>{loading ? 'Creating…' : 'Create Project'}</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
