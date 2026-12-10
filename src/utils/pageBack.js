import { useEffect, useRef } from 'react';

// The top bar's Back (client 2026-12-10: "Back means really the previous
// one"): it undoes the last step taken inside the page — a tab switched, a
// company or product chosen, a chooser opened, an item opened — in the order
// they happened, and only then goes to the page visited before.
//
// A step is recorded when the user makes it on the page. A change that
// arrives together with a page change (another page handing over its
// company or product) is not a step: Back then returns to that page.

let currentPage = '';
let pageOpenedAt = 0;
/** The page on screen; set by the admin shell while it renders. */
export const noteBackPage = (page) => {
  if (page !== currentPage) { currentPage = page; pageOpenedAt = Date.now(); }
};
// A page setting itself up right after it opens (its remembered product,
// its chooser) is not a step of the user's.
const OPENING_MS = 700;

// The steps, oldest first: { owner, page, run }. Back uses the newest step
// made on the page on screen; a step whose component has gone is dropped.
const trail = [];

// One action can change several things at once (e.g. picking a product
// closes the chooser and selects it): changes within a moment of each other
// on the same page are one step, undone together.
const SAME_ACTION_MS = 120;
const pushStep = (owner, run) => {
  const now = Date.now();
  const last = trail[trail.length - 1];
  if (last && last.page === currentPage && now - last.at < SAME_ACTION_MS) {
    const prev = last.run;
    const owners = [...(last.owners || [last.owner]), owner];
    last.owners = owners;
    last.owner = { get alive() { return owners.some((o) => o.alive); } };
    last.run = () => { run(); prev(); };
    last.at = now;
    return;
  }
  trail.push({ owner, page: currentPage, at: now, run });
};

/** Opening a page from the menu starts it fresh: its old steps are dropped. */
export const clearBackSteps = (page) => {
  for (let i = trail.length - 1; i >= 0; i -= 1) if (trail[i].page === page) trail.splice(i, 1);
};

/**
 * Records changes of `value` as steps Back can undo.
 *   useBackTrail(tab, setTab)
 *   useBackTrail(target, setTarget, true, (t) => t?.companyId || '')
 * `restore(oldValue)` puts the earlier value back. `keyOf` turns the value
 * into something comparable (default: the value itself).
 */
export function useBackTrail(value, restore, enabled = true, keyOf = (v) => v) {
  const key = keyOf(value);
  const owner = useRef({ alive: true, skip: undefined });
  const last = useRef({ key, value });
  const pageBefore = useRef(currentPage);
  const restoreRef = useRef(restore);
  restoreRef.current = restore;
  useEffect(() => {
    const o = owner.current;
    o.alive = true;
    return () => { o.alive = false; };
  }, []);
  useEffect(() => {
    const o = owner.current;
    const before = last.current;
    if (Object.is(before.key, key)) return;
    last.current = { key, value };
    // Back itself put this value back: not a new step.
    if (o.skip !== undefined && Object.is(o.skip, key)) { o.skip = undefined; return; }
    o.skip = undefined;
    // Handed over with a page change: not a step.
    if (!enabled || pageBefore.current !== currentPage || Date.now() - pageOpenedAt < OPENING_MS) return;
    pushStep(o, () => { o.skip = before.key; restoreRef.current(before.value); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  // After the effect above: the page this commit was made on.
  useEffect(() => { pageBefore.current = currentPage; });
}

/** For a step made by an action (e.g. opening an item): push(undo). */
export function useBackStep() {
  const owner = useRef({ alive: true });
  useEffect(() => {
    const o = owner.current;
    o.alive = true;
    return () => { o.alive = false; };
  }, []);
  return (undo) => pushStep(owner.current, undo);
}

// Older special cases a page still registers (e.g. back to the page an item
// was opened from): used when there is no step left.
const handlers = [];

export function usePageBack(handler) {
  const latest = useRef(handler);
  latest.current = handler;
  const on = !!handler;
  useEffect(() => {
    if (!on) return undefined;
    const fn = () => (latest.current ? (latest.current(), true) : false);
    handlers.push(fn);
    return () => {
      const i = handlers.lastIndexOf(fn);
      if (i >= 0) handlers.splice(i, 1);
    };
  }, [on]);
}

export function runPageBack() {
  for (let i = trail.length - 1; i >= 0; i -= 1) {
    const step = trail[i];
    if (!step.owner.alive) { trail.splice(i, 1); continue; }
    if (step.page !== currentPage) continue;
    trail.splice(i, 1);
    step.run();
    return true;
  }
  for (let i = handlers.length - 1; i >= 0; i -= 1) {
    if (handlers[i]()) return true;
  }
  return false;
}

// For checking in the browser console.
if (typeof window !== 'undefined') window.__dppBackSteps = () => trail.map((t) => t.page);
