'use client';

import { io, type Socket } from 'socket.io-client';

let socket: Socket | null = null;

/**
 * Lazily create a singleton Socket.IO connection to the party namespace.
 * Auth token is sent in the handshake; cookies are also forwarded.
 */
export function getPartySocket(token?: string): Socket {
  if (socket) return socket;
  const url = process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:4000';
  socket = io(`${url}/party`, {
    withCredentials: true,
    autoConnect: true,
    transports: ['websocket'],
    auth: token ? { token } : undefined,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 800,
    reconnectionDelayMax: 5000,
  });
  return socket;
}

export function disconnectPartySocket() {
  socket?.disconnect();
  socket = null;
}
