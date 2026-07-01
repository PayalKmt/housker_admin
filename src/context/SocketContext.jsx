import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { SocketContext } from './socketContext.js';
import { tokenStore } from '../api/client.js';

const BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:5000';

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const tokens = tokenStore.get();
    if (!tokens?.accessToken) return;

    const s = io(BASE_URL, {
      auth: { token: tokens.accessToken },
      transports: ['websocket'],
      autoConnect: true,
    });

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('connect_error', () => setConnected(false));

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSocket(s);

    return () => {
      s.disconnect();
      setSocket(null);
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
}
