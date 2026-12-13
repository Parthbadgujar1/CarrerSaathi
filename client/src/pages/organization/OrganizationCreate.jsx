import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/auth.store';
import { organizationApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, SelectField, TextAreaField, Checkbox } from '../../components/ui';
import toast from 'react-hot-toast';

const ORG_TYPES = [
  { value: 'company', label: 'Company / Corporate' },
  { value: 'startup', label: 'Startup' },
  { value: 'college', label: 'College / University' },
  { value: 'institution', label: 'Institution' },
  { value: 'ngo', label: 'NGO' },
  { value: 'government', label: 'Government Body' },
];

export function OrganizationCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    slug: '',
    type: 'company',
    description: '',
    website: '',
    industry: '',
    headquarters: '',
    size: '',
    contactEmail: '',
    contactPhone: '',
    isPublicProfile: true,
    allowStudentApplications: true,
  });

  if (user?.role !== 'organization' && user?.role !== 'admin') {
    return (
      <>
        <PageTitle title="Register Organization" />
        <Card>
          <p>Only organization or admin accounts can register an organization.</p>
          <Button variant="outline" onClick={() => navigate('/organizations')}>Back</Button>
        </Card>
      </>
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await organizationApi.create(form);
      toast.success('Organization registered.');
      navigate('/organizations');
    } catch (err) {
      toast.error(err?.message || 'Failed to register organization.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Register Organization" subtitle="Create your organization profile to publish industry challenges." />
      <Card style={{ maxWidth: 560, margin: '0 auto' }}>
        <form onSubmit={onSubmit} className="stack" style={{ '--gap': '14px' }}>
          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Organization name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Acme Technologies" />
            <TextField className="flex-1" label="Slug (URL)" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} placeholder="acme-tech" />
          </div>

          <div className="row" style={{ '--gap': '14px' }}>
            <SelectField className="flex-1" label="Type" required value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} options={ORG_TYPES} />
            <TextField className="flex-1" label="Industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="e.g. SaaS, EdTech" />
          </div>

          <TextAreaField label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} placeholder="What does your organization do?" />

          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://acme.example.com" />
            <TextField className="flex-1" label="Contact email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} placeholder="hr@acme.example.com" />
          </div>

          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Headquarters / City" value={form.headquarters} onChange={(e) => setForm({ ...form, headquarters: e.target.value })} placeholder="Bengaluru, India" />
            <TextField className="flex-1" label="Company size" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} placeholder="1-10, 11-50, ..." />
          </div>

          <div className="row" style={{ '--gap': '14px', alignItems: 'center' }}>
            <Checkbox label="Public profile" checked={form.isPublicProfile} onChange={(e) => setForm({ ...form, isPublicProfile: e.target.checked })} />
            <Checkbox label="Allow student applications" checked={form.allowStudentApplications} onChange={(e) => setForm({ ...form, allowStudentApplications: e.target.checked })} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <Button type="button" variant="outline" onClick={() => navigate('/organizations')}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px' }}>
              {loading ? 'Registering…' : 'Register Organization'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
