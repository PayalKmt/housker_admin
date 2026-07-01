import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import { listPayments, createPayment, updatePayment, getPaymentStats } from '../api/payments.js';
import './Payments.css';

const PAYMENT_STATUSES = ['unpaid', 'partially_paid', 'paid', 'failed', 'refunded'];
const STATUS_BADGE = {
  unpaid: 'badge-yellow', partially_paid: 'badge-yellow', paid: 'badge-green',
  failed: 'badge-red', refunded: 'badge-gray',
};

export default function Payments() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ status: '' });
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState({ userId: '', caseId: '', amount: '', currency: 'INR', purpose: '' });
  const [statusUpdate, setStatusUpdate] = useState({ status: '', remarks: '' });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page };
      if (filters.status) params.status = filters.status;
      const [data, s] = await Promise.all([
        listPayments(params),
        getPaymentStats(),
      ]);
      setItems(data.items);
      setMeta(data.meta);
      setStats(s);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load payments'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  const submitCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    setBusy(true);
    try {
      await createPayment({ ...form, amount: Number(form.amount) });
      setShowCreate(false);
      setForm({ userId: '', caseId: '', amount: '', currency: 'INR', purpose: '' });
      load();
    } catch (err) { setFormError(apiErrorMessage(err, 'Could not create payment')); }
    finally { setBusy(false); }
  };

  const submitStatusUpdate = async (e) => {
    e.preventDefault();
    setFormError('');
    setBusy(true);
    try {
      await updatePayment(editTarget.id, statusUpdate);
      setEditTarget(null);
      setStatusUpdate({ status: '', remarks: '' });
      load();
    } catch (err) { setFormError(apiErrorMessage(err, 'Could not update payment')); }
    finally { setBusy(false); }
  };

  if (!can('payment:view')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Payments.</div>;
  }

  return (
    <div>
      <div className="page-head">
        <h1>Payments</h1>
        {can('payment:change_status') && (
          <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Record</button>
        )}
      </div>

      {stats && (
        <div className="stats-row">
          <div className="stat-tile card">
            <span className="metric-label">Pending</span>
            <span className="metric-value">₹{stats.totalPending.toLocaleString()}</span>
          </div>
          <div className="stat-tile card">
            <span className="metric-label">Paid</span>
            <span className="metric-value">₹{stats.totalPaid.toLocaleString()}</span>
          </div>
          <div className="stat-tile card">
            <span className="metric-label">Total Recorded</span>
            <span className="metric-value">₹{stats.totalAmount.toLocaleString()}</span>
          </div>
        </div>
      )}

      <div className="card filter-bar">
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr><th>Case</th><th>Amount</th><th>Purpose</th><th>Status</th><th>Paid At</th><th /></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="empty-row">Loading…</td></tr>}
            {!loading && items.length === 0 && <tr><td colSpan={6} className="empty-row">No payments found.</td></tr>}
            {!loading && items.map((p) => (
              <tr key={p.id}>
                <td className="field-hint">{p.caseId ? String(p.caseId).slice(-6) : '—'}</td>
                <td><strong>{p.currency} {p.amount?.toLocaleString()}</strong></td>
                <td>{p.purpose || '—'}</td>
                <td><span className={`badge ${STATUS_BADGE[p.status]}`}>{p.status.replace(/_/g, ' ')}</span></td>
                <td className="field-hint">{p.paidAt ? new Date(p.paidAt).toLocaleDateString() : '—'}</td>
                <td>
                  {can('payment:change_status') && p.status !== 'paid' && (
                    <button type="button" className="btn btn-ghost"
                      onClick={() => { setEditTarget(p); setStatusUpdate({ status: '', remarks: '' }); }}>
                      Update
                    </button>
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

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>New Payment Record</h2>
            {formError && <div className="alert-error">{formError}</div>}
            <form onSubmit={submitCreate}>
              <div className="field">
                <label>Case ID</label>
                <input placeholder="Case ObjectId…" value={form.caseId}
                  onChange={(e) => setForm((f) => ({ ...f, caseId: e.target.value }))} />
              </div>
              <div className="field">
                <label>User ID</label>
                <input placeholder="User ObjectId…" value={form.userId}
                  onChange={(e) => setForm((f) => ({ ...f, userId: e.target.value }))} />
              </div>
              <div className="field">
                <label>Amount *</label>
                <input type="number" min="0" value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
              </div>
              <div className="field">
                <label>Purpose</label>
                <input value={form.purpose} onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"
                  disabled={busy || !form.amount || (!form.caseId && !form.userId)}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editTarget && (
        <div className="modal-overlay" onClick={() => setEditTarget(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Update Payment Status</h2>
            {formError && <div className="alert-error">{formError}</div>}
            <p className="field-hint">Current: <strong>{editTarget.status}</strong> — Remarks required on status change.</p>
            <form onSubmit={submitStatusUpdate}>
              <div className="field">
                <label>New Status *</label>
                <select value={statusUpdate.status}
                  onChange={(e) => setStatusUpdate((f) => ({ ...f, status: e.target.value }))}>
                  <option value="">Select…</option>
                  {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Remarks *</label>
                <textarea rows={2} value={statusUpdate.remarks}
                  onChange={(e) => setStatusUpdate((f) => ({ ...f, remarks: e.target.value }))} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setEditTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary"
                  disabled={busy || !statusUpdate.status || !statusUpdate.remarks.trim()}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
