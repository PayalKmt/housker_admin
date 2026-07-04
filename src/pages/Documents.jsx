import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage, API_ORIGIN } from '../api/client.js';
import { listDocuments, getDocumentUrl, uploadDocument, updateDocument, deleteDocument } from '../api/documents.js';
import './Documents.css';

const CATEGORIES = ['jamabandi', 'girdawari', 'fard', 'mutation', 'poa', 'sale_agreement', 'id_proof', 'site_plan', 'encumbrance_certificate', 'other'];
const STATUSES = ['pending_review', 'verified_clean', 'discrepancy_found', 'action_required', 'rejected', 're_upload_requested'];
const STATUS_BADGE = {
  pending_review: 'badge-yellow', verified_clean: 'badge-green', discrepancy_found: 'badge-red',
  action_required: 'badge-red', rejected: 'badge-red', re_upload_requested: 'badge-yellow',
};

export default function Documents() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ category: '', status: '' });
  const [showUpload, setShowUpload] = useState(false);
  const [file, setFile] = useState(null);
  const [uploadFields, setUploadFields] = useState({ category: 'other', caseId: '', remarks: '' });
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page };
      if (filters.category) params.category = filters.category;
      if (filters.status) params.status = filters.status;
      const data = await listDocuments(params);
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load documents'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  const openUrl = async (doc) => {
    try {
      const { url } = await getDocumentUrl(doc.id);
      // Cloudinary-hosted documents already come back as a full URL — open as-is.
      // Locally-stored documents come back as a relative signed `/api/files/...` path.
      const absoluteUrl = /^https?:\/\//i.test(url) ? url : `${API_ORIGIN}${url}`;
      window.open(absoluteUrl, '_blank');
    } catch (err) { setError(apiErrorMessage(err)); }
  };

  const changeStatus = async (doc, status) => {
    setBusy(true);
    try {
      await updateDocument(doc.id, { status });
      load();
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.originalName}"?`)) return;
    setBusy(true);
    try {
      await deleteDocument(doc.id);
      load();
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const submitUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('category', uploadFields.category);
      if (uploadFields.caseId) fd.append('caseId', uploadFields.caseId);
      await uploadDocument(fd);
      setShowUpload(false);
      setFile(null);
      setUploadFields({ category: 'other', caseId: '', remarks: '' });
      load();
    } catch (err) { setError(apiErrorMessage(err, 'Upload failed')); }
    finally { setBusy(false); }
  };

  if (!can('document:view')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Documents.</div>;
  }

  return (
    <div>
      <div className="page-head">
        <h1>Documents</h1>
        {can('document:upload') && (
          <button type="button" className="btn btn-primary" onClick={() => setShowUpload(true)}>Upload Document</button>
        )}
      </div>

      <div className="card filter-bar">
        <select value={filters.category} onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr><th>File</th><th>Category</th><th>Status</th><th>Size</th><th>Uploaded</th><th /></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="empty-row">Loading…</td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={6} className="empty-row">No documents found.</td></tr>}
            {!loading && items.map((d) => (
              <tr key={d.id} style={{ cursor: 'pointer' }} onClick={() => setSelected(d)}>
                <td>{d.originalName || '—'}</td>
                <td>{d.category}</td>
                <td>
                  {can('document:verify') ? (
                    <select value={d.status} disabled={busy}
                      onChange={(e) => changeStatus(d, e.target.value)}
                      className={`badge ${STATUS_BADGE[d.status] || 'badge-gray'}`}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                    </select>
                  ) : (
                    <span className={`badge ${STATUS_BADGE[d.status] || 'badge-gray'}`}>{d.status?.replace(/_/g, ' ')}</span>
                  )}
                </td>
                <td className="field-hint">{d.size ? `${(d.size / 1024).toFixed(1)} KB` : '—'}</td>
                <td className="field-hint">{new Date(d.createdAt).toLocaleDateString()}</td>
                <td className="row-actions">
                  <button type="button" className="btn btn-ghost" onClick={(e) => { e.stopPropagation(); openUrl(d); }}>Preview</button>
                  {can('record:delete') && (
                    <button type="button" className="btn btn-ghost" style={{ color: 'var(--red-600)' }} disabled={busy}
                      onClick={(e) => { e.stopPropagation(); handleDelete(d); }}>Delete</button>
                  )}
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

      {showUpload && (
        <div className="modal-overlay" onClick={() => setShowUpload(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Upload Document</h2>
            {error && <div className="alert-error">{error}</div>}
            <form onSubmit={submitUpload}>
              <div className="field">
                <label>File *</label>
                <input type="file" onChange={(e) => setFile(e.target.files[0])} />
              </div>
              <div className="field">
                <label>Category</label>
                <select value={uploadFields.category}
                  onChange={(e) => setUploadFields((f) => ({ ...f, category: e.target.value }))}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Case ID (optional)</label>
                <input placeholder="Case ObjectId…" value={uploadFields.caseId}
                  onChange={(e) => setUploadFields((f) => ({ ...f, caseId: e.target.value }))} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowUpload(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={busy || !file}>Upload</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selected && (
        <div className="modal-overlay drawer-overlay" onClick={() => setSelected(null)}>
          <div className="drawer card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="drawer-close" onClick={() => setSelected(null)}>×</button>
            <div className="drawer-head">
              <h2>{selected.originalName}</h2>
              <span className={`badge ${STATUS_BADGE[selected.status] || 'badge-gray'}`}>{selected.status?.replace(/_/g, ' ')}</span>
            </div>
            <p className="field-hint">{selected.category} · {selected.size ? `${(selected.size / 1024).toFixed(1)} KB` : '—'}</p>

            {selected.ownerUserId && (
              <div className="drawer-section">
                <strong>Customer</strong>
                {typeof selected.ownerUserId === 'object' ? (
                  <>
                    <p>{selected.ownerUserId.name || '—'}</p>
                    <p className="field-hint" style={{ margin: '2px 0 0' }}>
                      {selected.ownerUserId.phone || '—'} · {selected.ownerUserId.email || '—'}
                    </p>
                  </>
                ) : (
                  <p className="field-hint">ID: {selected.ownerUserId}</p>
                )}
              </div>
            )}

            <div className="drawer-section">
              <strong>Details</strong>
              <p className="field-hint" style={{ margin: 0 }}>Uploaded: {new Date(selected.createdAt).toLocaleString()}</p>
              {selected.remarks && <p className="field-hint" style={{ margin: '4px 0 0' }}>Remarks: {selected.remarks}</p>}
            </div>

            <div className="drawer-section">
              <button type="button" className="btn btn-primary" onClick={() => { setSelected(null); openUrl(selected); }}>Preview File</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
