import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import {
  listProjects, createProject, updateProject, toggleProjectActive, toggleProjectFeatured, uploadProjectImage,
} from '../api/projects.js';
import './Projects.css';

const PROJECT_STATUSES = ['ongoing', 'upcoming', 'completed'];
const STATUS_BADGE = { ongoing: 'badge-green', upcoming: 'badge-blue', completed: 'badge-gray' };

const PROPERTY_TYPE_OPTIONS = ['Residential Colony', 'Plotted Development', 'Apartments', 'Villas', 'Mixed-Use', 'Commercial'];
const PLOT_RANGE_OPTIONS = [
  '3 Marla - 5 Marla', '5 Marla - 7 Marla', '5 Marla - 10 Marla',
  '5 Marla - 1 Kanal', '7 Marla - 1 Kanal', '1 Kanal - 2 Kanal', '2 Kanal & Above',
];
const PLOT_UNIT_OPTIONS = ['3 Marla', '5 Marla', '7 Marla', '10 Marla', '1 Kanal', '2 Kanal', '3 Kanal', '5 Kanal', '1 Acre'];

const EMPTY_PROJECT = {
  name: '', type: '', status: 'upcoming', startingPrice: '',
  locality: '', district: '', plotDetails: '', possessionYear: '',
  description: '', heroImage: '',
  highlights: [], amenities: [], availableOptions: [], paymentPlan: [],
};

function toFormState(p) {
  return {
    name: p.name || '',
    type: p.type || '',
    status: p.status || 'upcoming',
    startingPrice: p.startingPrice || '',
    locality: p.location?.locality || '',
    district: p.location?.district || '',
    plotDetails: p.plotDetails || '',
    possessionYear: p.possessionYear || '',
    description: p.description || '',
    heroImage: p.heroImage || '',
    highlights: p.highlights?.length ? [...p.highlights] : [],
    amenities: p.amenities?.length ? [...p.amenities] : [],
    availableOptions: p.availableOptions?.length ? [...p.availableOptions] : [],
    paymentPlan: p.paymentPlan?.length ? p.paymentPlan.map((r) => ({ label: r.label || '', value: r.value || '' })) : [],
  };
}

function toPayload(form) {
  return {
    name: form.name.trim(),
    type: form.type.trim() || undefined,
    status: form.status,
    startingPrice: form.startingPrice.trim() || undefined,
    location: {
      locality: form.locality.trim() || undefined,
      district: form.district.trim() || undefined,
    },
    plotDetails: form.plotDetails.trim() || undefined,
    possessionYear: form.possessionYear.trim() || undefined,
    description: form.description.trim() || undefined,
    highlights: form.highlights.filter((h) => h.trim()).map((h) => h.trim()),
    amenities: form.amenities.filter((a) => a.trim()).map((a) => a.trim()),
    availableOptions: form.availableOptions.filter((o) => o.trim()).map((o) => o.trim()),
    paymentPlan: form.paymentPlan
      .filter((r) => r.label.trim())
      .map((r) => ({ label: r.label.trim(), value: r.value.trim() || undefined })),
  };
}

function updateAt(arr, index, value) {
  return arr.map((item, i) => (i === index ? value : item));
}
function moveAt(arr, index, dir) {
  const next = index + dir;
  if (next < 0 || next >= arr.length) return arr;
  const copy = [...arr];
  [copy[index], copy[next]] = [copy[next], copy[index]];
  return copy;
}
function removeAt(arr, index) {
  return arr.filter((_, i) => i !== index);
}

// A <select> of presets with a "custom" escape hatch — for fields where most
// values fall into a known set (property type, plot size) but admins occasionally
// need to type something outside the list, or the record already has a legacy value.
function SelectOrCustom({ value, options, placeholder, onChange }) {
  const [forceCustom, setForceCustom] = useState(() => value !== '' && !options.includes(value));
  const showCustom = forceCustom || (value !== '' && !options.includes(value));

  return (
    <>
      <select
        value={showCustom ? '__custom__' : value}
        onChange={(e) => {
          if (e.target.value === '__custom__') { setForceCustom(true); onChange(''); }
          else { setForceCustom(false); onChange(e.target.value); }
        }}
      >
        <option value="">Select…</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
        <option value="__custom__">Other (custom)…</option>
      </select>
      {showCustom && (
        <input
          className="stacked-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoFocus
        />
      )}
    </>
  );
}

