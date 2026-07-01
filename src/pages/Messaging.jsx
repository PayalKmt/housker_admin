import { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from '../context/authContext.js';
import { useSocket } from '../context/socketContext.js';
import { apiErrorMessage } from '../api/client.js';
import { listCases } from '../api/cases.js';
import { listMessages, sendMessage } from '../api/messages.js';
import './Messaging.css';

export default function Messaging() {
  const { can } = useAuth();
  const { socket } = useSocket();

  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null); // { type: 'case'|'enquiry', id, label }
  const [messages, setMessages] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  // Load recent cases as room list
  useEffect(() => {
    if (!can('message:view')) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingRooms(true);
    listCases({ limit: 50 })
      .then((d) => setRooms(d.items.map((c) => ({ type: 'case', id: c.id, label: c.caseId, status: c.status }))))
      .catch(() => {})
      .finally(() => setLoadingRooms(false));
  }, [can]);

  const loadMessages = useCallback(async (room) => {
    setLoadingMsgs(true);
    setError('');
    try {
      const data = await listMessages({ [room.type === 'case' ? 'caseId' : 'enquiryId']: room.id, limit: 50 });
      setMessages(data.items);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoadingMsgs(false);
    }
  }, []);

  const selectRoom = useCallback((room) => {
    // Leave previous room
    if (activeRoom && socket) {
      socket.emit('leave', `${activeRoom.type}:${activeRoom.id}`);
    }
    setActiveRoom(room);
    setMessages([]);
    if (socket) {
      socket.emit('join', `${room.type}:${room.id}`);
    }
    loadMessages(room);
  }, [activeRoom, socket, loadMessages]);

  // Listen for live messages
  useEffect(() => {
    if (!socket) return;
    const handler = (msg) => {
      if (!activeRoom) return;
      const roomId = activeRoom.type === 'case' ? msg.caseId : msg.enquiryId;
      if (String(roomId) === String(activeRoom.id)) {
        setMessages((prev) => [...prev, msg]);
      }
    };
    socket.on('message:new', handler);
    return () => socket.off('message:new', handler);
  }, [socket, activeRoom]);

  // Scroll to bottom on new message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const submit = async (e) => {
    e.preventDefault();
    if (!body.trim() || !activeRoom) return;
    setBusy(true);
    try {
      const payload = { body: body.trim() };
      if (activeRoom.type === 'case') payload.caseId = activeRoom.id;
      else payload.enquiryId = activeRoom.id;
      const msg = await sendMessage(payload);
      setMessages((prev) => [...prev, msg]);
      setBody('');
    } catch (err) { setError(apiErrorMessage(err)); }
    finally { setBusy(false); }
  };

  if (!can('message:view')) {
    return <div className="card" style={{ padding: 24 }}>You do not have access to Messaging.</div>;
  }

  return (
    <div className="messaging-layout">
      <div className="room-list card">
        <div className="room-list-head"><h2>Cases</h2></div>
        {loadingRooms && <p className="field-hint" style={{ padding: 12 }}>Loading…</p>}
        {rooms.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`room-item${activeRoom?.id === r.id ? ' active' : ''}`}
            onClick={() => selectRoom(r)}
          >
            <span className="room-label"><code>{r.label}</code></span>
            <span className="field-hint">{r.status}</span>
          </button>
        ))}
        {!loadingRooms && rooms.length === 0 && <p className="field-hint" style={{ padding: 12 }}>No cases yet.</p>}
      </div>

      <div className="message-pane card">
        {!activeRoom && (
          <div className="message-empty">Select a case to open the message thread.</div>
        )}

        {activeRoom && (
          <>
            <div className="message-thread-head">
              <strong><code>{activeRoom.label}</code></strong>
            </div>

            {error && <div className="alert-error">{error}</div>}

            <div className="message-thread">
              {loadingMsgs && <p className="field-hint">Loading messages…</p>}
              {!loadingMsgs && messages.length === 0 && <p className="field-hint">No messages yet.</p>}
              {messages.map((m) => (
                <div key={m.id || m._id} className={`message-bubble ${m.senderRole === 'team' ? 'outgoing' : 'incoming'}`}>
                  <p>{m.body}</p>
                  <span className="msg-time">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            {can('message:send') && (
              <form className="message-input" onSubmit={submit}>
                <input
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Type a message…"
                  disabled={busy}
                />
                <button type="submit" className="btn btn-primary" disabled={busy || !body.trim()}>Send</button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
