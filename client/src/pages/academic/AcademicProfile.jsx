import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../store/auth.store';
import { academicApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, SelectField, ErrorState, CardSkeleton } from '../../components/ui';
import toast from 'react-hot-toast';

export function AcademicProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    institution: '', department: '', studentId: '', course: '', semester: '', admissionYear: '',
    guardianName: '', guardianPhone: '', emergencyContact: '',
  });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['academic', 'profile'],
    queryFn: () => academicApi.profile(),
    enabled: Boolean(user),
  });

  if (isLoading) return <CardSkeleton lines={8} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  if (data) {
    setForm((f) => ({ ...f, institution: data.institution?._id || '', department: data.department?._id || '', studentId: data.studentId || '', course: data.course || '', semester: data.semester || '', admissionYear: data.admissionYear || '', guardianName: data.guardianName || '', guardianPhone: data.guardianPhone || '', emergencyContact: data.emergencyContact || '' }));
  }

  async function save(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await academicApi.profileUpdate(form);
      toast.success('Academic profile saved.');
      queryClient.invalidateQueries({ queryKey: ['academic', 'profile'] });
    } catch (err) {
      toast.error(err?.message || 'Failed to save profile.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Academic Profile" subtitle="Your college, course and academic details." />
      <Card style={{ maxWidth: 600, margin: '0 auto' }}>
        <form onSubmit={save} className="stack" style={{ '--gap': '14px' }}>
          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Institution ID" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
            <TextField className="flex-1" label="Department ID" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </div>
          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Student ID" value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} />
            <TextField className="flex-1" label="Course" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} />
          </div>
          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Semester" type="number" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} />
            <TextField className="flex-1" label="Admission Year" type="number" value={form.admissionYear} onChange={(e) => setForm({ ...form, admissionYear: e.target.value })} />
          </div>
          <div className="row" style={{ '--gap': '14px' }}>
            <TextField className="flex-1" label="Guardian Name" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} />
            <TextField className="flex-1" label="Guardian Phone" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} />
          </div>
          <TextField label="Emergency Contact" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <Button type="button" variant="outline" onClick={() => refetch()}>Refresh</Button>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px' }}>{loading ? 'Saving…' : 'Save Profile'}</Button>
          </div>
        </form>
      </Card>

      {data && (
        <Card style={{ marginTop: 16 }}>
          <h3 style={{ margin: '0 0 10px 0' }}>Current Record</h3>
          <div className="row" style={{ '--gap': '16px', fontSize: '0.9rem', color: 'var(--muted)' }}>
            <span><b>Course:</b> {data.course}</span>
            <span><b>Semester:</b> {data.semester}</span>
            <span><b>Student ID:</b> {data.studentId}</span>
          </div>
        </Card>
      )}
    </>
  );
}