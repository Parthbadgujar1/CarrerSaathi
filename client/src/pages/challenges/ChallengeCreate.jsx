import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/auth.store';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { challengeApi, organizationApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, SelectField, TextAreaField, Checkbox } from '../../components/ui';
import toast from 'react-hot-toast';

const CLASSIFICATIONS = [
  { value: 'paid', label: 'Paid' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'learning-only', label: 'Learning Only' },
];
const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
const TEAM_SIZES = ['individual', '2-3', '4-6', '7+'];
const MODES = ['remote', 'onsite', 'hybrid'];

export function ChallengeCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const orgs = useQuery({ queryKey: ['organizations', 'mine'], queryFn: () => organizationApi.list({ mine: true, limit: 50 }), select: (r) => r.data.items });
  const [form, setForm] = useState({
    organization: '',
    title: '',
    slug: '',
    problemStatement: '',
    background: '',
    expectedOutcome: '',
    type: 'project',
    classification: 'learning-only',
    stipend: '',
    domain: '',
    difficulty: 'intermediate',
    teamSize: 'individual',
    minTeamSize: 1,
    maxTeamSize: 1,
    requiredSkills: '',
    preferredSkills: '',
    eligibility: '',
    location: '',
    mode: 'remote',
    durationWeeks: 8,
    applyBy: '',
    deliverables: '',
    evaluationCriteria: '',
    mentorshipProvided: false,
    certificateProvided: false,
    status: 'open',
  });

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const body = {
        ...form,
        organization: form.organization || (orgs.data?.length === 1 ? orgs.data[0]._id : ''),
        requiredSkills: form.requiredSkills.split(',').map((s) => s.trim()).filter(Boolean),
        preferredSkills: form.preferredSkills.split(',').map((s) => s.trim()).filter(Boolean),
        deliverables: form.deliverables.split(',').map((s) => s.trim()).filter(Boolean),
        evaluationCriteria: form.evaluationCriteria.split(',').map((s) => s.trim()).filter(Boolean),
        minTeamSize: Number(form.minTeamSize),
        maxTeamSize: Number(form.maxTeamSize),
        durationWeeks: Number(form.durationWeeks),
        applyBy: form.applyBy || undefined,
        mentorshipProvided: form.mentorshipProvided,
        certificateProvided: form.certificateProvided,
        status: form.status,
      };
      await challengeApi.create(body);
      toast.success('Challenge published.');
      navigate('/challenges');
    } catch (err) {
      toast.error(err?.message || 'Failed to publish challenge.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Create Challenge" subtitle="Publish a real-world industry challenge for students." />
      <Card style={{ maxWidth: 640, margin: '0 auto' }}>
        <form onSubmit={onSubmit} className="stack" style={{ '--gap': '14px' }}>
          {orgs.data?.length === 0 ? (
            <p className="small" role="alert">You have not registered an organisation yet. <Link to="/organizations/create">Register one first</Link>, get it verified, then publish challenges.</p>
          ) : (
            <SelectField
              label="Organization"
              required
              placeholder="Choose organisation…"
              value={form.organization || (orgs.data?.length === 1 ? orgs.data[0]._id : '')}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              options={(orgs.data || []).map((o) => ({ value: o._id, label: `${o.name}${o.verificationStatus === 'verified' ? '' : ' (not verified yet)'}` }))}
              hint="Only verified organisations can publish challenges."
            />
          )}
          <TextField label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Build a customer churn prediction model" />
          <TextField label="Slug" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} placeholder="churn-prediction-challenge" />
          <SelectField label="Type" required value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} options={[{ value: 'project', label: 'Project' }, { value: 'hackathon', label: 'Hackathon' }, { value: 'case-study', label: 'Case Study' }, { value: 'research', label: 'Research' }, { value: 'internship-challenge', label: 'Internship Challenge' }]} />
          <SelectField label="Classification" required value={form.classification} onChange={(e) => setForm({ ...form, classification: e.target.value })} options={CLASSIFICATIONS} />
          <SelectField label="Difficulty" required value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} options={DIFFICULTIES.map((d) => ({ value: d, label: d }))} />
          <SelectField label="Team Size" required value={form.teamSize} onChange={(e) => setForm({ ...form, teamSize: e.target.value })} options={TEAM_SIZES.map((t) => ({ value: t, label: t }))} />
          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Min Team Size" type="number" value={form.minTeamSize} onChange={(e) => setForm({ ...form, minTeamSize: e.target.value })} />
            <TextField className="flex-1" label="Max Team Size" type="number" value={form.maxTeamSize} onChange={(e) => setForm({ ...form, maxTeamSize: e.target.value })} />
          </div>
          <TextField label="Domain" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="e.g. AI/ML, Web Development" />
          <TextAreaField label="Problem Statement" required value={form.problemStatement} onChange={(e) => setForm({ ...form, problemStatement: e.target.value })} rows={4} placeholder="Describe the problem students need to solve." />
          <TextAreaField label="Background" value={form.background} onChange={(e) => setForm({ ...form, background: e.target.value })} rows={3} placeholder="Context and background." />
          <TextAreaField label="Expected Outcome" value={form.expectedOutcome} onChange={(e) => setForm({ ...form, expectedOutcome: e.target.value })} rows={3} placeholder="What should students deliver?" />
          <TextField label="Required Skills (comma-separated)" value={form.requiredSkills} onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })} placeholder="Python, React, Node.js" />
          <TextField label="Preferred Skills (comma-separated)" value={form.preferredSkills} onChange={(e) => setForm({ ...form, preferredSkills: e.target.value })} placeholder="AWS, Docker" />
          <TextAreaField label="Eligibility" value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} rows={2} placeholder="Who can apply?" />
          <TextField label="Stipend" value={form.stipend} onChange={(e) => setForm({ ...form, stipend: e.target.value })} placeholder="e.g. ₹20,000/month" />
          <TextField label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Remote / Bengaluru" />
          <SelectField label="Mode" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} options={MODES.map((m) => ({ value: m, label: m }))} />
          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Duration (weeks)" type="number" value={form.durationWeeks} onChange={(e) => setForm({ ...form, durationWeeks: e.target.value })} />
            <TextField className="flex-1" label="Apply By" type="date" value={form.applyBy} onChange={(e) => setForm({ ...form, applyBy: e.target.value })} />
          </div>
          <TextField label="Deliverables (comma-separated)" value={form.deliverables} onChange={(e) => setForm({ ...form, deliverables: e.target.value })} placeholder="Report, Code, Demo" />
          <TextField label="Evaluation Criteria (comma-separated)" value={form.evaluationCriteria} onChange={(e) => setForm({ ...form, evaluationCriteria: e.target.value })} placeholder="Code quality, Documentation, Presentation" />
          <div className="row" style={{ '--gap': '14px', alignItems: 'center' }}>
            <Checkbox label="Mentorship provided" checked={form.mentorshipProvided} onChange={(e) => setForm({ ...form, mentorshipProvided: e.target.checked })} />
            <Checkbox label="Certificate provided" checked={form.certificateProvided} onChange={(e) => setForm({ ...form, certificateProvided: e.target.checked })} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <Button type="button" variant="outline" onClick={() => navigate('/challenges')}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px' }}>{loading ? 'Publishing…' : 'Publish Challenge'}</Button>
          </div>
        </form>
      </Card>
    </>
  );
}
