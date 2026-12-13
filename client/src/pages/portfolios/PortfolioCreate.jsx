import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/auth.store';
import { portfolioApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, SelectField, TextAreaField } from '../../components/ui';
import toast from 'react-hot-toast';

const TYPES = ['challenge-project', 'self-project', 'academic-project', 'certification', 'achievement'];
const LEVELS = ['self-reported', 'mentor-reviewed', 'company-verified', 'challenge-completed'];

export function PortfolioCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    project: '',
    title: '',
    description: '',
    summary: '',
    domain: '',
    skills: '',
    technologies: '',
    roles: '',
    type: 'self-project',
    verificationLevel: 'self-reported',
    repositoryUrl: '',
    liveDemoUrl: '',
    documentationUrl: '',
    mediaUrls: '',
    startedAt: '',
    completedAt: '',
    durationWeeks: '',
    teamSize: '',
    teamMembers: '',
    isPublic: true,
    showContact: false,
  });

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await portfolioApi.create({
        ...form,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
        technologies: form.technologies.split(',').map((s) => s.trim()).filter(Boolean),
        roles: form.roles.split(',').map((s) => s.trim()).filter(Boolean),
        mediaUrls: form.mediaUrls.split(',').map((s) => s.trim()).filter(Boolean),
        teamMembers: form.teamMembers.split(',').map((s) => s.trim()).filter(Boolean),
        durationWeeks: form.durationWeeks ? Number(form.durationWeeks) : undefined,
        teamSize: form.teamSize ? Number(form.teamSize) : undefined,
        startedAt: form.startedAt || undefined,
        completedAt: form.completedAt || undefined,
        isPublic: form.isPublic,
        showContact: form.showContact,
      });
      toast.success('Portfolio entry created.');
      navigate('/portfolios/mine');
    } catch (err) {
      toast.error(err?.message || 'Failed to create portfolio entry.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Add Portfolio Entry" subtitle="Add a project or achievement to your verified portfolio." />
      <Card style={{ maxWidth: 640, margin: '0 auto' }}>
        <form onSubmit={onSubmit} className="stack" style={{ '--gap': '14px' }}>
          <TextField label="Linked Project ID (optional)" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })} placeholder="24-char project ID" />
          <TextField label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <SelectField label="Type" required value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} options={TYPES.map((t) => ({ value: t, label: t }))} />
          <SelectField label="Verification Level" required value={form.verificationLevel} onChange={(e) => setForm({ ...form, verificationLevel: e.target.value })} options={LEVELS.map((l) => ({ value: l, label: l }))} />
          <TextAreaField label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="Describe your project or achievement." />
          <TextField label="Summary" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} placeholder="One-line summary" />
          <TextField label="Domain" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="e.g. AI/ML" />
          <TextField label="Skills (comma-separated)" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Python, React" />
          <TextField label="Technologies (comma-separated)" value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} placeholder="TensorFlow, PostgreSQL" />
          <TextField label="Your Role(s) (comma-separated)" value={form.roles} onChange={(e) => setForm({ ...form, roles: e.target.value })} placeholder="Frontend Lead, API Developer" />
          <TextField label="Repository URL" value={form.repositoryUrl} onChange={(e) => setForm({ ...form, repositoryUrl: e.target.value })} placeholder="https://github.com/..." />
          <TextField label="Live Demo URL" value={form.liveDemoUrl} onChange={(e) => setForm({ ...form, liveDemoUrl: e.target.value })} placeholder="https://..." />
          <TextField label="Documentation URL" value={form.documentationUrl} onChange={(e) => setForm({ ...form, documentationUrl: e.target.value })} placeholder="https://..." />
          <TextField label="Media URLs (comma-separated)" value={form.mediaUrls} onChange={(e) => setForm({ ...form, mediaUrls: e.target.value })} placeholder="Screenshot URLs" />
          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Started" type="date" value={form.startedAt} onChange={(e) => setForm({ ...form, startedAt: e.target.value })} />
            <TextField className="flex-1" label="Completed" type="date" value={form.completedAt} onChange={(e) => setForm({ ...form, completedAt: e.target.value })} />
          </div>
          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Duration (weeks)" type="number" value={form.durationWeeks} onChange={(e) => setForm({ ...form, durationWeeks: e.target.value })} />
            <TextField className="flex-1" label="Team Size" type="number" value={form.teamSize} onChange={(e) => setForm({ ...form, teamSize: e.target.value })} />
          </div>
          <div className="row" style={{ '--gap': '14px', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} />
              <label style={{ margin: 0, cursor: 'pointer' }}>Public</label>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={form.showContact} onChange={(e) => setForm({ ...form, showContact: e.target.checked })} />
              <label style={{ margin: 0, cursor: 'pointer' }}>Show contact</label>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <Button type="button" variant="outline" onClick={() => navigate('/portfolios/mine')}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px' }}>{loading ? 'Creating…' : 'Add to Portfolio'}</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
