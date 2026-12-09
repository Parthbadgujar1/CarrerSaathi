import { useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Archive, ArrowDown, ArrowUp, Briefcase, Compass, Download, Eye, EyeOff, FileText, Hash, Megaphone, MessagesSquare, Pencil, Plus, RotateCcw, Send, Trash2, Upload } from 'lucide-react';
import { adminApi, communityApi, roadmapApi } from '../../services/api';
import { getErrorMessage } from '../../lib/http';
import { fmtDate } from '../../lib/format';
import { PageTitle } from '../../components/common/PageTitle';
import { Alert, Badge, Button, Checkbox, ConfirmDialog, EmptyState, ErrorState, IconButton, Modal, SelectField, Spinner, Switch, Tabs, TextAreaField, TextField } from '../../components/ui';
import { OpportunitiesManager } from '../shared/OpportunitiesManager';
import { BULK_TEMPLATE, CATEGORIES, SINGLE_TEMPLATE, downloadText, formatRoadmap, parseBulk, parseRoadmapText, slugify } from '../../lib/roadmapText';

const RESOURCE_TYPES = ['course', 'doc', 'video', 'practice', 'book', 'community', 'tool'];

const splitCsv = (v = '') => String(v).split(',').map((s) => s.trim()).filter(Boolean);

function toFormState(r) {
  if (!r) {
    return {
      title: '',
      slug: '',
      category: CATEGORIES[0],
      icon: 'Compass',
      duration: '',
      summary: '',
      description: '',
      rolesText: '',
      skillsText: '',
      keywordsText: '',
      suitableForText: '',
      careerKit: [],
      phases: [{ title: 'Foundations', duration: '4 weeks', steps: [{ key: '', title: '', description: '', isProject: false, resources: [] }] }],
      isPublished: true,
    };
  }
  return {
    title: r.title || '',
    slug: r.slug || '',
    category: CATEGORIES.includes(r.category) ? r.category : CATEGORIES[0],
    icon: r.icon || 'Compass',
    duration: r.duration || '',
    summary: r.summary || '',
    description: r.description || '',
    rolesText: (r.roles || []).join(', '),
    skillsText: (r.skills || []).join(', '),
    keywordsText: (r.keywords || []).join(', '),
    suitableForText: (r.suitableFor || []).join(', '),
    careerKit: (r.careerKit || []).map((k) => ({ key: k.key || '', label: k.label || '' })),
    phases: (r.phases || []).map((p) => ({
      title: p.title || '',
      duration: p.duration || '',
      steps: (p.steps || []).map((s) => ({
        key: s.key || '',
        title: s.title || '',
        description: s.description || '',
        isProject: Boolean(s.isProject),
        resources: (s.resources || []).map((res) => ({ title: res.title || '', url: res.url || '', type: res.type || 'course' })),
      })),
    })),
    isPublished: r.isPublished !== false,
  };
}

function buildPayload(form) {
  const usedKeys = new Set();
  const phases = (form.phases || []).map((p, pi) => ({
    title: p.title.trim(),
    duration: p.duration.trim(),
    steps: (p.steps || []).map((s, si) => {
      const base = (s.key && /^[a-z0-9-]{2,80}$/.test(s.key) ? s.key : slugify(s.title)) || `step-${pi + 1}-${si + 1}`;
      let key = base;
      for (let i = 2; usedKeys.has(key); i += 1) key = `${base}-${i}`.slice(0, 80);
      usedKeys.add(key);
      return {
        key,
        title: s.title.trim(),
        description: s.description.trim(),
        isProject: Boolean(s.isProject),
        resources: (s.resources || [])
          .filter((r) => r.title.trim() || r.url.trim())
          .map((r) => ({ title: r.title.trim(), url: r.url.trim(), type: RESOURCE_TYPES.includes(r.type) ? r.type : 'course', free: true })),
      };
    }),
  }));

  const payload = {
    title: form.title.trim(),
    category: form.category,
    icon: form.icon.trim() || 'Compass',
    duration: form.duration.trim(),
    summary: form.summary.trim(),
    description: form.description.trim(),
    roles: splitCsv(form.rolesText),
    skills: splitCsv(form.skillsText),
    keywords: splitCsv(form.keywordsText),
    suitableFor: splitCsv(form.suitableForText),
    careerKit: (form.careerKit || [])
      .filter((k) => k.label.trim())
      .map((k, i) => ({
        key: (k.key.trim() || slugify(k.label).replace(/-/g, '') || `kit${i + 1}`).replace(/[^a-zA-Z0-9]/g, '').slice(0, 40),
        label: k.label.trim(),
      })),
    phases,
    isPublished: Boolean(form.isPublished),
  };
  if (form.slug.trim()) payload.slug = slugify(form.slug);
  return payload;
}