// Reusable editor for the plain string lists used across the project detail
// screen: Highlights (About Project checklist), Amenities (grid), Available Options (pills).
// Pass `options` to back each row with a SelectOrCustom dropdown instead of a bare input.
function StringListEditor({ label, hint, placeholder, values, options, onChange }) {
  return (
    <div>
      <div className="section-head">
        <h3>{label}</h3>
        <button type="button" className="btn btn-ghost btn-xs" onClick={() => onChange([...values, ''])}>+ Add</button>
      </div>
      {hint && <p className="field-hint">{hint}</p>}
      {values.map((v, i) => (
        <div className="repeat-row repeat-row-1" key={i}>
          {options ? (
            <div className="field" style={{ marginBottom: 0 }}>
              <SelectOrCustom value={v} options={options} placeholder={placeholder} onChange={(val) => onChange(updateAt(values, i, val))} />
            </div>
          ) : (
            <input
              placeholder={placeholder}
              value={v}
              onChange={(e) => onChange(updateAt(values, i, e.target.value))}
            />
          )}
          <div className="row-btns">
            <button type="button" className="btn btn-ghost btn-xs" disabled={i === 0} onClick={() => onChange(moveAt(values, i, -1))} title="Move up">↑</button>
            <button type="button" className="btn btn-ghost btn-xs" disabled={i === values.length - 1} onClick={() => onChange(moveAt(values, i, 1))} title="Move down">↓</button>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => onChange(removeAt(values, i))}>Remove</button>
          </div>
        </div>
      ))}
      {values.length === 0 && <p className="empty-row">None added yet.</p>}
    </div>
  );
}

// Payment/installment plan editor: repeatable { label, value } rows, e.g.
// "Booking Amount" / "10%", rendered as a table on the project detail screen.
function PaymentPlanEditor({ values, onChange }) {
  return (
    <div>
      <div className="section-head">
        <h3>Payment Plan (Installments)</h3>
        <button type="button" className="btn btn-ghost btn-xs" onClick={() => onChange([...values, { label: '', value: '' }])}>+ Add</button>
      </div>
      <p className="field-hint">Shown as a payment/installment breakdown on the project detail screen.</p>
      {values.map((row, i) => (
        <div className="repeat-row" key={i}>
          <input
            placeholder="e.g. Booking Amount"
            value={row.label}
            onChange={(e) => onChange(updateAt(values, i, { ...row, label: e.target.value }))}
          />
          <input
            placeholder="e.g. 10% or ₹2,00,000"
            value={row.value}
            onChange={(e) => onChange(updateAt(values, i, { ...row, value: e.target.value }))}
          />
          <div className="row-btns">
            <button type="button" className="btn btn-ghost btn-xs" disabled={i === 0} onClick={() => onChange(moveAt(values, i, -1))} title="Move up">↑</button>
            <button type="button" className="btn btn-ghost btn-xs" disabled={i === values.length - 1} onClick={() => onChange(moveAt(values, i, 1))} title="Move down">↓</button>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => onChange(removeAt(values, i))}>Remove</button>
          </div>
        </div>
      ))}
      {values.length === 0 && <p className="empty-row">No payment plan rows yet.</p>}
    </div>
  );
}

// possessionYear is stored as a bare year string ("2024"); the calendar picker
// just gives admins a date-picker UX and we throw away everything but the year.
function yearToDateValue(year) {
  return /^\d{4}$/.test(year || '') ? `${year}-01-01` : '';
}

