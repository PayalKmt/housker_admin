import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import { listCases, getCase, updateCase, assignCase, addCaseNote, addCaseMilestone, updateCaseMilestone } from '../api/cases.js';
import { listTeamMembers } from '../api/team.js';
import './Cases.css';

const CASE_STATUS_TRANSITIONS = {
  submitted: ['under_review', 'cancelled'],
  under_review: ['awaiting_user', 'assigned', 'cancelled'],
  awaiting_user: ['under_review', 'assigned'],
  assigned: ['in_progress', 'cancelled'],
  in_progress: ['field_visit_scheduled', 'report_under_review', 'awaiting_user', 'payment_pending', 'completed', 'cancelled'],
  field_visit_scheduled: ['report_under_review', 'in_progress', 'cancelled'],
  report_under_review: ['report_ready', 'in_progress'],
  report_ready: ['payment_pending', 'completed'],
  payment_pending: ['completed', 'in_progress'],
  completed: [], cancelled: [], closed: [],
};

const STATUS_BADGE = {
  submitted: 'badge-gray', under_review: 'badge-yellow', awaiting_user: 'badge-yellow',
  assigned: 'badge-blue', in_progress: 'badge-blue', field_visit_scheduled: 'badge-blue',
  report_under_review: 'badge-yellow', report_ready: 'badge-yellow',
  payment_pending: 'badge-yellow', completed: 'badge-green', cancelled: 'badge-red', closed: 'badge-gray',
};

const PRIORITIES = ['low', 'normal', 'high', 'urgent'];
const CASE_STATUSES = Object.keys(CASE_STATUS_TRANSITIONS);
const MILESTONE_STATUSES = ['pending', 'in_progress', 'completed'];