function validatePayload(data) {
  const errors = [];
  if (!data.title || data.title.length < 3) errors.push('Title must be at least 3 characters.');
  if (!CATEGORIES.includes(data.category)) errors.push('Select a valid category.');
  if (!data.phases.length) errors.push('Add at least one phase.');
  data.phases.forEach((p, pi) => {
    if (!p.title || p.title.length < 2) errors.push(`Phase ${pi + 1} needs a title (at least 2 characters).`);
    if (!p.steps.length) errors.push(`Phase "${p.title || pi + 1}" needs at least one step.`);
    p.steps.forEach((s, si) => {
      if (!s.title || s.title.length < 2) errors.push(`Phase ${pi + 1}, Step ${si + 1} needs a title.`);
      s.resources.forEach((r, ri) => {
        if (!r.title || !r.url) errors.push(`Phase ${pi + 1}, Step ${si + 1}, Resource ${ri + 1} needs both a title and URL.`);
        else if (!/^https?:\/\/\S+$/i.test(r.url)) errors.push(`Resource "${r.title}" URL must start with http:// or https://`);
      });
    });
  });
  return errors;
}

const tally = (data) => ({
  phases: data.phases.length,
  steps: data.phases.reduce((n, p) => n + p.steps.length, 0),
  resources: data.phases.reduce((n, p) => n + p.steps.reduce((m, s) => m + s.resources.length, 0), 0),
});

