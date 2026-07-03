import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import { listEnquiries, createEnquiry } from '../api/enquiries.js';
import {
  ENQUIRY_TYPES, ENQUIRY_SOURCES, ENQUIRY_STATUSES, ENQUIRY_STATUS_LABELS,
  ENQUIRY_STATUS_BADGE, PRIORITIES, PRIORITY_BADGE,
} from '../constants/enquiry.js';
import EnquiryDrawer from '../components/EnquiryDrawer.jsx';
import './Enquiries.css';

const EMPTY_CREATE = {
  type: 'service', source: 'admin_manual', serviceName: '', priority: 'normal',
  guestName: '', guestPhone: '', guestEmail: '',
};

function CreateEnquiryModal({ onCancel, onCreated }) {
  const [form, setForm] = useState(EMPTY_CREATE);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.guestName.trim()) return setError('Guest name is required');
    if (!form.guestPhone.trim() && !form.guestEmail.trim()) return setError('A phone or email is required');

    setSaving(true);
    try {
      const created = await createEnquiry({
        type: form.type,
        source: form.source,
        serviceName: form.serviceName || undefined,
        priority: form.priority,
        guestInfo: { name: form.guestName, phone: form.guestPhone || undefined, email: form.guestEmail || undefined },
      });
      onCreated(created);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create enquiry'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <form className="modal-card card" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>New Enquiry</h2>
        <p className="field-hint" style={{ marginBottom: 14 }}>
          For manually logging a guest enquiry (walk-in, phone call, etc). App-originated enquiries arrive automatically.
        </p>
        {error && <div className="alert-error">{error}</div>}

        <div className="field">
          <label htmlFor="enq-type">Type</label>
          <select id="enq-type" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
            {ENQUIRY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="enq-source">Source</label>
          <select id="enq-source" value={form.source} onChange={(e) => setForm((f) => ({ ...f, source: e.target.value }))}>
            {ENQUIRY_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="enq-service">Service / subject</label>
          <input id="enq-service" value={form.serviceName} onChange={(e) => setForm((f) => ({ ...f, serviceName: e.target.value }))} />
        </div>
        <div className="field">
          <label htmlFor="enq-priority">Priority</label>
          <select id="enq-priority" value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="enq-guest-name">Guest name</label>
          <input id="enq-guest-name" value={form.guestName} onChange={(e) => setForm((f) => ({ ...f, guestName: e.target.value }))} required />
        </div>
        <div className="field">
          <label htmlFor="enq-guest-phone">Guest phone</label>
          <input id="enq-guest-phone" value={form.guestPhone} onChange={(e) => setForm((f) => ({ ...f, guestPhone: e.target.value }))} />
        </div>
        <div className="field">
          <label htmlFor="enq-guest-email">Guest email</label>
          <input id="enq-guest-email" type="email" value={form.guestEmail} onChange={(e) => setForm((f) => ({ ...f, guestEmail: e.target.value }))} />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create'}</button>
        </div>
      </form>
    </div>
  );
}

export default function Enquiries({ forceType } = {}) {
  const { can } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Seed status from the dashboard's deep-link params (status=new&range=today,
  // due=overdue) once, at init — no effect needed since this only depends on
  // the params present on first render.
  const [filters, setFilters] = useState(() => {
    const status = searchParams.get('status');
    return { status: status && ENQUIRY_STATUSES.includes(status) ? status : '', priority: '', type: forceType || '', search: '' };
  });
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page };
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      // forceType overrides the type filter — can't be changed by the user
      params.type = forceType || filters.type || undefined;
      if (!params.type) delete params.type;
      if (filters.search) params.search = filters.search;
      if (searchParams.get('range') === 'today') {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        params.dateFrom = start.toISOString();
      }
      if (searchParams.get('due') === 'overdue') {
        params.followUpBefore = new Date().toISOString();
      }
      const data = await listEnquiries(params);
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load enquiries'));
    } finally {
      setLoading(false);
    }
  }, [filters, searchParams, forceType]);

  // load() flips the loading flag synchronously so the spinner shows on every
  // filter/page change, not just the initial mount — an intentional fetch-on-deps
  // pattern, not an effect that could be replaced by computing state during render.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  const canViewAny = can('enquiry:view_all') || can('enquiry:view_assigned');

  if (!canViewAny) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to the Enquiry Center.</div>;
  }

  return (
    <div>
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1>{forceType === 'joint_development' ? 'Joint Development Enquiries' : forceType === 'project' ? 'Project Enquiries' : 'Unified Enquiry Center'}</h1>
          <p className="page-sub">{forceType === 'joint_development' ? 'Landowner partnership pipeline.' : forceType === 'project' ? 'Interest submitted by users against listed projects.' : 'The master inbox for every enquiry from every source.'}</p>
        </div>
        {can('enquiry:create') && (
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>+ New Enquiry</button>
        )}
      </div>

      <div className="card filter-bar">
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{ENQUIRY_STATUS_LABELS[s]}</option>)}
        </select>
        <select value={filters.priority} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
          <option value="">All types</option>
          {ENQUIRY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input
          placeholder="Search enquiry ID, service, guest…"
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
        />
        {(searchParams.get('range') || searchParams.get('due')) && (
          <button type="button" className="btn btn-ghost" onClick={() => setSearchParams({})}>Clear deep-link filter</button>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Enquiry ID</th>
              <th>Contact</th>
              <th>Service</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Assigned To</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="empty-row">Loading…</td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={7} className="empty-row">No enquiries found.</td></tr>}
            {!loading && items.map((e) => (
              <tr key={e.id} className="clickable-row" onClick={() => setOpenId(e.id)}>
                <td>{e.enquiryId}</td>
                <td>{e.guestInfo?.name || e.userId || '—'}</td>
                <td>{e.serviceName || '—'}</td>
                <td><span className={`badge ${ENQUIRY_STATUS_BADGE[e.status]}`}>{ENQUIRY_STATUS_LABELS[e.status]}</span></td>
                <td><span className={`badge ${PRIORITY_BADGE[e.priority]}`}>{e.priority}</span></td>
                <td>{e.assignedTo ? (e.assignedTo.name || e.assignedTo) : '—'}</td>
                <td>{new Date(e.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {meta.totalPages > 1 && (
          <div className="pagination">
            <button type="button" className="btn btn-ghost" disabled={meta.page <= 1} onClick={() => load(meta.page - 1)}>Prev</button>
            <span>Page {meta.page} of {meta.totalPages}</span>
            <button type="button" className="btn btn-ghost" disabled={meta.page >= meta.totalPages} onClick={() => load(meta.page + 1)}>Next</button>
          </div>
        )}
      </div>

      {creating && (
        <CreateEnquiryModal
          onCancel={() => setCreating(false)}
          onCreated={() => { setCreating(false); load(1); }}
        />
      )}

      {openId && (
        <EnquiryDrawer
          enquiryId={openId}
          onClose={() => setOpenId(null)}
          onChanged={() => load(meta.page)}
        />
      )}
    </div>
  );
}