export default function Cases() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: '', priority: '', serviceType: '' });
  const [selected, setSelected] = useState(null);
  const [teamOptions, setTeamOptions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [milestoneLabel, setMilestoneLabel] = useState('');

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page };
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.serviceType) params.serviceType = filters.serviceType;
      const data = await listCases(params);
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load cases'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  useEffect(() => {
    listTeamMembers({ status: 'active', limit: 100 }).then((d) => setTeamOptions(d.items)).catch(() => {});
  }, []);

  const openCase = async (id) => {
    try {
      const c = await getCase(id);
      setSelected(c);
      setNoteText('');
      setMilestoneLabel('');
    } catch (err) { setError(apiErrorMessage(err)); }
  };

  const moveStatus = async (status) => {
    setBusy(true);
    try {
      const c = await updateCase(selected.id, { status });
      setSelected(c);
      load();
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const toggleMember = async (memberId) => {
    setBusy(true);
    const inTeam = (selected.assignedTeam || []).some((m) => (m._id || m) === memberId);
    try {
      const c = await assignCase(selected.id, inTeam ? { remove: [memberId] } : { add: [memberId] });
      setSelected(c);
      load();
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const submitNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setBusy(true);
    try {
      const c = await addCaseNote(selected.id, { body: noteText.trim() });
      setSelected(c);
      setNoteText('');
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const submitMilestone = async (e) => {
    e.preventDefault();
    if (!milestoneLabel.trim()) return;
    setBusy(true);
    try {
      const c = await addCaseMilestone(selected.id, { label: milestoneLabel.trim() });
      setSelected(c);
      setMilestoneLabel('');
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const changeMilestoneStatus = async (mid, status) => {
    setBusy(true);
    try {
      const c = await updateCaseMilestone(selected.id, mid, { status });
      setSelected(c);
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  if (!can('case:view_all') && !can('case:view_assigned')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Cases.</div>;
  }

  return (
    <div>
      <div className="page-head">
        <h1>Cases</h1>
      </div>

      <div className="card filter-bar">
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {CASE_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        <select value={filters.priority} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <input placeholder="Service type…" value={filters.serviceType}
          onChange={(e) => setFilters((f) => ({ ...f, serviceType: e.target.value }))} />
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr><th>Case ID</th><th>Service</th><th>Status</th><th>Priority</th><th>Team</th><th>Created</th><th /></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="empty-row">Loading…</td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={7} className="empty-row">No cases found.</td></tr>}
            {!loading && items.map((c) => (
              <tr key={c.id}>
                <td><code>{c.caseId}</code></td>
                <td>{c.serviceType || '—'}</td>
                <td><span className={`badge ${STATUS_BADGE[c.status] || 'badge-gray'}`}>{c.status?.replace(/_/g, ' ')}</span></td>
                <td>{c.priority}</td>
                <td>{(c.assignedTeam || []).length} members</td>
                <td className="field-hint">{new Date(c.createdAt).toLocaleDateString()}</td>
                <td><button type="button" className="btn btn-ghost" onClick={() => openCase(c.id)}>Open</button></td>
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

      {selected && (
        <div className="modal-overlay drawer-overlay" onClick={() => setSelected(null)}>
          <div className="drawer card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="drawer-close" onClick={() => setSelected(null)}>×</button>
            <div className="drawer-head">
              <h2><code>{selected.caseId}</code></h2>
              <span className={`badge ${STATUS_BADGE[selected.status] || 'badge-gray'}`}>{selected.status?.replace(/_/g, ' ')}</span>
              <span className="badge badge-gray">{selected.priority}</span>
            </div>
            <p className="field-hint">Service: {selected.serviceType || '—'} | Due: {selected.dueDate ? new Date(selected.dueDate).toLocaleDateString() : '—'}</p>

            {selected.userId && (
              <div className="drawer-section">
                <strong>Customer</strong>
                <p>{selected.userId.name || '—'}</p>
                <p className="field-hint" style={{ margin: '2px 0 0' }}>
                  {selected.userId.phone || '—'} · {selected.userId.email || '—'}
                </p>
              </div>
            )}

            {can('case:update') && (CASE_STATUS_TRANSITIONS[selected.status] || []).length > 0 && (
              <div className="drawer-section">
                <strong>Move to</strong>
                <div className="action-row">
                  {(CASE_STATUS_TRANSITIONS[selected.status] || []).map((s) => (
                    <button key={s} type="button" className="btn btn-ghost" disabled={busy} onClick={() => moveStatus(s)}>
                      {s.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {can('case:assign') && (
              <div className="drawer-section">
                <strong>Team ({(selected.assignedTeam || []).length})</strong>
                <div className="perm-grid">
                  {teamOptions.map((m) => {
                    const inTeam = (selected.assignedTeam || []).some((t) => (t._id || t.id || t) === m.id);
                    return (
                      <label key={m.id} className="perm-check">
                        <input type="checkbox" checked={inTeam} disabled={busy}
                          onChange={() => toggleMember(m.id)} />
                        {m.name} <span className="field-hint">({m.role})</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="drawer-section">
              <strong>Milestones</strong>
              <div className="milestones">
                {(selected.milestones || []).map((ms) => (
                  <div key={ms._id} className={`milestone milestone-${ms.status}`}>
                    <span>{ms.label}</span>
                    {can('case:update') && (
                      <select value={ms.status} disabled={busy}
                        onChange={(e) => changeMilestoneStatus(ms._id, e.target.value)}>
                        {MILESTONE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    )}
                  </div>
                ))}
                {(selected.milestones || []).length === 0 && <p className="field-hint">No milestones yet.</p>}
              </div>
              {can('case:update') && (
                <form onSubmit={submitMilestone} className="note-form">
                  <input placeholder="Milestone label…" value={milestoneLabel}
                    onChange={(e) => setMilestoneLabel(e.target.value)} />
                  <button type="submit" className="btn btn-ghost" disabled={busy || !milestoneLabel.trim()}>+ Add</button>
                </form>
              )}
            </div>

            <div className="drawer-section">
              <strong>Internal Notes</strong>
              <div className="notes-thread">
                {(selected.internalNotes || []).length === 0 && <p className="field-hint">No notes yet.</p>}
                {(selected.internalNotes || []).map((n, i) => (
                  <div key={n._id || i} className={`note${n.important ? ' note-important' : ''}`}>
                    <div className="note-meta">
                      <span>{n.authorId?.name || 'Team'}</span>
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p>{n.body}</p>
                  </div>
                ))}
              </div>
              {can('case:update') && (
                <form onSubmit={submitNote} className="note-form">
                  <textarea rows={2} placeholder="Add a note…" value={noteText}
                    onChange={(e) => setNoteText(e.target.value)} />
                  <div className="action-row">
                    <button type="submit" className="btn btn-primary" disabled={busy || !noteText.trim()}>Add Note</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
