import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  AlarmClock, Bookmark, Building2, CheckCircle2, Compass, ExternalLink, Inbox, MessageSquare, Send, Trash2, Trophy, XCircle,
} from 'lucide-react';
import { opportunityApi } from '../../services/api';
import { getErrorMessage } from '../../lib/http';
import { daysUntil, fmtDate, titleCase } from '../../lib/format';
import { PageTitle } from '../../components/common/PageTitle';
import { Badge, Button, CardSkeleton, EmptyState, ErrorState, Pagination, StatCard, Tabs } from '../../components/ui';
import { OpportunityCard, SOURCE_LABEL } from '../../components/opportunities/OpportunityCard';
import { useAuth } from '../../store/auth.store';

const STATUSES = [
  { key: 'saved', label: 'Saved', icon: Bookmark, tone: undefined },
  { key: 'applied', label: 'Applied', icon: Send, tone: 'info' },
  { key: 'interview', label: 'Interview', icon: MessageSquare, tone: 'warning' },
  { key: 'offer', label: 'Offer', icon: Trophy, tone: 'success' },
  { key: 'rejected', label: 'Not selected', icon: XCircle, tone: 'danger' },
];
const TYPES = ['job', 'internship', 'hackathon', 'competition', 'scholarship', 'workshop', 'event'];

