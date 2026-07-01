import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import { listServices, createService, updateService, toggleService } from '../api/services.js';
import './Settings.css';

const EMPTY_FORM = {
  name: '', category: '', userType: '', description: '', slaDays: '', documentRequirements: '',
};

export default function Settings() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formSchema, setFormSchema] = useState('[]');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const data = await listServices({ page, all: 'true' });
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load services'));
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormSchema('[]');
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      name: s.name, category: s.category || '', userType: s.userType || '',
      description: s.description || '', slaDays: s.slaDays ?? '',
      documentRequirements: (s.documentRequirements || []).join('\n'),
    });
    setFormSchema(JSON.stringify(s.formSchema || [], null, 2));
    setFormError('');
    setShowModal(true);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    setFormError('');

    let parsedSchema;
    try { parsedSchema = JSON.parse(formSchema); } catch {
      setFormError('Form Schema must be valid JSON array');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        ...form,
        slaDays: form.slaDays !== '' ? Number(form.slaDays) : undefined,
        documentRequirements: form.documentRequirements
          ? form.documentRequirements.split('\n').map((s) => s.trim()).filter(Boolean)
          : [],
        formSchema: parsedSchema,
      };
      if (editing) await updateService(editing.id, payload);
      else await createService(payload);
      setShowModal(false);
      load();
    } catch (err) { setFormError(apiErrorMessage(err, 'Could not save service')); }
    finally { setBusy(false); }
  };

  const toggle = async (s) => {
    setBusy(true);
    try { await toggleService(s.id); load(); }
    catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  if (!can('settings:manage')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Settings.</div>;
  }

  return (
    <div>
      <div className="page-head">
        <h1>Settings — Service Catalogue</h1>
        <button type="button" className="btn btn-primary" onClick={openCreate}>+ New Service</button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr><th>Name</th><th>Category</th><th>User Type</th><th>SLA Days</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="empty-row">Loading…</td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={6} className="empty-row">No services yet.</td></tr>}
            {!loading && items.map((s) => (
              <tr key={s.id}>
                <td><strong>{s.name}</strong></td>
                <td>{s.category || '—'}</td>
                <td>{s.userType || '—'}</td>
                <td>{s.slaDays ?? '—'}</td>
                <td>
                  <span className={`badge ${s.active ? 'badge-green' : 'badge-gray'}`}>
                    {s.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="row-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => openEdit(s)}>Edit</button>
                  <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => toggle(s)}>
                    {s.active ? 'Deactivate' : 'Activate'}
                  </button>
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

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-card settings-modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editing ? 'Edit Service' : 'New Service'}</h2>
            {formError && <div className="alert-error">{formError}</div>}
            <form onSubmit={submitForm}>
              <div className="field">
                <label>Name *</label>
                <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="field">
                <label>Category</label>
                <input placeholder="NRK / KP / Other" value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} />
              </div>
              <div className="field">
                <label>User Type (target audience)</label>
                <input value={form.userType} onChange={(e) => setForm((f) => ({ ...f, userType: e.target.value }))} />
              </div>
              <div className="field">
                <label>Description</label>
                <textarea rows={2} value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="field">
                <label>SLA Days</label>
                <input type="number" min="0" value={form.slaDays}
                  onChange={(e) => setForm((f) => ({ ...f, slaDays: e.target.value }))} />
              </div>
              <div className="field">
                <label>Document Requirements (one per line)</label>
                <textarea rows={3} value={form.documentRequirements}
                  onChange={(e) => setForm((f) => ({ ...f, documentRequirements: e.target.value }))} />
              </div>
              <div className="field">
                <label>Form Schema (JSON array)</label>
                <textarea rows={6} value={formSchema} className="code-area"
                  onChange={(e) => setFormSchema(e.target.value)} />
                <span className="field-hint">Each item: {`{ key, label, type, required }`}</span>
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
