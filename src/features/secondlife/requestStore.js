import { useCallback, useEffect, useState } from 'react';
import { secondLifeApi, DONE } from './secondLifeApi';
import { rentalApi } from '../rental/rentalApi';

// The Requests page loads all four tabs when it opens and keeps them, so a
// tab shows at once (client 2026-12-31). What is kept is shown first; it is
// read again in the background after a change (utils/useLive) or a minute.
const FRESH_MS = 60 * 1000;
const MOST = 80;
const READ = {
  service: (t, params, quiet) => secondLifeApi.requests(t, params, quiet),
  serviceSummary: (t, params, quiet) => secondLifeApi.summary(t, quiet),
  rentals: (t, params, quiet) => rentalApi.rentals(t, params, quiet),
  rentalSummary: (t, params, quiet) => rentalApi.summary(t, quiet),
};

let owner; // whose data is kept
const kept = new Map(); // key -> { data, at, turn, loading }
const shown = new Map(); // key -> how many places on screen use it
const listeners = new Set();
const tell = () => listeners.forEach((fn) => fn((n) => n + 1));
const keyOf = (name, params) => `${name}:${JSON.stringify(params || {})}`;
const entryOf = (key) => {
  if (!kept.has(key)) kept.set(key, { data: null, at: 0, turn: 0, loading: null });
  return kept.get(key);
};
const checkOwner = (token) => { if (owner !== token) { owner = token; kept.clear(); } };

/** Reads one list. `force`: also when it is fresh or being read already. */
function read(token, name, params, force = false) {
  checkOwner(token);
  const key = keyOf(name, params);
  const e = entryOf(key);
  if (!force) {
    if (e.loading) return e.loading;
    if (e.data && Date.now() - e.at < FRESH_MS) return Promise.resolve({ ok: true, data: e.data });
  }
  e.turn += 1;
  const { turn } = e;
  e.loading = READ[name](token, params, !!e.data || !shown.get(key)).then((res) => {
    // Only the newest answer counts.
    if (kept.get(key) !== e || e.turn !== turn) return res;
    e.loading = null;
    if (res.ok) { e.data = res.data; e.at = Date.now(); }
    if (kept.size > MOST) [...kept.keys()].filter((k) => !shown.get(k)).slice(0, kept.size - MOST).forEach((k) => kept.delete(k));
    tell();
    return res;
  });
  return e.loading;
}

/** One kept list: its data, or null until it is there. */
export function useKept(token, name, params, onError) {
  const [, redraw] = useState(0);
  const key = keyOf(name, params);
  checkOwner(token);
  useEffect(() => { listeners.add(redraw); return () => { listeners.delete(redraw); }; }, []);
  useEffect(() => {
    shown.set(key, (shown.get(key) || 0) + 1);
    let alive = true;
    read(token, name, params).then((res) => { if (alive && !res.ok && onError) onError(res.message); });
    return () => { alive = false; shown.set(key, shown.get(key) - 1); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, key]);
  return kept.get(key)?.data || null;
}

/** After a change: everything on screen is read again now, the rest when it
 *  shows next (what is kept stays on screen meanwhile). */
export function useRefreshRequests(token) {
  return useCallback(async () => {
    checkOwner(token);
    kept.forEach((e) => { e.at = 0; });
    await Promise.all([...shown].filter(([, n]) => n > 0).map(([key]) => {
      const i = key.indexOf(':');
      return read(token, key.slice(0, i), JSON.parse(key.slice(i + 1)), true);
    }));
    preload(token);
  }, [token]);
}

export const serviceParams = (kind, seg, stages, q) => ({ kind, ...(stages ? { stage: stages.join(',') } : seg === 'todo' ? { open: true } : { stage: DONE.join(',') }), ...(q ? { q } : {}), limit: 100 });
export const rentalParams = (tab, q) => ({ tab, ...(q ? { q } : {}), limit: 200 });

/** All four tabs, with the lists inside them. */
export function preload(token) {
  read(token, 'serviceSummary');
  read(token, 'rentalSummary');
  ['repair', 'resell', 'recycle'].forEach((kind) => ['todo', 'done'].forEach((seg) => read(token, 'service', serviceParams(kind, seg))));
  ['requests', 'active', 'due', 'completed'].forEach((tab) => read(token, 'rentals', rentalParams(tab)));
}
export function usePreloadRequests(token) {
  useEffect(() => { preload(token); }, [token]);
}

const openIn = (stages) => Object.entries(stages || {}).reduce((n, [stage, x]) => (DONE.includes(stage) ? n : n + x), 0);
/** How many requests are still open on each tab. */
export function useRequestCounts(token) {
  // Each kind's list counts only its own requests.
  const repair = useKept(token, 'service', serviceParams('repair', 'todo'));
  const resell = useKept(token, 'service', serviceParams('resell', 'todo'));
  const recycle = useKept(token, 'service', serviceParams('recycle', 'todo'));
  const rental = useKept(token, 'rentalSummary');
  return {
    repair: openIn(repair?.counts?.repair),
    resell: openIn(resell?.counts?.resell),
    recycle: openIn(recycle?.counts?.recycle),
    ...(rental ? { rent: rental.rentals.requests + rental.rentals.extensionAsked } : {}),
  };
}
