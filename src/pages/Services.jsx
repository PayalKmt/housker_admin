import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import {
  listServices, createService, updateService, toggleService, uploadServiceImage,
} from '../api/services.js';
import {
  listCategories, createCategory, updateCategory, deleteCategory,
} from '../api/categories.js';
import './Services.css';

const FIELD_TYPES = [
  'text', 'long_text', 'number', 'date', 'dropdown', 'radio', 'multiselect',
  'file', 'image', 'video', 'checkbox', 'area_kanals', 'location',
];
const OPTION_TYPES = ['dropdown', 'radio', 'multiselect'];

const EMPTY_SERVICE = {
  name: '', category: '', userType: '', description: '', ctaLabel: 'Start Request', bgColor: '', slaDays: '', active: true,
  heroImage: '', icon: '',
  features: [], whatWeHelp: [], steps: [], faqs: [], milestoneTemplate: [],
  documentRequirements: '',
  formSchema: [],
};

function toFormState(s) {
  return {
    name: s.name || '',
    category: s.category || '',
    userType: s.userType || '',
    description: s.description || '',
    ctaLabel: s.ctaLabel || 'Start Request',
    bgColor: s.bgColor || '',
    slaDays: s.slaDays ?? '',
    active: s.active !== false,
    heroImage: s.heroImage || '',
    icon: s.icon || '',
    features: (s.features || []).map((f) => ({ label: f.label || '', icon: f.icon || '' })),
    whatWeHelp: (s.whatWeHelp || []).map((w) => ({ title: w.title || '', description: w.description || '', icon: w.icon || '' })),
    steps: (s.steps || []).map((st) => ({ title: st.title || '', description: st.description || '' })),
    faqs: (s.faqs || []).map((f) => ({ question: f.question || '', answer: f.answer || '' })),
    milestoneTemplate: (s.milestoneTemplate || []).map((m) => ({ label: m.label || '', expectedDays: m.expectedDays ?? '' })),
    documentRequirements: (s.documentRequirements || []).join('\n'),
    formSchema: (s.formSchema || []).map((f) => ({
      key: f.key || '',
      label: f.label || '',
      type: f.type || 'text',
      required: !!f.required,
      options: (f.options || []).join(', '),
      showWhenField: f.showWhen?.field || '',
      showWhenEquals: f.showWhen?.equals != null ? String(f.showWhen.equals) : '',
    })),
  };
}

function toPayload(form) {
  return {
    name: form.name.trim(),
    category: form.category.trim() || undefined,
    userType: form.userType.trim() || undefined,
    description: form.description.trim() || undefined,
    ctaLabel: form.ctaLabel.trim() || undefined,
    bgColor: form.bgColor.trim() || undefined,
    slaDays: form.slaDays !== '' ? Number(form.slaDays) : undefined,
    heroImage: form.heroImage || undefined,
    icon: form.icon || undefined,
    active: form.active,
    features: form.features
      .filter((f) => f.label.trim())
      .map((f) => ({ label: f.label.trim(), icon: f.icon.trim() || undefined })),
    whatWeHelp: form.whatWeHelp
      .filter((w) => w.title.trim())
      .map((w) => ({ title: w.title.trim(), description: w.description.trim() || undefined, icon: w.icon.trim() || undefined })),
    steps: form.steps
      .filter((s) => s.title.trim())
      .map((s) => ({ title: s.title.trim(), description: s.description.trim() || undefined })),
    faqs: form.faqs
      .filter((f) => f.question.trim())
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() || undefined })),
    milestoneTemplate: form.milestoneTemplate
      .filter((m) => m.label.trim())
      .map((m, i) => ({ label: m.label.trim(), order: i, expectedDays: m.expectedDays !== '' ? Number(m.expectedDays) : undefined })),
    documentRequirements: form.documentRequirements
      ? form.documentRequirements.split('\n').map((s) => s.trim()).filter(Boolean)
      : [],
    formSchema: form.formSchema
      .filter((f) => f.key.trim() && f.label.trim())
      .map((f) => ({
        key: f.key.trim(),
        label: f.label.trim(),
        type: f.type,
        required: !!f.required,
        options: OPTION_TYPES.includes(f.type)
          ? f.options.split(',').map((o) => o.trim()).filter(Boolean)
          : undefined,
        showWhen: f.showWhenField.trim() ? { field: f.showWhenField.trim(), equals: f.showWhenEquals } : undefined,
      })),
  };
}

