import { useEffect, useRef } from 'react';

// The top bar's Back first steps back inside the page (client 2026-12-09:
// "back to the previous UI or page"): e.g. from a chosen company to Choose
// a company. A page registers how, while it has a step to go back to;
// runPageBack() uses the latest one and says whether it did.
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
  for (let i = handlers.length - 1; i >= 0; i -= 1) {
    if (handlers[i]()) return true;
  }
  return false;
}
