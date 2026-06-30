import { Fragment, useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import { listActivityLogs } from '../api/audit.js';
import './AuditLog.css';

function formatTimestamp(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

export default function AuditLog() {
  const { can } = useAuth();

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ entityType: '', action: '', dateFrom: '', dateTo: '' });
  const [expanded, setExpanded] = useState(null);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page };
      if (filters.entityType) params.entityType = filters.entityType;
      if (filters.action) params.action = filters.action;
      if (filters.dateFrom) params.dateFrom = filters.dateFrom;
      if (filters.dateTo) params.dateTo = filters.dateTo;
      const data = await listActivityLogs(params);
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load the audit log'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // load() flips the loading flag synchronously so the spinner shows on every
  // filter/page change, not just the initial mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  if (!can('audit:view')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to the Audit Log.</div>;
  }

  return (
    <div>
      <div className="page-head">
        <h1>Audit Log</h1>
        <p className="page-sub">Every mutating action across the admin, with before/after snapshots.</p>
      </div>

      <div className="card filter-bar">
        <input
          placeholder="Entity type (e.g. Enquiry, TeamMember)…"
          value={filters.entityType}
          onChange={(e) => setFilters((f) => ({ ...f, entityType: e.target.value }))}
        />
        <input
          placeholder="Action (e.g. enquiry.convert)…"
          value={filters.action}
          onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value }))}
        />
        <input
          type="date"
          value={filters.dateFrom}
          onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
        />
        <input
          type="date"
          value={filters.dateTo}
          onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
        />
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Entity</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={5} className="empty-row">Loading…</td></tr>
            )}
            {!loading && items.length === 0 && (
              <tr><td colSpan={5} className="empty-row">No matching activity.</td></tr>
            )}
            {!loading && items.map((l) => (
              <Fragment key={l.id}>
                <tr>
                  <td>{formatTimestamp(l.timestamp)}</td>
                  <td>{l.actorName} <span className="field-hint">({l.actorRole})</span></td>
                  <td><code className="action-tag">{l.action}</code></td>
                  <td>{l.entityType} <span className="field-hint">{l.entityId}</span></td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setExpanded(expanded === l.id ? null : l.id)}
                    >
                      {expanded === l.id ? 'Hide' : 'Details'}
                    </button>
                  </td>
                </tr>
                {expanded === l.id && (
                  <tr>
                    <td colSpan={5}>
                      <div className="log-detail">
                        {l.remarks && <p>{l.remarks}</p>}
                        <div className="log-diff">
                          <div>
                            <strong>Before</strong>
                            <pre>{JSON.stringify(l.before ?? null, null, 2)}</pre>
                          </div>
                          <div>
                            <strong>After</strong>
                            <pre>{JSON.stringify(l.after ?? null, null, 2)}</pre>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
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
    </div>
  );
}
