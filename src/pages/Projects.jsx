import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import { listProjects, createProject, updateProject, toggleProjectActive, toggleProjectFeatured } from '../api/projects.js';
import './Projects.css';

const PROJECT_STATUSES = ['ongoing', 'upcoming', 'completed'];
const STATUS_BADGE = { ongoing: 'badge-green', upcoming: 'badge-blue', completed: 'badge-gray' };
const EMPTY_FORM = { name: '', type: '', status: 'upcoming', startingPrice: '', description: '', amenities: '' };

export default function Projects() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: '', featured: '' });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null); // null = create
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page, all: 'true' };
      if (filters.status) params.status = filters.status;
      if (filters.featured === 'true') params.featured = 'true';
      const data = await listProjects(params);
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load projects'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setFormError(''); setShowModal(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name, type: p.type || '', status: p.status,
      startingPrice: p.startingPrice || '', description: p.description || '',
      amenities: (p.amenities || []).join(', '),
    });
    setFormError('');
    setShowModal(true);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    setFormError('');
    setBusy(true);
    try {
      const payload = {
        ...form,
        amenities: form.amenities ? form.amenities.split(',').map((a) => a.trim()).filter(Boolean) : [],
      };
      if (editing) await updateProject(editing.id, payload);
      else await createProject(payload);
      setShowModal(false);
      load();
    } catch (err) { setFormError(apiErrorMessage(err, 'Could not save project')); }
    finally { setBusy(false); }
  };

  const toggleActive = async (p) => {
    setBusy(true);
    try { await toggleProjectActive(p.id); load(); }
    catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const toggleFeatured = async (p) => {
    setBusy(true);
    try { await toggleProjectFeatured(p.id); load(); }
    catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <div className="page-head">
        <h1>Projects</h1>
        {can('project:manage') && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>+ New Project</button>
        )}
      </div>

      <div className="card filter-bar">
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="perm-check">
          <input type="checkbox" checked={filters.featured === 'true'}
            onChange={(e) => setFilters((f) => ({ ...f, featured: e.target.checked ? 'true' : '' }))} />
          Featured only
        </label>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="project-grid">
        {loading && <p className="empty-row">Loading…</p>}
        {!loading && items.length === 0 && <p className="empty-row">No projects found.</p>}
        {!loading && items.map((p) => (
          <div key={p.id} className={`project-card card${p.featured ? ' featured' : ''}${!p.active ? ' inactive' : ''}`}>
            <div className="project-card-head">
              <h3>{p.name}</h3>
              <span className={`badge ${STATUS_BADGE[p.status]}`}>{p.status}</span>
            </div>
            <p className="field-hint">{p.type || '—'} · From {p.startingPrice || '—'}</p>
            {p.featured && <span className="badge badge-yellow">⭐ Featured</span>}
            {!p.active && <span className="badge badge-gray">Inactive</span>}
            {can('project:manage') && (
              <div className="project-actions">
                <button type="button" className="btn btn-ghost" onClick={() => openEdit(p)}>Edit</button>
                <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => toggleActive(p)}>
                  {p.active ? 'Deactivate' : 'Activate'}
                </button>
                <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => toggleFeatured(p)}>
                  {p.featured ? 'Unfeature' : 'Feature'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {meta.totalPages > 1 && (
        <div className="pagination card" style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-ghost" disabled={meta.page <= 1} onClick={() => load(meta.page - 1)}>Prev</button>
          <span>Page {meta.page} of {meta.totalPages}</span>
          <button type="button" className="btn btn-ghost" disabled={meta.page >= meta.totalPages} onClick={() => load(meta.page + 1)}>Next</button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <h2>{editing ? 'Edit Project' : 'New Project'}</h2>
            {formError && <div className="alert-error">{formError}</div>}
            <form onSubmit={submitForm}>
              <div className="field">
                <label>Name *</label>
                <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="field">
                <label>Type</label>
                <input placeholder="residential, plotted…" value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} />
              </div>
              <div className="field">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>
                  {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Starting Price</label>
                <input placeholder="e.g. 50L" value={form.startingPrice}
                  onChange={(e) => setForm((f) => ({ ...f, startingPrice: e.target.value }))} />
              </div>
              <div className="field">
                <label>Amenities (comma-separated)</label>
                <input value={form.amenities}
                  onChange={(e) => setForm((f) => ({ ...f, amenities: e.target.value }))} />
              </div>
              <div className="field">
                <label>Description</label>
                <textarea rows={3} value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={busy || !form.name}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
