import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { apiErrorMessage } from '../api/client.js';
import {
  getEnquiry, updateEnquiry, assignEnquiry, addEnquiryNote, convertEnquiry,
} from '../api/enquiries.js';
import { listTeamMembers } from '../api/team.js';
import {
  ENQUIRY_STATUS_LABELS, ENQUIRY_STATUS_BADGE, ENQUIRY_STATUS_TRANSITIONS,
  PRIORITY_BADGE, CONVERTIBLE_STATUSES,
} from '../constants/enquiry.js';
import './EnquiryDrawer.css';

export default function EnquiryDrawer({ enquiryId, onClose, onChanged }) {
  const { can } = useAuth();
  const [enquiry, setEnquiry] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [teamOptions, setTeamOptions] = useState([]);
  const [noteBody, setNoteBody] = useState('');
  const [noteImportant, setNoteImportant] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getEnquiry(enquiryId);
      setEnquiry(data);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load this enquiry'));
    } finally {
      setLoading(false);
    }
  }, [enquiryId]);

  // load() flips the loading flag synchronously so the spinner shows again
  // whenever a different enquiry is opened, not just on first mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!can('enquiry:assign')) return;
    listTeamMembers({ status: 'active', limit: 100 })
      .then((data) => setTeamOptions(data.items))
      .catch(() => setTeamOptions([]));
  }, [can]);

  const notify = () => { onChanged?.(); };

  const changeStatus = async (status) => {
    setBusy(true);
    setError('');
    try {
      await updateEnquiry(enquiryId, { status });
      await load();
      notify();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update status'));
    } finally {
      setBusy(false);
    }
  };

  const assignTo = async (memberId) => {
    setBusy(true);
    setError('');
    try {
      await assignEnquiry(enquiryId, memberId || null);
      await load();
      notify();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not assign enquiry'));
    } finally {
      setBusy(false);
    }
  };

  const convert = async () => {
    setBusy(true);
    setError('');
    try {
      await convertEnquiry(enquiryId, {});
      await load();
      notify();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not convert this enquiry'));
    } finally {
      setBusy(false);
    }
  };

  const submitNote = async (e) => {
    e.preventDefault();
    if (!noteBody.trim()) return;
    setBusy(true);
    setError('');
    try {
      await addEnquiryNote(enquiryId, { body: noteBody.trim(), important: noteImportant });
      setNoteBody('');
      setNoteImportant(false);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not add note'));
    } finally {
      setBusy(false);
    }
  };

  const nextStatuses = enquiry ? (ENQUIRY_STATUS_TRANSITIONS[enquiry.status] || []) : [];
  const canConvert = enquiry && can('enquiry:convert') && !enquiry.linkedCaseId
    && CONVERTIBLE_STATUSES.includes(enquiry.status);
  const assignedToId = enquiry?.assignedTo?._id || enquiry?.assignedTo || '';

  return (
    <div className="modal-overlay drawer-overlay" onClick={onClose}>
      <div className="drawer card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="drawer-close" onClick={onClose}>×</button>

        {loading && <p>Loading…</p>}
        {!loading && error && !enquiry && <div className="alert-error">{error}</div>}

        {!loading && enquiry && (
          <>
            <div className="drawer-head">
              <h2>{enquiry.enquiryId}</h2>
              <span className={`badge ${ENQUIRY_STATUS_BADGE[enquiry.status]}`}>{ENQUIRY_STATUS_LABELS[enquiry.status]}</span>
              <span className={`badge ${PRIORITY_BADGE[enquiry.priority]}`}>{enquiry.priority}</span>
            </div>

            {error && <div className="alert-error">{error}</div>}

            <div className="drawer-section">
              <strong>Contact</strong>
              <p>{enquiry.guestInfo?.name || enquiry.userId?.name || enquiry.submittedData?.name || '—'}</p>
              <p className="field-hint" style={{ margin: '2px 0 0' }}>
                {(enquiry.guestInfo?.phone || enquiry.userId?.phone || enquiry.submittedData?.phone) || '—'}
                {' · '}
                {(enquiry.guestInfo?.email || enquiry.userId?.email || enquiry.submittedData?.email) || '—'}
              </p>
            </div>

            <div className="drawer-section">
              <strong>Service</strong>
              <p>{enquiry.serviceName || '—'} <span className="field-hint">({enquiry.type} via {enquiry.source})</span></p>
            </div>

            {enquiry.linkedCaseId && (
              <div className="drawer-section">
                <strong>Converted</strong>
                <p>Case created: <code>{enquiry.linkedCaseId}</code></p>
              </div>
            )}

            {can('enquiry:update') && nextStatuses.length > 0 && (
              <div className="drawer-section">
                <strong>Move to</strong>
                <div className="action-row">
                  {nextStatuses.map((s) => (
                    <button key={s} type="button" className="btn btn-ghost" disabled={busy} onClick={() => changeStatus(s)}>
                      {ENQUIRY_STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {canConvert && (
              <div className="drawer-section">
                <button type="button" className="btn btn-primary" disabled={busy} onClick={convert}>
                  Convert to Case
                </button>
              </div>
            )}

            {can('enquiry:assign') && (
              <div className="drawer-section">
                <strong>Assigned to</strong>
                <select
                  value={assignedToId}
                  disabled={busy}
                  onChange={(e) => assignTo(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {teamOptions.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            )}

            <div className="drawer-section">
              <strong>Notes</strong>
              <div className="notes-thread">
                {(enquiry.notes || []).length === 0 && <p className="field-hint">No notes yet.</p>}
                {(enquiry.notes || []).map((n) => (
                  <div key={n._id} className={`note${n.important ? ' note-important' : ''}`}>
                    <div className="note-meta">
                      <span>{n.authorId?.name || 'Unknown'}</span>
                      <span>{new Date(n.createdAt).toLocaleString()}</span>
                    </div>
                    <p>{n.body}</p>
                  </div>
                ))}
              </div>
              {can('enquiry:update') && (
                <form onSubmit={submitNote} className="note-form">
                  <textarea
                    rows={2}
                    placeholder="Add a note…"
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                  />
                  <div className="action-row">
                    <label className="perm-check">
                      <input type="checkbox" checked={noteImportant} onChange={(e) => setNoteImportant(e.target.checked)} />
                      Important
                    </label>
                    <button type="submit" className="btn btn-primary" disabled={busy || !noteBody.trim()}>Add note</button>
                  </div>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
