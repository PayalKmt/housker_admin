import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import {
  listTeamMembers, createTeamMember, updateTeamMember, deactivateTeamMember, reactivateTeamMember,
} from '../api/team.js';
import { ROLES, ROLE_LABELS, PERMISSIONS, PERMISSION_LABELS } from '../constants/roles.js';
import './Team.css';

const EMPTY_FORM = { name: '', email: '', password: '', role: ROLES[1], permissions: [] };

function MemberForm({ initial, isEdit, onCancel, onSave }) {
  const [form, setForm] = useState(initial);
  const [touchedPerms, setTouchedPerms] = useState(isEdit);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const togglePerm = (perm) => {
    setTouchedPerms(true);
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(perm)
        ? f.permissions.filter((p) => p !== perm)
        : [...f.permissions, perm],
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) return setError('Name is required');
    if (!isEdit && !form.email.trim()) return setError('Email is required');
    if (!isEdit && form.password.length < 8) return setError('Password must be at least 8 characters');

    setSaving(true);
    try {
      const payload = isEdit
        ? { name: form.name, role: form.role, ...(touchedPerms ? { permissions: form.permissions } : {}) }
        : {
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          ...(touchedPerms && form.permissions.length ? { permissions: form.permissions } : {}),
        };
      await onSave(payload);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save team member'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <form className="modal-card card" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{isEdit ? 'Edit Team Member' : 'New Team Member'}</h2>
        {error && <div className="alert-error">{error}</div>}

        <div className="field">
          <label htmlFor="tm-name">Name</label>
          <input id="tm-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
        </div>

        {!isEdit && (
          <>
            <div className="field">
              <label htmlFor="tm-email">Email</label>
              <input id="tm-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
            </div>
            <div className="field">
              <label htmlFor="tm-password">Temporary password</label>
              <input id="tm-password" type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="Min. 8 characters" required />
            </div>
          </>
        )}

        <div className="field">
          <label htmlFor="tm-role">Role</label>
          <select id="tm-role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
        </div>

        <div className="field">
          <label>
            Permissions
            {!touchedPerms && <span className="field-hint"> (leave unchecked to use the role&apos;s defaults)</span>}
          </label>
          <div className="perm-grid">
            {PERMISSIONS.map((perm) => (
              <label key={perm} className="perm-check">
                <input
                  type="checkbox"
                  checked={form.permissions.includes(perm)}
                  onChange={() => togglePerm(perm)}
                />
                {PERMISSION_LABELS[perm] || perm}
              </label>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Team() {
  const { can } = useAuth();
  const canManage = can('team:manage');

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ role: '', status: '', search: '' });
  const [modal, setModal] = useState(null); // { mode: 'create'|'edit', member? }
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page };
      if (filters.role) params.role = filters.role;
      if (filters.status) params.status = filters.status;
      if (filters.search) params.search = filters.search;
      const data = await listTeamMembers(params);
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load team members'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // load() flips the loading flag synchronously so the spinner shows on every
  // filter/page change, not just the initial mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  const onSave = async (payload) => {
    if (modal.mode === 'edit') {
      await updateTeamMember(modal.member.id, payload);
    } else {
      await createTeamMember(payload);
    }
    setModal(null);
    await load(meta.page);
  };

  const toggleActive = async (member) => {
    setBusyId(member.id);
    try {
      if (member.status === 'active') await deactivateTeamMember(member.id);
      else await reactivateTeamMember(member.id);
      await load(meta.page);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update status'));
    } finally {
      setBusyId(null);
    }
  };

  if (!can('team:view')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Team & Roles.</div>;
  }

  return (
    <div>
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1>Team & Roles</h1>
          <p className="page-sub">Staff accounts, role permissions and workload.</p>
        </div>
        {canManage && (
          <button type="button" className="btn btn-primary" onClick={() => setModal({ mode: 'create', member: { ...EMPTY_FORM } })}>
            + New Team Member
          </button>
        )}
      </div>

      <div className="card filter-bar">
        <select value={filters.role} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))}>
          <option value="">All roles</option>
          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select>
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
        <input
          placeholder="Search name or email…"
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
        />
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Workload</th>
              <th>Rating</th>
              {canManage && <th />}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={7} className="empty-row">Loading…</td></tr>
            )}
            {!loading && items.length === 0 && (
              <tr><td colSpan={7} className="empty-row">No team members found.</td></tr>
            )}
            {!loading && items.map((m) => (
              <tr key={m.id}>
                <td>{m.name}</td>
                <td>{m.email}</td>
                <td>{ROLE_LABELS[m.role] || m.role}</td>
                <td><span className={`badge ${m.status === 'active' ? 'badge-green' : 'badge-red'}`}>{m.status}</span></td>
                <td>{m.workload ?? 0}</td>
                <td>{m.rating ?? '—'}</td>
                {canManage && (
                  <td className="row-actions">
                    <button type="button" className="btn btn-ghost" onClick={() => setModal({ mode: 'edit', member: { name: m.name, role: m.role, permissions: m.permissions || [], id: m.id } })}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={busyId === m.id}
                      onClick={() => toggleActive(m)}
                    >
                      {m.status === 'active' ? 'Deactivate' : 'Reactivate'}
                    </button>
                  </td>
                )}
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

      {modal && (
        <MemberForm
          initial={modal.member}
          isEdit={modal.mode === 'edit'}
          onCancel={() => setModal(null)}
          onSave={onSave}
        />
      )}
    </div>
  );
}
