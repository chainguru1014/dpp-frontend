import { useEffect, useRef } from 'react';
import { subscribeSocketEvent } from './notificationSocket';

// Live (2026-12-21): calls reload() whenever a rental or second-life record
// changes anywhere (a consumer, a phone, another admin window), so the page
// shows it at once without reloading the website. The server sends
// 'live:update' on the socket the notification bell keeps open.
export default function useLive(reload) {
  const ref = useRef(reload);
  ref.current = reload;
  useEffect(() => {
    let timer = null;
    const off = subscribeSocketEvent('live:update', () => {
      clearTimeout(timer);
      timer = setTimeout(() => { try { ref.current && ref.current(); } catch (e) { /* one page */ } }, 150);
    });
    return () => { clearTimeout(timer); off(); };
  }, []);
}
