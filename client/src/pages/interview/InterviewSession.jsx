import { useState } from 'react';
import { useAuth } from '../../store/auth.store';
import { interviewApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, SelectField, Badge } from '../../components/ui';
import toast from 'react-hot-toast';

export function InterviewSession() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [form, setForm] = useState({
    role: '', experienceLevel: 'fresher', interviewType: 'mixed', difficulty: 'medium', totalQuestions: 5,
  });
  const [qForm, setQForm] = useState({ role: '', count: 5, difficulty: 'medium' });

  async function start(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await interviewApi.createSession(form);
      setSession(res.data);
    } catch (err) {
      toast.error(err?.message || 'Failed to start session.');
    } finally {
      setLoading(false);
    }
  }

  async function genQuestions() {
    try {
      const res = await interviewApi.generateQuestions(qForm);
      setQuestions(res.data.questions || []);
    } catch (err) {
      toast.error(err?.message || 'Failed to generate questions.');
    }
  }

  return (
    <>
      <PageTitle title="AI Interview Preparation" subtitle="Practice role-specific interviews with AI-generated questions and feedback." />
      <div className="stack" style={{ '--gap': '16px' }}>
        <Card>
          <form onSubmit={start} className="stack" style={{ '--gap': '12px' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>Start Mock Interview</h3>
            <div className="row" style={{ '--gap': '12px' }}>
              <TextField className="flex-1" label="Target Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="e.g. Software Developer" />
              <SelectField label="Type" value={form.interviewType} onChange={(e) => setForm({ ...form, interviewType: e.target.value })} options={[{ value: 'mixed', label: 'Mixed' }, { value: 'technical', label: 'Technical' }, { value: 'hr', label: 'HR' }, { value: 'behavioural', label: 'Behavioural' }]} />
            </div>
            <div className="row" style={{ '--gap': '12px' }}>
              <SelectField label="Level" value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })} options={[{ value: 'fresher', label: 'Fresher' }, { value: 'intern', label: 'Intern' }, { value: 'junior', label: 'Junior' }, { value: 'mid', label: 'Mid' }]} />
              <SelectField label="Difficulty" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} options={[{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }]} />
            </div>
            <TextField label="Number of Questions" type="number" value={form.totalQuestions} onChange={(e) => setForm({ ...form, totalQuestions: e.target.value })} placeholder="5" />
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px', width: 'fit-content' }}>{loading ? 'Starting…' : 'Start Interview'}</Button>
          </form>
        </Card>

        {session && (
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: '1.3rem' }}>Session Started</h3>
              <Badge>{session.status}</Badge>
            </div>
            <p className="small muted">{session.role} · {session.difficulty} · {session.totalQuestions} questions</p>
          </Card>
        )}

        <Card>
          <h3 style={{ margin: '0 0 10px 0' }}>Quick Question Generator</h3>
          <div className="row" style={{ '--gap': '10px' }}>
            <TextField className="flex-1" label="Role" value={qForm.role} onChange={(e) => setQForm({ ...qForm, role: e.target.value })} placeholder="e.g. Data Analyst" />
            <TextField className="flex-1" label="Count" type="number" value={qForm.count} onChange={(e) => setQForm({ ...qForm, count: e.target.value })} placeholder="5" />
            <Button variant="outline" onClick={genQuestions} style={{ padding: '8px 16px' }}>Generate</Button>
          </div>
          {questions.length && (
            <div style={{ marginTop: 10 }}>
              <p className="small bold" style={{ marginBottom: 6 }}>Questions</p>
              <ul className="small muted" style={{ paddingLeft: 18, margin: 0 }}>
                {questions.map((q, i) => <li key={i}>{q.q} <span className="badge" style={{ fontSize: '0.7rem', marginLeft: 6 }}>{q.type} · {q.difficulty}</span></li>)}
              </ul>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}