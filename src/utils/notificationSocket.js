// Live unread-notification count over socket.io (2026-12-02), in place of
// asking /notification/unread-count every few seconds. One socket per
// signed-in reader, shared by every bell / list on the page: it sends the
// sign-in token and who it reads for, and the server answers with the count
// at once and again whenever a notification for this reader is created,
// read or removed. Works the same in the browser and the desktop app.
import io from 'socket.io-client';
import { Backend_URL } from '../helper';

let current = null; // { key, socket, count, listeners }
// Other live events on the same socket (e.g. 'service-request').
const eventListeners = new Map();

/** Calls fn(payload) whenever the server sends `event` on this reader's
 *  socket (kept open by the bell). Returns the function that stops it. */
export function subscribeSocketEvent(event, fn) {
  if (!eventListeners.has(event)) eventListeners.set(event, new Set());
  eventListeners.get(event).add(fn);
  return () => { eventListeners.get(event)?.delete(fn); };
}

const originOf = (url) => {
  try { return new URL(url).origin; } catch (e) { return 'https://api.innosynch.com'; }
};

/**
 * Calls onCount(count) now (when known) and on every change. Returns the
 * function that stops listening; the socket closes when nobody listens.
 */
export function subscribeNotificationCount({ token, recipientId, recipientKind = 'Company' }, onCount) {
  if (!token || !recipientId) {
    onCount(0);
    return () => {};
  }
  const key = `${recipientKind}:${recipientId}:${token}`;
  if (!current || current.key !== key) {
    if (current) current.socket.disconnect();
    const socket = io(originOf(Backend_URL), {
      auth: { token, recipientId: String(recipientId), recipientKind },
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 30000,
    });
    const entry = { key, socket, count: null, listeners: new Set() };
    socket.onAny((event, msg) => { eventListeners.get(event)?.forEach((fn) => { try { fn(msg); } catch (e) { /* one listener */ } }); });
    socket.on('notifications:count', (msg) => {
      entry.count = Number(msg?.count) || 0;
      entry.listeners.forEach((fn) => fn(entry.count));
    });
    current = entry;
  }
  const entry = current;
  entry.listeners.add(onCount);
  if (entry.count != null) onCount(entry.count);
  return () => {
    entry.listeners.delete(onCount);
    if (!entry.listeners.size && current === entry) {
      entry.socket.disconnect();
      current = null;
    }
  };
}