/* ------------------------------------------------------------------ Discover */
function Discover({ initialQ = '' }) {
  const user = useAuth((s) => s.user);
  const [q, setQ] = useState(initialQ);
  const [type, setType] = useState('');
  const [forMe, setForMe] = useState(Boolean(user?.careerTracks?.length));
  const [page, setPage] = useState(1);
  const params = { q: q.trim() || undefined, type: type || undefined, forMe: forMe ? 'true' : undefined, page, limit: 12 };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['opportunities', 'list', params],
    queryFn: () => opportunityApi.list(params),
    select: (res) => res.data,
    placeholderData: (prev) => prev,
  });
  const change = (setter) => (e) => {
    setter(e.target.type === 'checkbox' ? e.target.checked : e.target.value);
    setPage(1);
  };
  return (
    <div className="stack">
      <div className="row" style={{ '--gap': '10px', flexWrap: 'wrap' }}>
        <label style={{ flex: '1 1 240px' }}>
          <span className="sr-only">Search opportunities</span>
          <input className="input" type="search" placeholder="Search title, company or city…" value={q} onChange={change(setQ)} />
        </label>
        <label>
          <span className="sr-only">Type</span>
          <select className="select" value={type} onChange={change(setType)} style={{ width: 'auto' }}>
            <option value="">All types</option>
            {TYPES.map((t) => (
              <option key={t} value={t}>{titleCase(t)}</option>
            ))}
          </select>
        </label>
        {user?.careerTracks?.length > 0 && (
          <label className="row small" style={{ '--gap': '6px' }}>
            <input type="checkbox" checked={forMe} onChange={change(setForMe)} /> Matches my roadmap
          </label>
        )}
        {isFetching && !isLoading && <span className="xs subtle" aria-live="polite">Updating…</span>}
      </div>
      {isLoading ? (
        <div className="grid-3">
          <CardSkeleton lines={5} />
          <CardSkeleton lines={5} />
          <CardSkeleton lines={5} />
        </div>
      ) : error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : data.items.length === 0 ? (
        <EmptyState icon={Inbox} title="Nothing matches yet">
          Try removing a filter. New internships, jobs and hackathons are added by your mentors and admins — you will be notified when something fits your roadmap.
        </EmptyState>
      ) : (
        <>
          <div className="grid-3">
            {data.items.map((o) => (
              <OpportunityCard key={o._id} opp={o} />
            ))}
          </div>
          <Pagination pagination={data.pagination} onPage={setPage} />
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ My tracker */
function TrackerRow({ item }) {
  const qc = useQueryClient();
  const o = item.opportunity;
  const [notes, setNotes] = useState(item.notes || '');
  const [open, setOpen] = useState(false);
  const left = daysUntil(o.deadline);
  const urgent = item.status === 'saved' && left !== null && left >= 0 && left <= 3;
  const expired = left !== null && left < 0 && item.status === 'saved';
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['applications'] });
    qc.invalidateQueries({ queryKey: ['opportunities'] });
  };
  const save = useMutation({
    mutationFn: (body) => opportunityApi.track(o._id, body),
    onSuccess: (res) => {
      toast.success(res.message || 'Saved');
      refresh();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
  const remove = useMutation({
    mutationFn: () => opportunityApi.untrack(o._id),
    onSuccess: () => {
      toast.success('Removed from your tracker');
      refresh();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
  return (
    <li className="card" style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10, borderColor: urgent ? 'var(--danger)' : undefined }}>
      <div className="row-between" style={{ alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <div className="row" style={{ '--gap': '6px', flexWrap: 'wrap' }}>
            <Badge>{titleCase(o.type)}</Badge>
            {o.source && o.source !== 'other' && <Badge>{SOURCE_LABEL[o.source] || o.source}</Badge>}
            {o.status === 'closed' && <Badge tone="warning">Closed by poster</Badge>}
          </div>
          <h3 style={{ margin: '6px 0 2px', fontSize: '1.02rem' }}>{o.title}</h3>
          <div className="xs muted row" style={{ '--gap': '6px', flexWrap: 'wrap' }}>
            <Building2 size={12} aria-hidden="true" /> {o.organization}
            {o.deadline && (
              <>
                <span aria-hidden="true">·</span>
                <span style={urgent || expired ? { color: 'var(--danger)', fontWeight: 700 } : undefined}>
                  {expired
                    ? `Deadline passed (${fmtDate(o.deadline)})`
                    : left === 0
                      ? 'Closes today'
                      : left !== null
                        ? `${left} day${left === 1 ? '' : 's'} left · ${fmtDate(o.deadline)}`
                        : fmtDate(o.deadline)}
                </span>
              </>
            )}
          </div>
        </div>
        <div className="row" style={{ '--gap': '8px', flexWrap: 'wrap' }}>
          <label className="sr-only" htmlFor={`status-${item._id}`}>Application status</label>
          <select
            id={`status-${item._id}`}
            className="select"
            style={{ width: 'auto', minHeight: 34 }}
            value={item.status}
            disabled={save.isPending}
            onChange={(e) => save.mutate({ status: e.target.value, notes: item.notes || '' })}
          >
            {STATUSES.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
          {o.url && (
            <Button size="sm" variant="primary" href={o.url} target="_blank" rel="noopener noreferrer" iconRight={ExternalLink}>
              {item.status === 'saved' ? 'Apply' : 'Open'}
              <span className="sr-only"> (opens in a new tab)</span>
            </Button>
          )}
        </div>
      </div>
      {urgent && (
        <p className="small mb-0" style={{ color: 'var(--danger)' }} role="status">
          <AlarmClock size={14} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> Closing soon — apply, then move this to “Applied”.
        </p>
      )}
      <div className="row-between">
        <button type="button" className="linklike small" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? 'Hide notes' : item.notes ? 'Edit notes' : 'Add notes'}
        </button>
        <Button size="sm" variant="ghost" icon={Trash2} onClick={() => remove.mutate()} loading={remove.isPending} aria-label={`Remove ${o.title} from tracker`}>
          Remove
        </Button>
      </div>
      {open && (
        <div className="stack" style={{ '--gap': '8px' }}>
          <label className="sr-only" htmlFor={`notes-${item._id}`}>Notes</label>
          <textarea
            id={`notes-${item._id}`}
            className="textarea"
            rows={3}
            maxLength={1000}
            placeholder="Referral name, interview date, what to prepare…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div>
            <Button size="sm" variant="primary" loading={save.isPending} onClick={() => save.mutate({ status: item.status, notes })}>
              Save notes
            </Button>
          </div>
        </div>
      )}
      {!open && item.notes && <p className="small muted mb-0" style={{ whiteSpace: 'pre-wrap' }}>{item.notes}</p>}
    </li>
  );
}

function Tracker({ onDiscover }) {
  const [filter, setFilter] = useState('all');
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['applications', 'mine'],
    queryFn: opportunityApi.myApplications,
    select: (res) => res.data,
  });
  const items = useMemo(() => data || [], [data]);
  const counts = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s.key, items.filter((i) => i.status === s.key).length])), [items]);
  const dueSoon = useMemo(
    () =>
      items.filter((i) => {
        const d = daysUntil(i.opportunity.deadline);
        return i.status === 'saved' && d !== null && d >= 0 && d <= 7;
      }),
    [items],
  );
  const shown = items.filter((i) => {
    if (filter === 'all') return true;
    if (filter === 'due') return dueSoon.includes(i);
    return i.status === filter;
  });

  if (isLoading) return <div className="grid-3"><CardSkeleton lines={3} /><CardSkeleton lines={3} /><CardSkeleton lines={3} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!items.length) {
    return (
      <EmptyState icon={Bookmark} title="Your tracker is empty" action={<Button variant="primary" icon={Compass} onClick={onDiscover}>Discover opportunities</Button>}>
        Tap “Save to tracker” on any opportunity. Then move it from Saved → Applied → Interview → Offer so you always know what is next.
      </EmptyState>
    );
  }
  return (
    <div className="stack">
      <div className="grid-4" role="group" aria-label="Filter your tracker by status">
        <StatCard icon={Inbox} label="All" value={items.length} onClick={() => setFilter('all')} active={filter === 'all'} />
        {STATUSES.map((s) => (
          <StatCard key={s.key} icon={s.icon} tone={s.tone} label={s.label} value={counts[s.key]} onClick={() => setFilter(filter === s.key ? 'all' : s.key)} active={filter === s.key} />
        ))}
        <StatCard icon={AlarmClock} tone="danger" label="Closing within 7 days" value={dueSoon.length} hint="Saved but not applied" onClick={() => setFilter(filter === 'due' ? 'all' : 'due')} active={filter === 'due'} />
      </div>
      {shown.length === 0 ? (
        <EmptyState icon={CheckCircle2} title="Nothing in this view" action={<Button size="sm" onClick={() => setFilter('all')}>Show everything</Button>}>
          No applications match this filter.
        </EmptyState>
      ) : (
        <ul className="stack" style={{ padding: 0, margin: 0 }} aria-label="Tracked opportunities">
          {shown.map((i) => (
            <TrackerRow key={i._id} item={i} />
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Job boards */
function Boards() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['opportunities', 'external'],
    queryFn: opportunityApi.external,
    select: (res) => res.data,
  });
  if (isLoading) return <div className="grid-3"><CardSkeleton lines={3} /><CardSkeleton lines={3} /></div>;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  return (
    <div className="stack" style={{ '--gap': '22px' }}>
      <p className="small muted mb-0">Ready-made searches on trusted public job boards, based on your roadmap. Never pay a fee to apply for a job. When you find something good, save it in your tracker.</p>
      {data.searches.map((s) => (
        <section key={s.track} aria-label={`Searches for ${s.track}`}>
          <h2 style={{ fontSize: '1.05rem' }}>
            Live listings for <span style={{ color: 'var(--primary)' }}>{s.track}</span>
          </h2>
          <div className="grid-3">
            {s.links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="card card-hover card-link row">
                <Badge>{SOURCE_LABEL[l.source] || l.source.toUpperCase()}</Badge>
                <span className="flex-1 small bold">{l.label}</span>
                <ExternalLink size={15} aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ page */
export function StudentOpportunities() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab = ['discover', 'tracker', 'boards'].includes(requested) ? requested : 'discover';
  const go = (value) => setParams(value === 'discover' ? {} : { tab: value }, { replace: true }); // switching tabs drops the search text on purpose
  const tracked = useQuery({ queryKey: ['applications', 'mine'], queryFn: opportunityApi.myApplications, select: (res) => res.data });
  const active = (tracked.data || []).filter((i) => ['saved', 'applied', 'interview'].includes(i.status)).length;

  return (
    <>
      <PageTitle title="Opportunities" subtitle="Find internships, jobs and challenges — then track every application to the finish." />
      <Tabs
        label="Opportunities sections"
        value={tab}
        onChange={go}
        tabs={[
          { value: 'discover', label: 'Discover', icon: Compass },
          { value: 'tracker', label: 'My tracker', icon: Bookmark, count: active },
          { value: 'boards', label: 'Job boards', icon: ExternalLink },
        ]}
      />
      <div style={{ marginTop: 16 }} role="tabpanel">
        {tab === 'discover' && <Discover initialQ={params.get('q') || ''} />}
        {tab === 'tracker' && <Tracker onDiscover={() => go('discover')} />}
        {tab === 'boards' && <Boards />}
      </div>
    </>
  );
}
