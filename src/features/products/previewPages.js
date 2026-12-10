import { useCallback, useEffect, useRef, useState } from 'react';

// The consumer app's pages that the product Preview and the editor's phone
// can show. The app itself sends the list when a /preview/... page loads
// ({ type: 'dpp-preview-pages', version, pages }; app src/preview/previewPages.ts),
// so the page buttons, their notes and the Details tabs follow the app as it
// is deployed. The last list received is kept (this browser) and FALLBACK is
// used until the first one arrives.
export const APP_URL = (process.env.REACT_APP_WEB_BASE_URL || 'https://dpp.innosynch.com').replace(/\/$/, '');

const STORE_KEY = 'dppPreviewPages';
const FALLBACK = [
  { key: 'product', label: 'Product', note: 'The page consumers see first after scanning.' },
  { key: 'summary', label: 'Summary', note: 'Photos and videos, brand and name, and the buttons.' },
  { key: 'detail', label: 'Details', note: 'The product passport.', sections: [] },
];

const valid = (pages) => Array.isArray(pages) && pages.length > 0
  && pages.every((p) => p && typeof p.key === 'string' && typeof p.label === 'string');

const load = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORE_KEY) || 'null');
    if (saved && valid(saved.pages)) return saved.pages;
  } catch (e) { /* none saved */ }
  return FALLBACK;
};

let current = typeof window !== 'undefined' ? load() : FALLBACK;
const listeners = new Set();
let origin = '';
try { origin = new URL(APP_URL).origin; } catch (e) { origin = ''; }

if (typeof window !== 'undefined') {
  window.addEventListener('message', (e) => {
    if (origin && e.origin !== origin) return;
    if (e.data?.type !== 'dpp-preview-pages' || !valid(e.data.pages)) return;
    const next = e.data.pages;
    if (JSON.stringify(next) === JSON.stringify(current)) return;
    current = next;
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify({ version: e.data.version, pages: next })); } catch (err) { /* storage full */ }
    listeners.forEach((fn) => fn(next));
  });
}

/** The app's preview pages (re-renders when the app sends a newer list). */
export function usePreviewPages() {
  const [pages, setPages] = useState(current);
  useEffect(() => {
    listeners.add(setPages);
    setPages(current);
    return () => { listeners.delete(setPages); };
  }, []);
  return pages;
}

/** ?page=...[&section=...] for a preview address. */
export const previewQuery = (view, section) => `?page=${encodeURIComponent(view)}${section ? `&section=${encodeURIComponent(section)}` : ''}`;

/**
 * A preview phone's page, kept in step with the app inside it (2026-12-09):
 * `go(view, section)` asks the app to show a page (by message, no reload, so
 * switching is quick), and when the shopper moves inside the phone the app
 * says where it is ({ type: 'dpp-preview-at' }) and `view` / `section`
 * follow, so the page tabs always show the page on the phone.
 * `frame`: the iframe's ref. `startView`: the page the iframe address opens.
 */
export function usePreviewFrame(startView = 'product') {
  const frame = useRef(null);
  const [view, setView] = useState(startView);
  const [section, setSection] = useState('');
  const start = useRef(startView);
  useEffect(() => {
    const onMessage = (e) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const d = e.data;
      if (!d || d.type !== 'dpp-preview-at' || typeof d.page !== 'string') return;
      setView(d.page);
      setSection(typeof d.section === 'string' ? d.section : '');
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  const go = useCallback((v, s = '') => {
    setView(v);
    setSection(s || '');
    try { frame.current?.contentWindow?.postMessage({ type: 'dpp-preview-go', page: v, section: s || undefined }, APP_URL); } catch (e) { /* not loaded yet */ }
  }, []);
  return { frame, view, section, go, startView: start.current };
}

// The design editor asks the preview phone beside it to show the page where
// a setting it just changed can be seen (2026-12-10): (view, section).
const pageRequests = new Set();
export function requestPreviewPage(view, section = '') {
  pageRequests.forEach((fn) => fn(view, section));
}
export function onPreviewPageRequest(fn) {
  pageRequests.add(fn);
  return () => { pageRequests.delete(fn); };
}
