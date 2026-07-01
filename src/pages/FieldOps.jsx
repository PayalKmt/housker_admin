import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import {
  listFieldReports, getFieldReport, createFieldReport,
  submitReportForReview, approveFieldReport, rejectFieldReport, publishFieldReport,
} from '../api/fieldReports.js';
import './FieldOps.css';

const APPROVAL_STATUSES = ['draft', 'under_review', 'approved', 'rejected', 'published'];
const STATUS_BADGE = {
  draft: 'badge-gray', under_review: 'badge-yellow', approved: 'badge-green',
  rejected: 'badge-red', published: 'badge-blue',
};
const RISK_BADGE = { low: 'badge-green', medium: 'badge-yellow', high: 'badge-red' };

export default function FieldOps() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ approvalStatus: '', caseId: '' });
  const [selected, setSelected] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ caseId: '', purpose: '', summary: '', riskRating: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page };
      if (filters.approvalStatus) params.approvalStatus = filters.approvalStatus;
      if (filters.caseId) params.caseId = filters.caseId;
      const data = await listFieldReports(params);
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load reports'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  const openReport = async (id) => {
    try {
      const r = await getFieldReport(id);
      setSelected(r);
    } catch (err) { setError(apiErrorMessage(err)); }
  };

  const action = async (fn) => {
    setBusy(true);
    try {
      const r = await fn(selected.id);
      setSelected(r);
      load();
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const submitCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await createFieldReport(form);
      setShowCreate(false);
      setForm({ caseId: '', purpose: '', summary: '', riskRating: '' });
      load();
    } catch (err) { setError(apiErrorMessage(err, 'Could not create report')); }
    finally { setBusy(false); }
  };

  if (!can('field:view')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Field Operations.</div>;
  }

  return (
    <div>
      <div className="page-head">
        <h1>Field Operations</h1>
        {can('field:upload_report') && (
          <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Report</button>
        )}
      </div>

      <div className="card filter-bar">
        <input placeholder="Case ObjectId…" value={filters.caseId}
          onChange={(e) => setFilters((f) => ({ ...f, caseId: e.target.value }))} />
        <select value={filters.approvalStatus} onChange={(e) => setFilters((f) => ({ ...f, approvalStatus: e.target.value }))}>
          <option value="">All statuses</option>
          {APPROVAL_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr><th>Case</th><th>Agent</th><th>Visit Date</th><th>Risk</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="empty-row">Loading…</td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={6} className="empty-row">No reports found.</td></tr>}
            {!loading && items.map((r) => (
              <tr key={r.id}>
                <td className="field-hint">{String(r.caseId).slice(-6)}</td>
                <td>{r.agentId?.name || '—'}</td>
                <td>{r.visitDate ? new Date(r.visitDate).toLocaleDateString() : '—'}</td>
                <td>{r.riskRating ? <span className={`badge ${RISK_BADGE[r.riskRating]}`}>{r.riskRating}</span> : '—'}</td>
                <td><span className={`badge ${STATUS_BADGE[r.approvalStatus]}`}>{r.approvalStatus.replace(/_/g, ' ')}</span></td>
                <td><button type="button" className="btn btn-ghost" onClick={() => openReport(r.id)}>View</button></td>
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
              <h2>Field Report</h2>
              <span className={`badge ${STATUS_BADGE[selected.approvalStatus]}`}>{selected.approvalStatus.replace(/_/g, ' ')}</span>
              {selected.riskRating && <span className={`badge ${RISK_BADGE[selected.riskRating]}`}>{selected.riskRating} risk</span>}
            </div>
            <p><strong>Purpose:</strong> {selected.purpose || '—'}</p>
            <p><strong>Summary:</strong> {selected.summary || '—'}</p>
            <p><strong>Geotags:</strong> {(selected.geotags || []).length} point(s)</p>
            <p><strong>Photos:</strong> {(selected.photos || []).length} | <strong>Videos:</strong> {(selected.videos || []).length}</p>
            {selected.publishedAt && <p className="field-hint">Published: {new Date(selected.publishedAt).toLocaleString()}</p>}

            <div className="drawer-section action-row">
              {can('field:upload_report') && selected.approvalStatus === 'draft' && (
                <button type="button" className="btn btn-ghost" disabled={busy}
                  onClick={() => action(submitReportForReview)}>Submit for Review</button>
              )}
              {can('field:publish_report') && selected.approvalStatus === 'under_review' && (
                <>
                  <button type="button" className="btn btn-primary" disabled={busy}
                    onClick={() => action(approveFieldReport)}>Approve</button>
                  <button type="button" className="btn btn-ghost" disabled={busy}
                    onClick={() => action(rejectFieldReport)}>Reject</button>
                </>
              )}
              {can('field:publish_report') && selected.approvalStatus === 'approved' && (
                <button type="button" className="btn btn-primary" disabled={busy}
                  onClick={() => action(publishFieldReport)}>Publish</button>
              )}
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>New Field Report</h2>
            {error && <div className="alert-error">{error}</div>}
            <form onSubmit={submitCreate}>
              <div className="field">
                <label>Case ID *</label>
                <input placeholder="Case ObjectId…" value={form.caseId}
                  onChange={(e) => setForm((f) => ({ ...f, caseId: e.target.value }))} />
              </div>
              <div className="field">
                <label>Purpose</label>
                <input value={form.purpose} onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))} />
              </div>
              <div className="field">
                <label>Summary</label>
                <textarea rows={3} value={form.summary}
                  onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))} />
              </div>
              <div className="field">
                <label>Risk Rating</label>
                <select value={form.riskRating} onChange={(e) => setForm((f) => ({ ...f, riskRating: e.target.value }))}>
                  <option value="">Select…</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={busy || !form.caseId}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
