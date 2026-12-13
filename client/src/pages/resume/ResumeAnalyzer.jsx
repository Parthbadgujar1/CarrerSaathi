import { useState } from 'react';
import { useAuth } from '../../store/auth.store';
import { resumeApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, TextAreaField, Badge } from '../../components/ui';
import toast from 'react-hot-toast';

export function ResumeAnalyzer() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [form, setForm] = useState({
    resumeText: '', jobDescription: '', studentSkills: '', preferLLM: false,
  });

  async function analyze(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await resumeApi.analyze({
        resumeText: form.resumeText,
        jobDescription: form.jobDescription,
        studentSkills: form.studentSkills.split(',').map((s) => s.trim()).filter(Boolean),
        preferLLM: form.preferLLM,
      });
      setResult(res.data);
    } catch (err) {
      toast.error(err?.message || 'Resume analysis failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="AI Resume Analyzer" subtitle="Upload/paste your resume and match it against a job description." />
      <div className="stack" style={{ '--gap': '16px' }}>
        <Card>
          <form onSubmit={analyze} className="stack" style={{ '--gap': '12px' }}>
            <h3 style={{ margin: '0 0 10px 0' }}>Analyze Resume</h3>
            <TextAreaField label="Resume Text (paste)" value={form.resumeText} onChange={(e) => setForm({ ...form, resumeText: e.target.value })} rows={5} placeholder="Paste your resume text here..." />
            <TextAreaField label="Job Description (optional)" value={form.jobDescription} onChange={(e) => setForm({ ...form, jobDescription: e.target.value })} rows={4} placeholder="Paste a job description to compute skill match..." />
            <TextField label="Your Skills (comma-separated)" value={form.studentSkills} onChange={(e) => setForm({ ...form, studentSkills: e.target.value })} placeholder="Python, React, SQL" />
            <div className="row" style={{ '--gap': '10px', alignItems: 'center' }}>
              <input type="checkbox" checked={form.preferLLM} onChange={(e) => setForm({ ...form, preferLLM: e.target.checked })} />
              <label style={{ margin: 0, cursor: 'pointer', fontSize: '0.9rem' }}>Use LLM polish (counts toward quota)</label>
            </div>
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px', width: 'fit-content' }}>{loading ? 'Analyzing…' : 'Analyze Resume'}</Button>
          </form>
        </Card>

        {result && (
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: '1.3rem' }}>Analysis Result</h3>
              <Badge>{result.score}/100</Badge>
            </div>
            <div className="row" style={{ '--gap': '20px', marginBottom: 10, fontSize: '0.9rem', color: 'var(--muted)' }}>
              <span><b>Words:</b> {result.wordCount}</span>
              <span><b>Measurable achievements:</b> {result.measurableAchievements}</span>
              {result.jobMatchScore !== null && <span><b>JD match:</b> {result.jobMatchScore}%</span>}
            </div>
            <div style={{ marginTop: 10 }}>
              <p className="small bold" style={{ marginBottom: 6 }}>Skills found</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {result.skillsFound?.map((s, i) => <Badge key={i}>{s}</Badge>)}
              </div>
            </div>
            <div style={{ marginTop: 10 }}>
              <p className="small bold" style={{ marginBottom: 6 }}>Suggestions</p>
              <ul className="small muted" style={{ paddingLeft: 18, margin: 0 }}>
                {result.suggestions?.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            {result.jobMissingSkills?.length && (
              <div style={{ marginTop: 10 }}>
                <p className="small bold" style={{ marginBottom: 6 }}>Missing for target role</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {result.jobMissingSkills.map((s, i) => <Badge key={i} style={{ background: '#fdecea', color: '#c0392b' }}>{s}</Badge>)}
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </>
  );
}