// Auto-fills a field's key from its label the first time a label is typed,
// so admins rarely need to hand-write the key used in submittedData.
function slugifyKey(label) {
  const words = label.trim().split(/[^a-zA-Z0-9]+/).filter(Boolean);
  if (!words.length) return '';
  return words.map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join('');
}

function updateAt(arr, index, patch) {
  return arr.map((item, i) => (i === index ? { ...item, ...patch } : item));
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

function RowActions({ index, length, onMoveUp, onMoveDown, onRemove }) {
  return (
    <div className="row-btns">
      <button type="button" className="btn btn-ghost btn-xs" disabled={index === 0} onClick={onMoveUp} title="Move up">↑</button>
      <button type="button" className="btn btn-ghost btn-xs" disabled={index === length - 1} onClick={onMoveDown} title="Move down">↓</button>
      <button type="button" className="btn btn-ghost btn-xs" onClick={onRemove}>Remove</button>
    </div>
  );
}

function ServiceForm({ initial, isEdit, serviceId, categories, onCancel, onSave }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(null); // 'hero' | 'icon' | null

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) { setError('Service name is required'); return; }
    setSaving(true);
    try {
      await onSave(toPayload(form));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save service'));
    } finally {
      setSaving(false);
    }
  };

  const uploadImage = async (target, file) => {
    if (!file || !serviceId) return;
    setUploading(target);
    setError('');
    try {
      const updated = await uploadServiceImage(serviceId, target, file);
      set(target === 'icon' ? { icon: updated.icon } : { heroImage: updated.heroImage });
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not upload image'));
    } finally {
      setUploading(null);
    }
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <form className="modal-card card services-modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{isEdit ? 'Edit Service' : 'New Service'}</h2>
        {error && <div className="alert-error">{error}</div>}

        <section className="form-section">
          <h3>Basic Info</h3>
          <div className="field">
            <label htmlFor="svc-name">Name *</label>
            <input id="svc-name" value={form.name} onChange={(e) => set({ name: e.target.value })} required />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Category</label>
              <select value={form.category} onChange={(e) => set({ category: e.target.value })}>
                <option value="">Select category…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}{c.active ? '' : ' (inactive)'}</option>
                ))}
                {form.category && !categories.some((c) => c.name === form.category) && (
                  <option value={form.category}>{form.category} (removed)</option>
                )}
              </select>
            </div>
            <div className="field">
              <label>User Type</label>
              <input value={form.userType} onChange={(e) => set({ userType: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} />
          </div>
          <div className="field-row">
            <div className="field">
              <label>CTA Button Label</label>
              <input value={form.ctaLabel} onChange={(e) => set({ ctaLabel: e.target.value })} />
            </div>
            <div className="field">
              <label>Icon Background Color</label>
              <input type="color" value={form.bgColor || '#0d6e6e'} onChange={(e) => set({ bgColor: e.target.value })} />
            </div>
            <div className="field">
              <label>SLA Days</label>
              <input type="number" min="0" value={form.slaDays} onChange={(e) => set({ slaDays: e.target.value })} />
            </div>
          </div>
          <label className="checkbox-field">
            <input type="checkbox" checked={form.active} onChange={(e) => set({ active: e.target.checked })} />
            Active (visible to app users)
          </label>
        </section>

        <section className="form-section">
          <h3>Banner &amp; Icon</h3>
          {!serviceId && <p className="field-hint">Save the service first, then edit it again to upload a banner and icon.</p>}
          {serviceId && (
            <div className="field-row">
              <div className="field">
                <label>Banner Image</label>
                {form.heroImage && <img src={form.heroImage} alt="Banner preview" className="image-preview" />}
                <input type="file" accept="image/*" disabled={uploading === 'hero'}
                  onChange={(e) => uploadImage('hero', e.target.files[0])} />
                {uploading === 'hero' && <span className="field-hint">Uploading…</span>}
              </div>
              <div className="field">
                <label>Icon</label>
                {form.icon && <img src={form.icon} alt="Icon preview" className="image-preview image-preview-sm" />}
                <input type="file" accept="image/*" disabled={uploading === 'icon'}
                  onChange={(e) => uploadImage('icon', e.target.files[0])} />
                {uploading === 'icon' && <span className="field-hint">Uploading…</span>}
              </div>
            </div>
          )}
        </section>

        <section className="form-section">
          <div className="section-head">
            <h3>Features</h3>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => set({ features: [...form.features, { label: '', icon: '' }] })}>+ Add</button>
          </div>
          {form.features.map((f, i) => (
            <div className="repeat-row" key={i}>
              <input placeholder="Label" value={f.label} onChange={(e) => set({ features: updateAt(form.features, i, { label: e.target.value }) })} />
              <input placeholder="Icon (optional)" value={f.icon} onChange={(e) => set({ features: updateAt(form.features, i, { icon: e.target.value }) })} />
              <RowActions
                index={i}
                length={form.features.length}
                onMoveUp={() => set({ features: moveAt(form.features, i, -1) })}
                onMoveDown={() => set({ features: moveAt(form.features, i, 1) })}
                onRemove={() => set({ features: removeAt(form.features, i) })}
              />
            </div>
          ))}
        </section>

        <section className="form-section">
          <div className="section-head">
            <h3>What We Help With</h3>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => set({ whatWeHelp: [...form.whatWeHelp, { title: '', description: '', icon: '' }] })}>+ Add</button>
          </div>
          {form.whatWeHelp.map((w, i) => (
            <div className="repeat-row repeat-row-3" key={i}>
              <input placeholder="Title" value={w.title} onChange={(e) => set({ whatWeHelp: updateAt(form.whatWeHelp, i, { title: e.target.value }) })} />
              <input placeholder="Description" value={w.description} onChange={(e) => set({ whatWeHelp: updateAt(form.whatWeHelp, i, { description: e.target.value }) })} />
              <input placeholder="Icon (optional)" value={w.icon} onChange={(e) => set({ whatWeHelp: updateAt(form.whatWeHelp, i, { icon: e.target.value }) })} />
              <RowActions
                index={i}
                length={form.whatWeHelp.length}
                onMoveUp={() => set({ whatWeHelp: moveAt(form.whatWeHelp, i, -1) })}
                onMoveDown={() => set({ whatWeHelp: moveAt(form.whatWeHelp, i, 1) })}
                onRemove={() => set({ whatWeHelp: removeAt(form.whatWeHelp, i) })}
              />
            </div>
          ))}
        </section>

        <section className="form-section">
          <div className="section-head">
            <h3>Process Steps</h3>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => set({ steps: [...form.steps, { title: '', description: '' }] })}>+ Add</button>
          </div>
          {form.steps.map((s, i) => (
            <div className="repeat-row" key={i}>
              <input placeholder="Title" value={s.title} onChange={(e) => set({ steps: updateAt(form.steps, i, { title: e.target.value }) })} />
              <input placeholder="Description" value={s.description} onChange={(e) => set({ steps: updateAt(form.steps, i, { description: e.target.value }) })} />
              <RowActions
                index={i}
                length={form.steps.length}
                onMoveUp={() => set({ steps: moveAt(form.steps, i, -1) })}
                onMoveDown={() => set({ steps: moveAt(form.steps, i, 1) })}
                onRemove={() => set({ steps: removeAt(form.steps, i) })}
              />
            </div>
          ))}
        </section>

        <section className="form-section">
          <div className="section-head">
            <h3>FAQs (Additional Details)</h3>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => set({ faqs: [...form.faqs, { question: '', answer: '' }] })}>+ Add</button>
          </div>
          {form.faqs.map((f, i) => (
            <div className="repeat-row" key={i}>
              <input placeholder="Question" value={f.question} onChange={(e) => set({ faqs: updateAt(form.faqs, i, { question: e.target.value }) })} />
              <input placeholder="Answer" value={f.answer} onChange={(e) => set({ faqs: updateAt(form.faqs, i, { answer: e.target.value }) })} />
              <RowActions
                index={i}
                length={form.faqs.length}
                onMoveUp={() => set({ faqs: moveAt(form.faqs, i, -1) })}
                onMoveDown={() => set({ faqs: moveAt(form.faqs, i, 1) })}
                onRemove={() => set({ faqs: removeAt(form.faqs, i) })}
              />
            </div>
          ))}
        </section>

        <section className="form-section">
          <div className="section-head">
            <h3>Milestone Template</h3>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => set({ milestoneTemplate: [...form.milestoneTemplate, { label: '', expectedDays: '' }] })}>+ Add</button>
          </div>
          <p className="field-hint">Seeds the per-case progress tracker shown to admin and the app user when someone submits this service.</p>
          {form.milestoneTemplate.map((m, i) => (
            <div className="repeat-row" key={i}>
              <input placeholder="Milestone label" value={m.label} onChange={(e) => set({ milestoneTemplate: updateAt(form.milestoneTemplate, i, { label: e.target.value }) })} />
              <input placeholder="Expected days" type="number" min="0" value={m.expectedDays} onChange={(e) => set({ milestoneTemplate: updateAt(form.milestoneTemplate, i, { expectedDays: e.target.value }) })} />
              <RowActions
                index={i}
                length={form.milestoneTemplate.length}
                onMoveUp={() => set({ milestoneTemplate: moveAt(form.milestoneTemplate, i, -1) })}
                onMoveDown={() => set({ milestoneTemplate: moveAt(form.milestoneTemplate, i, 1) })}
                onRemove={() => set({ milestoneTemplate: removeAt(form.milestoneTemplate, i) })}
              />
            </div>
          ))}
        </section>

        <section className="form-section">
          <div className="field">
            <label>Document Requirements (one per line)</label>
            <textarea rows={3} value={form.documentRequirements} onChange={(e) => set({ documentRequirements: e.target.value })} />
          </div>
        </section>

        <section className="form-section">
          <div className="section-head">
            <h3>Request Form Fields</h3>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => set({
                formSchema: [...form.formSchema, {
                  key: '', label: '', type: 'text', required: false, options: '', showWhenField: '', showWhenEquals: '',
                }],
              })}
            >
              + Add Field
            </button>
          </div>
          {form.formSchema.map((f, i) => (
            <div className="form-field-row" key={i}>
              <div className="field-row">
                <input
                  placeholder="Label"
                  value={f.label}
                  onChange={(e) => {
                    const label = e.target.value;
                    const patch = { label };
                    if (!f.key) patch.key = slugifyKey(label);
                    set({ formSchema: updateAt(form.formSchema, i, patch) });
                  }}
                />
                <input placeholder="key" value={f.key} onChange={(e) => set({ formSchema: updateAt(form.formSchema, i, { key: e.target.value }) })} />
                <select value={f.type} onChange={(e) => set({ formSchema: updateAt(form.formSchema, i, { type: e.target.value }) })}>
                  {FIELD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <label className="checkbox-field checkbox-field-inline">
                  <input type="checkbox" checked={f.required} onChange={(e) => set({ formSchema: updateAt(form.formSchema, i, { required: e.target.checked }) })} />
                  Required
                </label>
                <RowActions
                  index={i}
                  length={form.formSchema.length}
                  onMoveUp={() => set({ formSchema: moveAt(form.formSchema, i, -1) })}
                  onMoveDown={() => set({ formSchema: moveAt(form.formSchema, i, 1) })}
                  onRemove={() => set({ formSchema: removeAt(form.formSchema, i) })}
                />
              </div>
              {OPTION_TYPES.includes(f.type) && (
                <div className="field">
                  <input
                    placeholder="Options (comma-separated)"
                    value={f.options}
                    onChange={(e) => set({ formSchema: updateAt(form.formSchema, i, { options: e.target.value }) })}
                  />
                </div>
              )}
              <div className="field-row show-when-row">
                <input placeholder="Show only when field key…" value={f.showWhenField} onChange={(e) => set({ formSchema: updateAt(form.formSchema, i, { showWhenField: e.target.value }) })} />
                <input
                  placeholder="…equals this value"
                  value={f.showWhenEquals}
                  disabled={!f.showWhenField}
                  onChange={(e) => set({ formSchema: updateAt(form.formSchema, i, { showWhenEquals: e.target.value }) })}
                />
              </div>
            </div>
          ))}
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

function CategoriesModal({ categories, onClose, onChanged }) {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const add = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setError('');
    setBusyId('new');
    try {
      await createCategory({ name: newName.trim() });
      setNewName('');
      await onChanged();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not create category'));
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (c) => {
    setEditingId(c.id);
    setEditName(c.name);
    setError('');
  };

  const saveEdit = async (id) => {
    if (!editName.trim()) return;
    setError('');
    setBusyId(id);
    try {
      await updateCategory(id, { name: editName.trim() });
      setEditingId(null);
      await onChanged();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not rename category'));
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (c) => {
    setError('');
    setBusyId(c.id);
    try {
      await updateCategory(c.id, { active: !c.active });
      await onChanged();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (c) => {
    setError('');
    setBusyId(c.id);
    try {
      await deleteCategory(c.id);
      await onChanged();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete category'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card card" onClick={(e) => e.stopPropagation()}>
        <h2>Service Categories</h2>
        <p className="field-hint">
          Renaming a category updates every service tagged with it, and the filter shown in the app.
        </p>
        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={add} className="field-row" style={{ marginTop: 8 }}>
          <input
            placeholder="New category name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={busyId === 'new' || !newName.trim()}>
            + Add
          </button>
        </form>

        <div className="category-list">
          {categories.length === 0 && <p className="field-hint">No categories yet.</p>}
          {categories.map((c) => (
            <div className="category-row" key={c.id}>
              {editingId === c.id ? (
                <input value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus />
              ) : (
                <span className="category-name">{c.name}</span>
              )}
              <span className={`badge ${c.active ? 'badge-green' : 'badge-grey'}`}>
                {c.active ? 'Active' : 'Inactive'}
              </span>
              <div className="row-btns">
                {editingId === c.id ? (
                  <>
                    <button type="button" className="btn btn-ghost btn-xs" disabled={busyId === c.id} onClick={() => saveEdit(c.id)}>Save</button>
                    <button type="button" className="btn btn-ghost btn-xs" onClick={() => setEditingId(null)}>Cancel</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-ghost btn-xs" onClick={() => startEdit(c)}>Rename</button>
                    <button type="button" className="btn btn-ghost btn-xs" disabled={busyId === c.id} onClick={() => toggleActive(c)}>
                      {c.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button type="button" className="btn btn-ghost btn-xs" disabled={busyId === c.id} onClick={() => remove(c)}>Delete</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}

export default function Services() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // { mode: 'create'|'edit', service, id? }
  const [busyId, setBusyId] = useState(null);
  const [categories, setCategories] = useState([]);
  const [showCategories, setShowCategories] = useState(false);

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

  const loadCategories = useCallback(async () => {
    try {
      const data = await listCategories({ all: 'true' });
      setCategories(data.items);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load categories'));
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); loadCategories(); }, [load, loadCategories]);

  const openCreate = () => setModal({ mode: 'create', service: EMPTY_SERVICE });
  const openEdit = (s) => setModal({ mode: 'edit', service: toFormState(s), id: s.id });

  const onSave = async (payload) => {
    if (modal.mode === 'edit') await updateService(modal.id, payload);
    else await createService(payload);
    setModal(null);
    await load(meta.page);
  };

  const onCategoriesChanged = async () => {
    await loadCategories();
    await load(meta.page);
  };

  const toggle = async (s) => {
    setBusyId(s.id);
    try {
      await toggleService(s.id);
      await load(meta.page);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  if (!can('settings:manage')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Services.</div>;
  }

  return (
    <div>
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1>Services</h1>
          <p className="page-sub">Manage every service&apos;s content, banner, icon, and request-form fields shown in the app.</p>
        </div>
        <div className="row-btns">
          <button type="button" className="btn btn-ghost" onClick={() => setShowCategories(true)}>Manage Categories</button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>+ New Service</button>
        </div>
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
                  <span className={`badge ${s.active ? 'badge-green' : 'badge-grey'}`}>
                    {s.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="row-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => openEdit(s)}>Edit</button>
                  <button type="button" className="btn btn-ghost" disabled={busyId === s.id} onClick={() => toggle(s)}>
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

      {showCategories && (
        <CategoriesModal
          categories={categories}
          onClose={() => setShowCategories(false)}
          onChanged={onCategoriesChanged}
        />
      )}

      {modal && (
        <ServiceForm
          initial={modal.service}
          isEdit={modal.mode === 'edit'}
          serviceId={modal.id}
          categories={categories}
          onCancel={() => setModal(null)}
          onSave={onSave}
        />
      )}
    </div>
  );
}
