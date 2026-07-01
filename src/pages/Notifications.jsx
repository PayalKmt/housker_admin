import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import { listNotifications, markNotificationRead, markAllRead, broadcastNotification } from '../api/notifications.js';
import './Notifications.css';

export default function Notifications() {
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [showBroadcast, setShowBroadcast] = useState(false);
  const [broadcastForm, setBroadcastForm] = useState({ title: '', body: '', userId: '' });
  const [busy, setBusy] = useState(false);
  const [bError, setBError] = useState('');

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page };
      if (unreadOnly) params.unread = 'true';
      const data = await listNotifications(params);
      setItems(data.items);
      setMeta(data.meta);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load notifications'));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(1); }, [load]);

  const markRead = async (id) => {
    try {
      await markNotificationRead(id);
      setItems((prev) => prev.map((n) => n.id === id ? { ...n, readAt: new Date().toISOString() } : n));
    } catch (err) { setError(apiErrorMessage(err)); }
  };

  const readAll = async () => {
    setBusy(true);
    try {
      await markAllRead();
      load();
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const submitBroadcast = async (e) => {
    e.preventDefault();
    setBError('');
    setBusy(true);
    try {
      const payload = { title: broadcastForm.title, body: broadcastForm.body };
      if (broadcastForm.userId) payload.userId = broadcastForm.userId;
      await broadcastNotification(payload);
      setShowBroadcast(false);
      setBroadcastForm({ title: '', body: '', userId: '' });
    } catch (err) { setBError(apiErrorMessage(err, 'Broadcast failed')); }
    finally { setBusy(false); }
  };

  if (!can('notification:view')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Notifications.</div>;
  }

  return (
    <div>
      <div className="page-head">
        <h1>Notifications</h1>
        <div className="action-row">
          <label className="perm-check">
            <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
            Unread only
          </label>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={readAll}>Mark all read</button>
          {can('notification:send') && (
            <button type="button" className="btn btn-primary" onClick={() => setShowBroadcast(true)}>Broadcast</button>
          )}
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card">
        {loading && <p className="empty-row">Loading…</p>}
        {!loading && items.length === 0 && <p className="empty-row">No notifications.</p>}
        {!loading && items.map((n) => (
          <div key={n.id} className={`notif-row${n.readAt ? '' : ' unread'}`}>
            <div className="notif-content">
              <strong>{n.title}</strong>
              {n.body && <p>{n.body}</p>}
              <span className="field-hint">{new Date(n.sentAt).toLocaleString()} · {n.type || 'info'}</span>
            </div>
            {!n.readAt && (
              <button type="button" className="btn btn-ghost" onClick={() => markRead(n.id)}>Mark read</button>
            )}
          </div>
        ))}
        {meta.totalPages > 1 && (
          <div className="pagination">
            <button type="button" className="btn btn-ghost" disabled={meta.page <= 1} onClick={() => load(meta.page - 1)}>Prev</button>
            <span>Page {meta.page} of {meta.totalPages}</span>
            <button type="button" className="btn btn-ghost" disabled={meta.page >= meta.totalPages} onClick={() => load(meta.page + 1)}>Next</button>
          </div>
        )}
      </div>

      {showBroadcast && (
        <div className="modal-overlay" onClick={() => setShowBroadcast(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Broadcast Notification</h2>
            {bError && <div className="alert-error">{bError}</div>}
            <p className="field-hint">Leave User ID blank to send to all active team members.</p>
            <form onSubmit={submitBroadcast}>
              <div className="field">
                <label>Title *</label>
                <input value={broadcastForm.title}
                  onChange={(e) => setBroadcastForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="field">
                <label>Body *</label>
                <textarea rows={3} value={broadcastForm.body}
                  onChange={(e) => setBroadcastForm((f) => ({ ...f, body: e.target.value }))} />
              </div>
              <div className="field">
                <label>User ID (optional — targets single user)</label>
                <input placeholder="User ObjectId…" value={broadcastForm.userId}
                  onChange={(e) => setBroadcastForm((f) => ({ ...f, userId: e.target.value }))} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowBroadcast(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"
                  disabled={busy || !broadcastForm.title || !broadcastForm.body}>Send</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
