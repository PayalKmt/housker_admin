import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import {
  listUsers, getUser, createUser, updateUserKyc, blockUser, unblockUser, addUserNote,
} from '../api/users.js';
import './Users.css';

const USER_TYPES = ['nrk', 'kp', 'landowner', 'buyer_investor', 'guest'];
const KYC_STATUSES = ['not_submitted', 'pending', 'verified', 'rejected'];
const KYC_BADGE = { verified: 'badge-green', rejected: 'badge-red', pending: 'badge-yellow', not_submitted: 'badge-gray' };

export default function Users() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ userType: '', status: '', kycStatus: '', search: '' });
  const [selected, setSelected] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', email: '', userType: 'guest' });
  const [formError, setFormError] = useState('');

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page };
      if (filters.userType) params.userType = filters.userType;
      if (filters.status) params.status = filters.status;
      if (filters.kycStatus) params.kycStatus = filters.kycStatus;
      if (filters.search) params.search = filters.search;
      const data = await listUsers(params);
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load users'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  const openUser = async (id) => {
    try {
      const u = await getUser(id);
      setSelected(u);
      setNoteText('');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load user'));
    }
  };

  const updateKyc = async (kycStatus) => {
    setBusy(true);
    try {
      const u = await updateUserKyc(selected.id, kycStatus);
      setSelected(u);
      load();
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const toggleBlock = async () => {
    setBusy(true);
    try {
      const u = selected.status === 'blocked' ? await unblockUser(selected.id) : await blockUser(selected.id);
      setSelected(u);
      load();
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const submitNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setBusy(true);
    try {
      const u = await addUserNote(selected.id, noteText.trim());
      setSelected(u);
      setNoteText('');
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const submitCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    setBusy(true);
    try {
      await createUser(form);
      setShowCreate(false);
      setForm({ name: '', phone: '', email: '', userType: 'guest' });
      load();
    } catch (err) { setFormError(apiErrorMessage(err, 'Could not create user')); }
    finally { setBusy(false); }
  };

  if (!can('user:view')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Users.</div>;
  }

  return (
    <div>
      <div className="page-head">
        <h1>Users</h1>
        {can('user:manage') && (
          <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add User</button>
        )}
      </div>

      <div className="card filter-bar">
        <input placeholder="Search name / phone / email…" value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} />
        <select value={filters.userType} onChange={(e) => setFilters((f) => ({ ...f, userType: e.target.value }))}>
          <option value="">All types</option>
          {USER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.kycStatus} onChange={(e) => setFilters((f) => ({ ...f, kycStatus: e.target.value }))}>
          <option value="">All KYC</option>
          {KYC_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th><th>Contact</th><th>Type</th><th>KYC</th><th>Status</th><th>Joined</th><th />
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="empty-row">Loading…</td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={7} className="empty-row">No users found.</td></tr>}
            {!loading && items.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td className="field-hint">{u.phone || u.email || '—'}</td>
                <td>{u.userType}</td>
                <td><span className={`badge ${KYC_BADGE[u.kycStatus] || 'badge-gray'}`}>{u.kycStatus}</span></td>
                <td><span className={`badge ${u.status === 'active' ? 'badge-green' : 'badge-red'}`}>{u.status}</span></td>
                <td className="field-hint">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td>
                  <button type="button" className="btn btn-ghost" onClick={() => openUser(u.id)}>View</button>
                </td>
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
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="drawer-head">
              <h2>{selected.name}</h2>
              <span className={`badge ${selected.status === 'active' ? 'badge-green' : 'badge-red'}`}>{selected.status}</span>
            </div>
            <p className="field-hint">{selected.phone} {selected.email}</p>
            <p>Type: <strong>{selected.userType}</strong> | Language: {selected.language} | Country: {selected.country || '—'}</p>

            {can('user:manage') && (
              <div className="drawer-section">
                <strong>KYC Status</strong>
                <select value={selected.kycStatus} disabled={busy}
                  onChange={(e) => updateKyc(e.target.value)}>
                  {KYC_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}

            {can('user:manage') && (
              <div className="drawer-section action-row">
                <button type="button" className={`btn ${selected.status === 'active' ? 'btn-danger' : 'btn-ghost'}`}
                  disabled={busy} onClick={toggleBlock}>
                  {selected.status === 'active' ? 'Block User' : 'Unblock User'}
                </button>
              </div>
            )}

            <div className="drawer-section">
              <strong>Internal Notes</strong>
              <div className="notes-thread">
                {(selected.internalNotes || []).length === 0 && <p className="field-hint">No notes yet.</p>}
                {(selected.internalNotes || []).map((n, i) => (
                  <div key={n._id || i} className="note">
                    <div className="note-meta">
                      <span>{n.authorId?.name || 'Unknown'}</span>
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p>{n.body}</p>
                  </div>
                ))}
              </div>
              {can('user:manage') && (
                <form onSubmit={submitNote} className="note-form">
                  <textarea rows={2} placeholder="Add a note…" value={noteText}
                    onChange={(e) => setNoteText(e.target.value)} />
                  <div className="action-row">
                    <button type="submit" className="btn btn-primary" disabled={busy || !noteText.trim()}>Add Note</button>
                  </div>
                </form>
              )}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Add User</h2>
            {formError && <div className="alert-error">{formError}</div>}
            <form onSubmit={submitCreate}>
              <div className="field">
                <label>Name *</label>
                <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="field">
                <label>Phone</label>
                <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="field">
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="field">
                <label>User Type</label>
                <select value={form.userType} onChange={(e) => setForm((f) => ({ ...f, userType: e.target.value }))}>
                  {USER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={busy}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