/** User-friendly visual roadmap editor with an optional plain-text mode. */
function RoadmapEditor({ initial, onClose }) {
  const qc = useQueryClient();
  const [mode, setMode] = useState('visual');
  const [form, setForm] = useState(() => toFormState(initial));
  const [text, setText] = useState(() => (initial ? formatRoadmap(initial) : SINGLE_TEMPLATE));
  const [serverErrors, setServerErrors] = useState([]);

  const visualPayload = useMemo(() => buildPayload(form), [form]);
  const visualErrors = useMemo(() => validatePayload(visualPayload), [visualPayload]);
  const textParsed = useMemo(() => parseRoadmapText(text), [text]);

  const activeData = mode === 'visual' ? visualPayload : textParsed.data;
  const activeErrors = mode === 'visual' ? visualErrors : textParsed.errors;
  const stats = tally(activeData);

  const switchMode = (next) => {
    if (next === mode) return;
    setServerErrors([]);
    if (next === 'text') {
      setText(formatRoadmap(visualPayload));
    } else if (textParsed.errors.length === 0) {
      setForm(toFormState(textParsed.data));
    }
    setMode(next);
  };

  const setField = (k, v) => {
    setServerErrors([]);
    setForm((f) => ({ ...f, [k]: v }));
  };

  const updatePhase = (pi, patch) =>
    setForm((f) => ({ ...f, phases: f.phases.map((p, i) => (i === pi ? { ...p, ...patch } : p)) }));

  const movePhase = (pi, dir) =>
    setForm((f) => {
      const next = [...f.phases];
      const target = pi + dir;
      if (target < 0 || target >= next.length) return f;
      [next[pi], next[target]] = [next[target], next[pi]];
      return { ...f, phases: next };
    });

  const removePhase = (pi) =>
    setForm((f) => ({ ...f, phases: f.phases.filter((_, i) => i !== pi) }));

  const addPhase = () =>
    setForm((f) => ({
      ...f,
      phases: [...f.phases, { title: '', duration: '', steps: [{ key: '', title: '', description: '', isProject: false, resources: [] }] }],
    }));

  const updateStep = (pi, si, patch) =>
    setForm((f) => ({
      ...f,
      phases: f.phases.map((p, i) =>
        i === pi ? { ...p, steps: p.steps.map((s, j) => (j === si ? { ...s, ...patch } : s)) } : p,
      ),
    }));

  const addStep = (pi) =>
    setForm((f) => ({
      ...f,
      phases: f.phases.map((p, i) =>
        i === pi ? { ...p, steps: [...p.steps, { key: '', title: '', description: '', isProject: false, resources: [] }] } : p,
      ),
    }));

  const removeStep = (pi, si) =>
    setForm((f) => ({
      ...f,
      phases: f.phases.map((p, i) => (i === pi ? { ...p, steps: p.steps.filter((_, j) => j !== si) } : p)),
    }));

  const addResource = (pi, si) =>
    setForm((f) => ({
      ...f,
      phases: f.phases.map((p, i) =>
        i === pi
          ? {
              ...p,
              steps: p.steps.map((s, j) =>
                j === si ? { ...s, resources: [...s.resources, { title: '', url: '', type: 'course' }] } : s,
              ),
            }
          : p,
      ),
    }));

  const updateResource = (pi, si, ri, patch) =>
    setForm((f) => ({
      ...f,
      phases: f.phases.map((p, i) =>
        i === pi
          ? {
              ...p,
              steps: p.steps.map((s, j) =>
                j === si
                  ? { ...s, resources: s.resources.map((r, k) => (k === ri ? { ...r, ...patch } : r)) }
                  : s,
              ),
            }
          : p,
      ),
    }));

  const removeResource = (pi, si, ri) =>
    setForm((f) => ({
      ...f,
      phases: f.phases.map((p, i) =>
        i === pi
          ? { ...p, steps: p.steps.map((s, j) => (j === si ? { ...s, resources: s.resources.filter((_, k) => k !== ri) } : s)) }
          : p,
      ),
    }));

  const save = useMutation({
    mutationFn: () => (initial ? roadmapApi.adminUpdate(initial._id, activeData) : roadmapApi.adminCreate(activeData)),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['roadmaps'] });
      qc.invalidateQueries({ queryKey: ['admin-roadmaps'] });
      onClose();
    },
    onError: (err) => {
      setServerErrors(err.response?.data?.error?.details || []);
      toast.error(getErrorMessage(err));
    },
  });

  return (
    <Modal
      open
      size="xl"
      onClose={onClose}
      title={initial ? `Edit roadmap: ${initial.title}` : 'New roadmap'}
      footer={
        <>
          <span className="small muted">
            {stats.phases} phase{stats.phases !== 1 ? 's' : ''} · {stats.steps} step{stats.steps !== 1 ? 's' : ''} · {stats.resources} link{stats.resources !== 1 ? 's' : ''}
          </span>
          <span className="flex-1" />
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" loading={save.isPending} disabled={activeErrors.length > 0} onClick={() => save.mutate()}>
            {initial ? 'Save changes' : 'Create roadmap'}
          </Button>
        </>
      }
    >
      <div className="stack" style={{ '--gap': '16px' }}>
        <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
          <Tabs
            tabs={[
              { id: 'visual', label: 'Visual editor' },
              { id: 'text', label: 'Plain text' },
            ]}
            value={mode}
            onChange={switchMode}
          />
          {mode === 'text' && (
            <Button size="sm" icon={Download} onClick={() => downloadText('roadmap-template.txt', SINGLE_TEMPLATE)}>
              Download template
            </Button>
          )}
        </div>

        {activeErrors.length > 0 && (
          <Alert type="error" title={`${activeErrors.length} thing${activeErrors.length > 1 ? 's' : ''} to fix`}>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {activeErrors.slice(0, 6).map((e) => (
                <li key={e} className="small">{e}</li>
              ))}
            </ul>
          </Alert>
        )}

        {serverErrors.length > 0 && (
          <Alert type="error" title="The server rejected some fields">
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {serverErrors.slice(0, 6).map((e, i) => (
                <li key={i} className="small">{e.field}: {e.message}</li>
              ))}
            </ul>
          </Alert>
        )}

        {mode === 'text' ? (
          <div className="stack" style={{ '--gap': '10px' }}>
            <textarea
              id="rm-text"
              className="textarea"
              spellCheck={false}
              value={text}
              onChange={(e) => (setText(e.target.value), setServerErrors([]))}
              style={{ minHeight: 420, fontFamily: 'var(--font-mono)', fontSize: 12.5, lineHeight: 1.55 }}
            />
          </div>
        ) : (
          <div className="stack" style={{ '--gap': '18px' }}>
            <div className="card" style={{ padding: 16 }}>
              <div className="bold mb-2">Basic details</div>
              <div className="grid-2" style={{ gap: 12 }}>
                <TextField label="Roadmap title" required placeholder="e.g. Digital Marketing" value={form.title} onChange={(e) => setField('title', e.target.value)} />
                <SelectField label="Category" required options={CATEGORIES} value={form.category} onChange={(e) => setField('category', e.target.value)} />
                <TextField label="Duration" placeholder="e.g. 4–6 months" value={form.duration} onChange={(e) => setField('duration', e.target.value)} />
                <TextField label="URL slug (optional)" placeholder="auto-generated from title" value={form.slug} onChange={(e) => setField('slug', e.target.value)} />
              </div>
              <div className="mt-2">
                <TextAreaField label="Short summary" rows={2} placeholder="One or two sentences shown on the roadmap card" value={form.summary} onChange={(e) => setField('summary', e.target.value)} />
              </div>
              <div className="mt-2">
                <Switch label="Published" description="Visible to students in the roadmap library" checked={form.isPublished} onChange={(v) => setField('isPublished', v)} />
              </div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <div className="bold mb-2">Audience, skills & tags</div>
              <div className="grid-2" style={{ gap: 12 }}>
                <TextField label="Target roles" hint="Comma-separated" placeholder="SEO Analyst, Social Media Manager" value={form.rolesText} onChange={(e) => setField('rolesText', e.target.value)} />
                <TextField label="Skills covered" hint="Comma-separated" placeholder="SEO, Google Ads, Analytics" value={form.skillsText} onChange={(e) => setField('skillsText', e.target.value)} />
                <TextField label="Suitable for" hint="Comma-separated" placeholder="Any graduate, BBA, B.Com" value={form.suitableForText} onChange={(e) => setField('suitableForText', e.target.value)} />
                <TextField label="Search keywords" hint="Comma-separated" placeholder="marketing, seo, ads" value={form.keywordsText} onChange={(e) => setField('keywordsText', e.target.value)} />
              </div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <div className="row-between mb-2">
                <div>
                  <div className="bold">Career kit checklist</div>
                  <div className="xs muted">Optional portfolio or certification items students tick off</div>
                </div>
                <Button size="sm" icon={Plus} onClick={() => setField('careerKit', [...form.careerKit, { key: '', label: '' }])}>
                  Add item
                </Button>
              </div>
              {form.careerKit.length === 0 ? (
                <p className="small muted mb-0">No checklist items yet.</p>
              ) : (
                <div className="stack" style={{ '--gap': '8px' }}>
                  {form.careerKit.map((k, ki) => (
                    <div key={ki} className="row" style={{ gap: 8, alignItems: 'flex-end' }}>
                      <div style={{ flex: 2 }}>
                        <TextField
                          label={ki === 0 ? 'Checklist item' : undefined}
                          placeholder="e.g. Portfolio: one real campaign with measurable results"
                          value={k.label}
                          onChange={(e) =>
                            setField(
                              'careerKit',
                              form.careerKit.map((item, idx) => (idx === ki ? { ...item, label: e.target.value } : item)),
                            )
                          }
                        />
                      </div>
                      <IconButton
                        icon={Trash2}
                        label="Remove checklist item"
                        onClick={() => setField('careerKit', form.careerKit.filter((_, idx) => idx !== ki))}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="stack" style={{ '--gap': '12px' }}>
              <div className="row-between">
                <div>
                  <div className="bold">Phases & steps</div>
                  <div className="xs muted">Progress is tracked by step key, so avoid deleting steps students already follow.</div>
                </div>
                <Button size="sm" variant="primary" icon={Plus} onClick={addPhase}>
                  Add phase
                </Button>
              </div>

              {form.phases.map((p, pi) => (
                <div key={pi} className="card" style={{ padding: 16 }}>
                  <div className="row-between mb-2" style={{ gap: 8 }}>
                    <Badge tone="accent">Phase {pi + 1}</Badge>
                    <div className="row" style={{ gap: 4 }}>
                      <IconButton icon={ArrowUp} label="Move phase up" disabled={pi === 0} onClick={() => movePhase(pi, -1)} />
                      <IconButton icon={ArrowDown} label="Move phase down" disabled={pi === form.phases.length - 1} onClick={() => movePhase(pi, 1)} />
                      <IconButton icon={Trash2} label="Remove phase" disabled={form.phases.length <= 1} onClick={() => removePhase(pi)} />
                    </div>
                  </div>
                  <div className="grid-2 mb-2" style={{ gap: 12 }}>
                    <TextField label="Phase title" required placeholder="e.g. Marketing foundations" value={p.title} onChange={(e) => updatePhase(pi, { title: e.target.value })} />
                    <TextField label="Duration" placeholder="e.g. 4 weeks" value={p.duration} onChange={(e) => updatePhase(pi, { duration: e.target.value })} />
                  </div>

                  <div className="stack" style={{ '--gap': '10px' }}>
                    {p.steps.map((s, si) => (
                      <div key={si} style={{ padding: 12, borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                        <div className="row-between mb-1">
                          <span className="xs bold muted">Step {si + 1}</span>
                          <IconButton icon={Trash2} label="Remove step" disabled={p.steps.length <= 1} onClick={() => removeStep(pi, si)} />
                        </div>
                        <div className="grid-2" style={{ gap: 10 }}>
                          <TextField label="Step title" required placeholder="e.g. SEO fundamentals" value={s.title} onChange={(e) => updateStep(pi, si, { title: e.target.value })} />
                          <TextField label="Description" placeholder="Short summary of what to learn" value={s.description} onChange={(e) => updateStep(pi, si, { description: e.target.value })} />
                        </div>
                        <div className="row-between mt-2" style={{ flexWrap: 'wrap', gap: 8 }}>
                          <Checkbox label="Hands-on project step" checked={s.isProject} onChange={(e) => updateStep(pi, si, { isProject: e.target.checked })} />
                          <Button size="sm" icon={Plus} onClick={() => addResource(pi, si)}>
                            Add link
                          </Button>
                        </div>

                        {s.resources.length > 0 && (
                          <div className="stack mt-2" style={{ '--gap': '8px' }}>
                            {s.resources.map((r, ri) => (
                              <div key={ri} className="row" style={{ gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                                <div style={{ flex: '2 1 160px' }}>
                                  <TextField
                                    label={ri === 0 ? 'Link title' : undefined}
                                    placeholder="e.g. HubSpot Academy"
                                    value={r.title}
                                    onChange={(e) => updateResource(pi, si, ri, { title: e.target.value })}
                                  />
                                </div>
                                <div style={{ flex: '3 1 220px' }}>
                                  <TextField
                                    label={ri === 0 ? 'URL' : undefined}
                                    placeholder="https://..."
                                    value={r.url}
                                    onChange={(e) => updateResource(pi, si, ri, { url: e.target.value })}
                                  />
                                </div>
                                <div style={{ flex: '1 1 110px' }}>
                                  <SelectField
                                    label={ri === 0 ? 'Type' : undefined}
                                    options={RESOURCE_TYPES}
                                    value={r.type}
                                    onChange={(e) => updateResource(pi, si, ri, { type: e.target.value })}
                                  />
                                </div>
                                <IconButton icon={Trash2} label="Remove link" onClick={() => removeResource(pi, si, ri)} />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                    <div>
                      <Button size="sm" icon={Plus} onClick={() => addStep(pi)}>
                        Add step to Phase {pi + 1}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

const STATUS_TONE = { created: 'success', updated: 'info', skipped: undefined, failed: 'danger' };

/** Bulk upload: .txt/.md file(s) or pasted text, with a downloadable template and a validated preview. */
function BulkModal({ onClose }) {
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [mode, setMode] = useState('upsert');
  const [results, setResults] = useState(null);
  const fileRef = useRef(null);
  const items = useMemo(() => (text.trim() ? parseBulk(text) : []), [text]);
  const valid = items.filter((i) => i.errors.length === 0);

  const onFiles = async (e) => {
    const files = [...(e.target.files || [])];
    const parts = await Promise.all(files.map((f) => f.text()));
    setText((t) => [t.trim(), ...parts].filter(Boolean).join('\n===\n'));
    setResults(null);
    e.target.value = '';
  };
  const run = useMutation({
    mutationFn: () => roadmapApi.adminBulk(valid.map((i) => i.data), mode),
    onSuccess: (res) => {
      setResults(res.data.results);
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['roadmaps'] });
      qc.invalidateQueries({ queryKey: ['admin-roadmaps'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <Modal
      open
      size="xl"
      onClose={onClose}
      title="Bulk upload roadmaps"
      footer={
        results ? (
          <Button variant="primary" onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button icon={Download} onClick={() => downloadText('roadmaps-bulk-template.txt', BULK_TEMPLATE)}>Download template</Button>
            <span className="flex-1" />
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" icon={Upload} loading={run.isPending} disabled={!valid.length} onClick={() => run.mutate()}>
              Import {valid.length || ''} roadmap{valid.length === 1 ? '' : 's'}
            </Button>
          </>
        )
      }
    >
      {results ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th scope="col">Roadmap</th><th scope="col">Result</th></tr></thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.index}>
                  <td>{r.title}</td>
                  <td><Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge> {r.message && <span className="xs muted">{r.message}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="stack">
          <Alert type="info" title="Three easy steps">
            1) Download the template and add your roadmaps in plain text. 2) Upload the file (or paste the text below). 3) Review the check and import. Put a line with only <code>===</code> between roadmaps.
          </Alert>
          <div className="row">
            <input ref={fileRef} type="file" accept=".txt,.md,text/plain" multiple hidden onChange={onFiles} aria-label="Choose roadmap files" />
            <Button icon={FileText} onClick={() => fileRef.current?.click()}>Choose file(s)…</Button>
            <SelectField label={<span className="sr-only">If a roadmap already exists</span>} value={mode} onChange={(e) => setMode(e.target.value)} options={[{ value: 'upsert', label: 'Update existing roadmaps with the same name' }, { value: 'create', label: 'Skip existing — only add new ones' }]} />
            {text && <Button variant="ghost" onClick={() => setText('')}>Clear</Button>}
          </div>
          <TextAreaField label="…or paste text here" rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder="Title: My roadmap&#10;Category: Technology&#10;&#10;## Phase one | 4 weeks&#10;- First step | What to learn" />
          {items.length > 0 && (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th scope="col">#</th><th scope="col">Roadmap</th><th scope="col">Size</th><th scope="col">Check</th></tr></thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.index}>
                      <td>{it.index}</td>
                      <td className="bold small">{it.data.title || '(no title)'}</td>
                      <td className="xs muted">{tally(it.data).phases} phases · {tally(it.data).steps} steps</td>
                      <td>
                        {it.errors.length ? (
                          <div><Badge tone="danger">Fix needed</Badge><ul className="xs" style={{ margin: '4px 0 0', paddingLeft: 16 }}>{it.errors.map((e) => <li key={e}>{e}</li>)}</ul></div>
                        ) : (
                          <Badge tone="success">Ready</Badge>
                        )}
                        {it.warnings.map((w) => <div key={w} className="xs muted">{w}</div>)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function RoadmapsAdmin() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [bulk, setBulk] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [loadingSlug, setLoadingSlug] = useState(null);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['admin-roadmaps'], queryFn: roadmapApi.adminList });
  const del = useMutation({
    mutationFn: (id) => roadmapApi.adminDelete(id),
    onSuccess: (res) => {
      toast.success(res.message);
      setDeleting(null);
      qc.invalidateQueries({ queryKey: ['admin-roadmaps'] });
      qc.invalidateQueries({ queryKey: ['roadmaps'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const openEditor = async (r) => {
    setLoadingSlug(r.slug);
    try {
      const res = await roadmapApi.get(r.slug);
      setEditing(res.data.roadmap);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoadingSlug(null);
    }
  };
  const togglePublish = async (r) => {
    try {
      const res = await roadmapApi.get(r.slug);
      const body = Object.fromEntries(EDITABLE.map((k) => [k, res.data.roadmap[k]]));
      await roadmapApi.adminUpdate(r._id, { ...body, isPublished: !r.isPublished });
      toast.success(r.isPublished ? 'Roadmap hidden from students' : 'Roadmap published');
      qc.invalidateQueries({ queryKey: ['admin-roadmaps'] });
      qc.invalidateQueries({ queryKey: ['roadmaps'] });
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };
  if (isLoading) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  return (
    <>
      <div className="row-between mb-2">
        <p className="small muted mb-0">Curated roadmaps power the library, the Career Compass quiz and the AI fallback.</p>
        <div className="row">
          <Button icon={Upload} onClick={() => setBulk(true)}>Bulk upload</Button>
          <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>New roadmap</Button>
        </div>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Roadmap</th>
              <th scope="col">Category</th>
              <th scope="col">Steps</th>
              <th scope="col">Learners</th>
              <th scope="col">Avg progress</th>
              <th scope="col">Updated</th>
              <th scope="col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {data.data.map((r) => (
              <tr key={r._id}>
                <td>
                  <div className="bold small">{r.title}</div>
                  <div className="row" style={{ '--gap': '4px' }}>
                    <Badge tone={r.source === 'system' ? undefined : 'primary'}>{r.source}</Badge>
                    {!r.isPublished && <Badge tone="warning">Hidden</Badge>}
                  </div>
                </td>
                <td className="xs">{r.category}</td>
                <td className="small">{r.totalSteps}</td>
                <td className="small">{r.learners}</td>
                <td className="small">{r.avgProgress}%</td>
                <td className="xs muted">{fmtDate(r.updatedAt)}</td>
                <td>
                  <div className="row" style={{ '--gap': '4px', flexWrap: 'nowrap' }}>
                    <Button size="sm" variant="ghost" icon={Pencil} loading={loadingSlug === r.slug} onClick={() => openEditor(r)}>Edit</Button>
                    <Button size="sm" variant="ghost" icon={r.isPublished ? EyeOff : Eye} onClick={() => togglePublish(r)} aria-label={r.isPublished ? `Hide ${r.title}` : `Publish ${r.title}`} />
                    <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={() => setDeleting(r)} aria-label={`Delete ${r.title}`} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <RoadmapEditor initial={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {bulk && <BulkModal onClose={() => setBulk(false)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => del.mutate(deleting._id)}
        loading={del.isPending}
        danger
        title={`Delete “${deleting?.title}”?`}
        message={`${deleting?.learners || 0} student(s) follow this roadmap and will lose their progress. Consider hiding it instead. Built-in roadmaps are restored automatically on the next server start.`}
        confirmLabel="Delete roadmap"
        confirmText="DELETE"
      />
    </>
  );
}

function CommunityForm({ initial, onClose }) {
  const qc = useQueryClient();
  const { data: roadmaps } = useQuery({ queryKey: ['roadmaps', 'list', '', ''], queryFn: () => roadmapApi.list() });
  const [form, setForm] = useState({ name: initial?.name || '', description: initial?.description || '', track: initial?.track || '', tags: (initial?.tags || []).join(', ') });
  const save = useMutation({
    mutationFn: () => {
      const body = { name: form.name, description: form.description, track: form.track, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8) };
      return initial ? communityApi.update(initial._id, body) : communityApi.create(body);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['communities'] });
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  return (
    <Modal open onClose={onClose} title={initial ? 'Edit community' : 'New community'} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" loading={save.isPending} disabled={form.name.trim().length < 3} onClick={() => save.mutate()}>{initial ? 'Save' : 'Create'}</Button></>}>
      <div className="stack">
        <TextField label="Name" required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-autofocus />
        <TextAreaField label="Description" rows={3} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <SelectField label="Related career track" placeholder="General" value={form.track} onChange={(e) => setForm({ ...form, track: e.target.value })} options={(roadmaps?.data || []).map((r) => ({ value: r.slug, label: r.title }))} />
        <TextField label="Tags" hint="Comma separated" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
      </div>
    </Modal>
  );
}

function CommunitiesAdmin() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('active');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['communities', 'admin', status], queryFn: () => communityApi.list({ status, limit: 100 }) });
  const refresh = () => qc.invalidateQueries({ queryKey: ['communities'] });
  const update = useMutation({ mutationFn: ({ id, s }) => communityApi.update(id, { status: s }), onSuccess: (res) => (toast.success(res.message), refresh()), onError: (e) => toast.error(getErrorMessage(e)) });
  const del = useMutation({ mutationFn: (id) => communityApi.remove(id), onSuccess: (res) => (toast.success(res.message), setDeleting(null), refresh()), onError: (e) => toast.error(getErrorMessage(e)) });
  return (
    <>
      <div className="row-between mb-2">
        <div className="segmented" role="group" aria-label="Community status">
          <button type="button" aria-pressed={status === 'active'} onClick={() => setStatus('active')}>Active</button>
          <button type="button" aria-pressed={status === 'archived'} onClick={() => setStatus('archived')}>Archived</button>
        </div>
        <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>New community</Button>
      </div>
      {error ? <ErrorState error={error} onRetry={refetch} /> : isLoading ? <Spinner /> : data.data.items.length === 0 ? (
        <div className="card"><EmptyState icon={Hash} title="No communities" /></div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th scope="col">Community</th><th scope="col">Members</th><th scope="col">Type</th><th scope="col">Created</th><th scope="col"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {data.data.items.map((c) => (
                <tr key={c._id}>
                  <td><div className="bold small">#{c.name}</div><div className="xs muted">{c.description}</div></td>
                  <td className="small">{c.memberCount}</td>
                  <td>{c.isOfficial ? <Badge tone="primary">Official</Badge> : <Badge>Student-created</Badge>}</td>
                  <td className="xs muted">{fmtDate(c.createdAt)}</td>
                  <td>
                    <div className="row" style={{ '--gap': '4px', flexWrap: 'nowrap' }}>
                      <Button size="sm" variant="primary" icon={MessagesSquare} to={`/admin/communities/${c._id}`}>View chat</Button>
                      <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`} />
                      {status === 'active' ? (
                        <Button size="sm" variant="ghost" icon={Archive} onClick={() => update.mutate({ id: c._id, s: 'archived' })} aria-label={`Archive ${c.name}`} />
                      ) : (
                        <Button size="sm" variant="ghost" icon={RotateCcw} onClick={() => update.mutate({ id: c._id, s: 'active' })} aria-label={`Restore ${c.name}`} />
                      )}
                      <Button size="sm" variant="danger-ghost" icon={Trash2} onClick={() => setDeleting(c)} aria-label={`Delete ${c.name}`} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <CommunityForm initial={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => del.mutate(deleting._id)}
        loading={del.isPending}
        danger
        title={`Delete #${deleting?.name}?`}
        message={`All ${deleting?.memberCount || 0} memberships and the entire chat history will be permanently deleted. Archiving keeps the chat but closes the community.`}
        confirmLabel="Delete community"
        confirmText="DELETE"
      />
    </>
  );
}

function Announcements() {
  const { data: roadmaps } = useQuery({ queryKey: ['roadmaps', 'list', '', ''], queryFn: () => roadmapApi.list() });
  const [form, setForm] = useState({ title: '', body: '', audience: 'students', track: '', sendEmail: false });
  const [confirm, setConfirm] = useState(false);
  const send = useMutation({
    mutationFn: () => adminApi.announce({ ...form, track: form.audience === 'track' ? form.track : undefined }),
    onSuccess: (res) => {
      toast.success(res.message);
      setForm({ title: '', body: '', audience: 'students', track: '', sendEmail: false });
      setConfirm(false);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  return (
    <div className="card stack" style={{ maxWidth: 760 }}>
      <h2 className="row" style={{ fontSize: '1.05rem', margin: 0, '--gap': '8px' }}><Megaphone size={18} aria-hidden="true" /> Send an announcement</h2>
      <TextField label="Title" required maxLength={140} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      <TextAreaField label="Message" required rows={5} maxLength={2000} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
      <div className="form-grid">
        <SelectField label="Audience" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} options={[{ value: 'all', label: 'Everyone' }, { value: 'students', label: 'All students' }, { value: 'mentors', label: 'All mentors' }, { value: 'track', label: 'Students in one track' }]} />
        {form.audience === 'track' && <SelectField label="Career track" placeholder="Choose" value={form.track} onChange={(e) => setForm({ ...form, track: e.target.value })} options={(roadmaps?.data || []).map((r) => ({ value: r.slug, label: r.title }))} />}
      </div>
      <Checkbox label="Also email users who opted in to announcements (each email includes an unsubscribe link)" checked={form.sendEmail} onChange={(e) => setForm({ ...form, sendEmail: e.target.checked })} />
      <div>
        <Button variant="primary" icon={Send} disabled={form.title.trim().length < 3 || form.body.trim().length < 5 || (form.audience === 'track' && !form.track)} onClick={() => setConfirm(true)}>Review & send</Button>
      </div>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => send.mutate()}
        loading={send.isPending}
        title="Send this announcement?"
        message={`“${form.title}” will be delivered as an in-app notification${form.sendEmail ? ' and emailed to opted-in users' : ''}. It cannot be unsent.`}
        confirmLabel="Send now"
      />
    </div>
  );
}

export function AdminContent() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'opportunities';
  return (
    <>
      <PageTitle title="Content" subtitle="Opportunities, roadmaps, communities and announcements." />
      <Tabs
        value={tab}
        onChange={(t) => setParams({ tab: t }, { replace: true })}
        tabs={[
          { value: 'opportunities', label: 'Opportunities', icon: Briefcase },
          { value: 'roadmaps', label: 'Roadmaps', icon: Compass },
          { value: 'communities', label: 'Communities', icon: Hash },
          { value: 'announce', label: 'Announcements', icon: Megaphone },
        ]}
      />
      {tab === 'opportunities' && <OpportunitiesManager embedded />}
      {tab === 'roadmaps' && <RoadmapsAdmin />}
      {tab === 'communities' && <CommunitiesAdmin />}
      {tab === 'announce' && <Announcements />}
    </>
  );
}