function ProjectForm({ initial, isEdit, onCancel, onSave }) {
  const [form, setForm] = useState(initial);
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(initial.heroImage || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const pickBanner = (file) => {
    if (!file) return;
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) { setError('Project name is required'); return; }
    setSaving(true);
    try {
      await onSave(toPayload(form), bannerFile);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save project'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <form className="modal-card card projects-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{isEdit ? 'Edit Project' : 'New Project'}</h2>
        {error && <div className="alert-error">{error}</div>}

        <section className="form-section">
          <h3>Basic Info</h3>
          <div className="field">
            <label htmlFor="proj-name">Name *</label>
            <input id="proj-name" value={form.name} onChange={(e) => set({ name: e.target.value })} required />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Property Type</label>
              <SelectOrCustom
                value={form.type}
                options={PROPERTY_TYPE_OPTIONS}
                placeholder="Custom property type"
                onChange={(v) => set({ type: v })}
              />
            </div>
            <div className="field">
              <label>Status</label>
              <select value={form.status} onChange={(e) => set({ status: e.target.value })}>
                {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label>Locality</label>
              <input placeholder="e.g. Bafaria Town" value={form.locality} onChange={(e) => set({ locality: e.target.value })} />
            </div>
            <div className="field">
              <label>District</label>
              <input placeholder="e.g. Kashmir" value={form.district} onChange={(e) => set({ district: e.target.value })} />
            </div>
          </div>
          <div className="field-row">
            <div className="field">
              <label>Starting Price</label>
              <input placeholder="e.g. 1.85 CR INR" value={form.startingPrice} onChange={(e) => set({ startingPrice: e.target.value })} />
            </div>
            <div className="field">
              <label>Plot Size</label>
              <SelectOrCustom
                value={form.plotDetails}
                options={PLOT_RANGE_OPTIONS}
                placeholder="Custom plot size"
                onChange={(v) => set({ plotDetails: v })}
              />
            </div>
            <div className="field">
              <label>Possession Year</label>
              <input
                type="date"
                value={yearToDateValue(form.possessionYear)}
                onChange={(e) => set({ possessionYear: e.target.value ? e.target.value.slice(0, 4) : '' })}
              />
            </div>
          </div>
          <div className="field">
            <label>Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} />
          </div>
        </section>

        <section className="form-section">
          <h3>Banner Image</h3>
          {bannerPreview && <img src={bannerPreview} alt="Banner preview" className="image-preview" />}
          <input type="file" accept="image/*" onChange={(e) => pickBanner(e.target.files[0])} />
          <p className="field-hint">{bannerFile ? 'New image selected — will upload when you save.' : 'Uploads when you save the project.'}</p>
        </section>

        <section className="form-section">
          <StringListEditor
            label="Highlights"
            hint='Checklist shown under "About Project" (e.g. Gated Community with 24/7 Security).'
            placeholder="e.g. Gated Community with 24/7 Security"
            values={form.highlights}
            onChange={(v) => set({ highlights: v })}
          />
        </section>

        <section className="form-section">
          <StringListEditor
            label="Project Amenities"
            hint="Shown as an icon grid on the project detail screen."
            placeholder="e.g. Fitness Center"
            values={form.amenities}
            onChange={(v) => set({ amenities: v })}
          />
        </section>

        <section className="form-section">
          <StringListEditor
            label="Available Options"
            hint="Plot size pills shown at the bottom of the project detail screen."
            placeholder="Plot size"
            options={PLOT_UNIT_OPTIONS}
            values={form.availableOptions}
            onChange={(v) => set({ availableOptions: v })}
          />
        </section>

        <section className="form-section">
          <PaymentPlanEditor
            values={form.paymentPlan}
            onChange={(v) => set({ paymentPlan: v })}
          />
        </section>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving || !form.name.trim()}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function Projects() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: '', featured: '' });
  const [modal, setModal] = useState(null); // { mode: 'create'|'edit', project, id? }
  const [busy, setBusy] = useState(false);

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

  const openCreate = () => setModal({ mode: 'create', project: EMPTY_PROJECT });
  const openEdit = (p) => setModal({ mode: 'edit', project: toFormState(p), id: p.id });

  const onSave = async (payload, bannerFile) => {
    let project;
    if (modal.mode === 'edit') project = await updateProject(modal.id, payload);
    else project = await createProject(payload);

    if (bannerFile) await uploadProjectImage(project.id, bannerFile);

    setModal(null);
    load(meta.page);
  };

  const toggleActive = async (p) => {
    setBusy(true);
    try { await toggleProjectActive(p.id); load(meta.page); }
    catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const toggleFeatured = async (p) => {
    setBusy(true);
    try { await toggleProjectFeatured(p.id); load(meta.page); }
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
            {p.heroImage && <img src={p.heroImage} alt={p.name} className="project-card-image" />}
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

      {modal && (
        <ProjectForm
          initial={modal.project}
          isEdit={modal.mode === 'edit'}
          onCancel={() => setModal(null)}
          onSave={onSave}
        />
      )}
    </div>
  );
}
