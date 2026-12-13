import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { industryPulseApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, SelectField, TextAreaField } from '../../components/ui';
import toast from 'react-hot-toast';

const CATEGORIES = [
  'technology', 'business', 'design', 'engineering', 'finance', 'healthcare',
  'public-sector', 'creative-media', 'sustainability', 'education',
];

export function IndustryPulseCreate() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    slug: '',
    summary: '',
    content: '',
    category: 'technology',
    domain: '',
    sourceName: '',
    sourceUrl: '',
    whyItMatters: '',
    skillsBecomingRelevant: '',
    rolesConnected: '',
    suggestedLearning: '',
    suggestedProject: '',
    status: 'draft',
    isFeatured: false,
  });

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await industryPulseApi.create({
        ...form,
        skillsBecomingRelevant: form.skillsBecomingRelevant.split(',').map((s) => s.trim()).filter(Boolean),
        rolesConnected: form.rolesConnected.split(',').map((s) => s.trim()).filter(Boolean),
      });
      toast.success('Industry update created.');
      navigate('/industry-pulse');
    } catch (err) {
      toast.error(err?.message || 'Failed to create industry update.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Submit Industry Insight" subtitle="Share a curated industry update with the student community." />
      <Card style={{ maxWidth: 640, margin: '0 auto' }}>
        <form onSubmit={onSubmit} className="stack" style={{ '--gap': '14px' }}>
          <TextField label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <TextField label="Slug" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} placeholder="ai-automation-adoption" />
          <SelectField label="Category" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
          <TextField label="Domain" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="e.g. AI/ML" />
          <TextAreaField label="Summary" required value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} rows={3} placeholder="Brief summary of what happened." />
          <TextAreaField label="Content" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={5} placeholder="Full details of the industry update." />
          <TextAreaField label="Why It Matters (for students)" value={form.whyItMatters} onChange={(e) => setForm({ ...form, whyItMatters: e.target.value })} rows={3} placeholder="Why should a student care?" />
          <TextField label="Skills Becoming Relevant (comma-separated)" value={form.skillsBecomingRelevant} onChange={(e) => setForm({ ...form, skillsBecomingRelevant: e.target.value })} placeholder="Python, API integration" />
          <TextField label="Connected Roles (comma-separated)" value={form.rolesConnected} onChange={(e) => setForm({ ...form, rolesConnected: e.target.value })} placeholder="AI Engineer, Data Analyst" />
          <TextAreaField label="Suggested Learning" value={form.suggestedLearning} onChange={(e) => setForm({ ...form, suggestedLearning: e.target.value })} rows={2} placeholder="What should students learn?" />
          <TextAreaField label="Suggested Project" value={form.suggestedProject} onChange={(e) => setForm({ ...form, suggestedProject: e.target.value })} rows={2} placeholder="What practical project helps?" />
          <TextField label="Source URL" value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} placeholder="https://..." />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <Button type="button" variant="outline" onClick={() => navigate('/industry-pulse')}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px' }}>{loading ? 'Submitting…' : 'Submit Insight'}</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
