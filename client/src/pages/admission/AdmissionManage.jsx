import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { BookOpen, Building2, GraduationCap } from 'lucide-react';
import { admissionApi } from '../../services/api';
import { getErrorMessage } from '../../lib/http';
import { PageTitle } from '../../components/common/PageTitle';
import { Badge, Button, CardSkeleton, EmptyState, ErrorState, SelectField, Tabs, TextAreaField, TextField } from '../../components/ui';

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

function useSave(fn, keys, done) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res) => {
      toast.success(res.message || 'Saved');
      keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      done?.();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

function Institutions() {
  const empty = { name: '', type: 'college', location: '', website: '', description: '' };
  const [f, setF] = useState(empty);
  const list = useQuery({ queryKey: ['admission', 'institutions'], queryFn: () => admissionApi.institutions({ limit: 100 }), select: (r) => r.data });
  const save = useSave(() => admissionApi.createInstitution({ ...f, slug: slugify(f.name) }), ['admission'], () => setF(empty));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="grid-2" style={{ alignItems: 'start' }}>
      <form className="card stack" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <h2 style={{ margin: 0 }}>Add an institution</h2>
        <TextField label="Name" required value={f.name} onChange={set('name')} />
        <SelectField label="Type" value={f.type} onChange={set('type')} options={['university', 'college', 'polytechnic', 'school', 'online'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} />
        <TextField label="Location" value={f.location} onChange={set('location')} />
        <TextField label="Website" type="url" placeholder="https://…" value={f.website} onChange={set('website')} />
        <TextAreaField label="Description" maxLength={2000} value={f.description} onChange={set('description')} />
        <div><Button type="submit" variant="primary" loading={save.isPending} disabled={f.name.trim().length < 3}>Save institution</Button></div>
      </form>
      <section className="stack">
        <h2 style={{ margin: 0 }}>Listed institutions</h2>
        {list.isLoading ? <CardSkeleton lines={4} /> : list.error ? <ErrorState error={list.error} onRetry={list.refetch} /> : !list.data.items.length ? (
          <EmptyState icon={Building2} title="No institutions yet">Add the first one with the form.</EmptyState>
        ) : (
          <ul className="list-plain">
            {list.data.items.map((i) => (
              <li key={i._id} className="list-row"><div className="flex-1"><div className="bold">{i.name}</div><div className="xs muted">{i.type} · {i.location || 'location not set'}</div></div>{i.isVerified && <Badge tone="success">Verified</Badge>}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Programmes() {
  const empty = { institution: '', name: '', level: 'ug', duration: '', eligibility: '', fee: '', deadline: '' };
  const [f, setF] = useState(empty);
  const insts = useQuery({ queryKey: ['admission', 'institutions'], queryFn: () => admissionApi.institutions({ limit: 100 }), select: (r) => r.data });
  const list = useQuery({ queryKey: ['admission', 'programmes'], queryFn: () => admissionApi.programmes({ limit: 100 }), select: (r) => r.data });
  const save = useSave(() => admissionApi.createProgramme({ ...f, slug: slugify(f.name), deadline: f.deadline || null }), ['admission'], () => setF(empty));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="grid-2" style={{ alignItems: 'start' }}>
      <form className="card stack" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <h2 style={{ margin: 0 }}>Add a programme</h2>
        <SelectField label="Institution" required value={f.institution} onChange={set('institution')} placeholder="Choose…" options={(insts.data?.items || []).map((i) => ({ value: i._id, label: i.name }))} />
        <TextField label="Programme name" required value={f.name} onChange={set('name')} />
        <SelectField label="Level" value={f.level} onChange={set('level')} options={[['diploma', 'Diploma'], ['ug', 'Undergraduate'], ['pg', 'Postgraduate'], ['phd', 'PhD'], ['certification', 'Certification']].map(([value, label]) => ({ value, label }))} />
        <TextField label="Duration" placeholder="e.g. 4 years" value={f.duration} onChange={set('duration')} />
        <TextField label="Fee" value={f.fee} onChange={set('fee')} />
        <TextField label="Application deadline" type="date" value={f.deadline} onChange={set('deadline')} />
        <TextAreaField label="Eligibility" maxLength={1000} value={f.eligibility} onChange={set('eligibility')} />
        <div><Button type="submit" variant="primary" loading={save.isPending} disabled={!f.institution || f.name.trim().length < 3}>Save programme</Button></div>
      </form>
      <section className="stack">
        <h2 style={{ margin: 0 }}>Programmes</h2>
        {list.isLoading ? <CardSkeleton lines={4} /> : list.error ? <ErrorState error={list.error} onRetry={list.refetch} /> : !list.data.items.length ? (
          <EmptyState icon={GraduationCap} title="No programmes yet">Add an institution first, then its programmes.</EmptyState>
        ) : (
          <ul className="list-plain">{list.data.items.map((p) => <li key={p._id} className="list-row"><div className="flex-1"><div className="bold">{p.name}</div><div className="xs muted">{p.level?.toUpperCase()} · {p.duration || 'duration not set'}</div></div></li>)}</ul>
        )}
      </section>
    </div>
  );
}

function Knowledge() {
  const empty = { institution: '', title: '', content: '', source: '' };
  const [f, setF] = useState(empty);
  const insts = useQuery({ queryKey: ['admission', 'institutions'], queryFn: () => admissionApi.institutions({ limit: 100 }), select: (r) => r.data });
  const list = useQuery({ queryKey: ['admission', 'knowledge'], queryFn: () => admissionApi.knowledge({ limit: 50 }), select: (r) => r.data });
  const save = useSave(() => admissionApi.createKnowledge({ ...f, isApproved: true }), ['admission'], () => setF(empty));
  const approve = useSave((id) => admissionApi.approveKnowledge(id), ['admission']);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="grid-2" style={{ alignItems: 'start' }}>
      <form className="card stack" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <h2 style={{ margin: 0 }}>Add approved knowledge</h2>
        <p className="small muted mb-0">The admission assistant answers <strong>only</strong> from approved entries like these — it never guesses fees or dates.</p>
        <SelectField label="Institution" required value={f.institution} onChange={set('institution')} placeholder="Choose…" options={(insts.data?.items || []).map((i) => ({ value: i._id, label: i.name }))} />
        <TextField label="Title" required value={f.title} onChange={set('title')} />
        <TextAreaField label="Content" required maxLength={5000} value={f.content} onChange={set('content')} />
        <TextField label="Source (handbook, page, date)" value={f.source} onChange={set('source')} />
        <div><Button type="submit" variant="primary" loading={save.isPending} disabled={!f.institution || f.title.trim().length < 3 || f.content.trim().length < 10}>Save & approve</Button></div>
      </form>
      <section className="stack">
        <h2 style={{ margin: 0 }}>Knowledge base</h2>
        {list.isLoading ? <CardSkeleton lines={4} /> : list.error ? <ErrorState error={list.error} onRetry={list.refetch} /> : !list.data.items.length ? (
          <EmptyState icon={BookOpen} title="Nothing here yet">Add the first approved entry.</EmptyState>
        ) : (
          <ul className="list-plain">
            {list.data.items.map((k) => (
              <li key={k._id} className="list-row">
                <div className="flex-1"><div className="bold">{k.title}</div><div className="xs muted">{k.source || 'no source'}</div></div>
                {k.isApproved ? <Badge tone="success">Approved</Badge> : <Button size="sm" onClick={() => approve.mutate(k._id)} loading={approve.isPending}>Approve</Button>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function AdmissionManage() {
  const [tab, setTab] = useState('institutions');
  return (
    <>
      <PageTitle title="Admission content" subtitle="Institutions, programmes and approved facts that power the Admissions assistant." />
      <Tabs label="Admission content" value={tab} onChange={setTab} tabs={[{ value: 'institutions', label: 'Institutions', icon: Building2 }, { value: 'programmes', label: 'Programmes', icon: GraduationCap }, { value: 'knowledge', label: 'Knowledge base', icon: BookOpen }]} />
      <div style={{ marginTop: 16 }}>{tab === 'institutions' ? <Institutions /> : tab === 'programmes' ? <Programmes /> : <Knowledge />}</div>
    </>
  );
}
