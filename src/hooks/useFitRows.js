import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

// How many rows of items fit between the top of a list and the bottom of
// the window on this laptop (client 2026-12-09: no scroll bars and no empty
// space under the items on any laptop size). `rowH`: one row's height,
// `gap`: the space between rows, `below`: room to keep under the list
// (page numbers, the page's bottom margin). Re-measured when the window
// changes size. Returns [ref for the list's box, rows, stretched row height].
// `measure`: take the row height from the list's first child (cards whose
// height depends on their content), `rowH` until it is there.
export default function useFitRows(rowH, gap = 16, below = 24, min = 1, measureFirst = false) {
  const ref = useRef(null);
  const [fit, setFit] = useState({ rows: min, room: 0 });
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    const room = Math.floor(window.innerHeight - top - below);
    const first = measureFirst ? el.firstElementChild : null;
    const h = first ? Math.max(20, Math.ceil(first.getBoundingClientRect().height)) : rowH;
    const rows = Math.max(min, Math.floor((room + gap) / (h + gap)));
    setFit((f) => (f.rows === rows && f.room === room ? f : { rows, room }));
  }, [rowH, gap, below, min, measureFirst]);
  useLayoutEffect(() => { measure(); });
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);
  // The third value: each row's height when the rows share all the room
  // (no empty band under the last one).
  const stretched = fit.room > 0 ? Math.max(rowH, Math.floor((fit.room + gap) / fit.rows) - gap) : rowH;
  return [ref, fit.rows, stretched];
}
