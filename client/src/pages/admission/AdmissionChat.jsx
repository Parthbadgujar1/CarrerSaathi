import { useState } from 'react';
import { useAuth } from '../../store/auth.store';
import { admissionApi } from '../../services/api';
import { PageTitle } from '../../components/common/PageTitle';
import { Card, Button, TextField, Badge } from '../../components/ui';
import toast from 'react-hot-toast';

export function AdmissionChat() {
  const { user } = useAuth();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [preferLLM, setPreferLLM] = useState(false);
  const [quota, setQuota] = useState(null);

  async function loadQuota() {
    try {
      const q = await admissionApi.quota();
      setQuota(q);
    } catch { /* quota endpoint may not exist yet; silent */ }
  }

  async function ask(e) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    try {
      const res = await admissionApi.chat({ question, preferLLM });
      setAnswer(res.data.answer);
    } catch (err) {
      toast.error(err?.message || 'Failed to get admission answer.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle title="Admission Saathi" subtitle="Ask about courses, eligibility, deadlines and documents." />
      <div className="stack" style={{ '--gap': '16px' }}>
        <Card>
          <h3 style={{ margin: '0 0 10px 0' }}><span style={{ color: 'var(--primary)' }}>🎓</span> Admission Assistant</h3>
          <p className="small muted">Questions are answered from approved institution documents (with source citations). LLM polish is optional and counts toward your daily AI limit.</p>
          <div className="row" style={{ '--gap': '10px', alignItems: 'center', marginBottom: 10 }}>
            <input type="checkbox" checked={preferLLM} onChange={(e) => setPreferLLM(e.target.checked)} />
            <label style={{ margin: 0, cursor: 'pointer', fontSize: '0.9rem' }}>Use LLM polish (counts toward quota)</label>
            {quota && (
              <span className="badge badge-outline" style={{ marginLeft: 8 }}>{quota.remaining ?? '∞'}/{quota.limit ?? '∞'} free AI chats today</span>
            )}
          </div>
          <form onSubmit={ask} className="stack" style={{ '--gap': '10px' }}>
            <TextField
              label="Your question"
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={2}
              placeholder="e.g. I am a 12th Science student. What programmes can I explore?"
            />
            <Button type="submit" variant="primary" disabled={loading} style={{ padding: '10px 20px', width: 'fit-content' }}>
              {loading ? 'Asking…' : 'Ask Admission Saathi'}
            </Button>
          </form>
        </Card>

        {answer && (
          <Card>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '1.1rem' }}>Answer</h3>
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: '0.95rem' }}>{answer.answer}</div>
            {answer.sources?.length && (
              <div style={{ marginTop: 10 }}>
                <p className="small bold" style={{ marginBottom: 6 }}>Sources</p>
                <ul className="small muted" style={{ paddingLeft: 18, margin: 0 }}>
                  {answer.sources.map((s, i) => (
                    <li key={i}>{s.institution} — {s.programme || 'Programme'}: {s.title}{s.source ? ` (${s.source})` : ''}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="row" style={{ '--gap': '8px', marginTop: 10, fontSize: '0.85rem', color: 'var(--muted)' }}>
              <span>Confidence: {answer.confidence}%</span>
              <span>·</span>
              <span className={`badge ${answer.generatedBy?.includes('llm') ? 'badge-info' : 'badge-success'}`}>{answer.generatedBy}</span>
            </div>
          </Card>
        )}
      </div>
    </>
  );
}