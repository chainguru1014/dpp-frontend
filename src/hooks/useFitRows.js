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
  const [fit, setFit] = useState({ rows: min, room: 0, h: rowH });
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    const room = Math.floor(window.innerHeight - top - below);
    const first = measureFirst ? el.firstElementChild : null;
    let h = rowH;
    if (first) {
      // Its own height, without the stretch this hook gave it (inline style).
      const keep = first.style.minHeight;
      first.style.minHeight = '';
      h = Math.max(20, Math.ceil(first.getBoundingClientRect().height));
      first.style.minHeight = keep;
    }
    const rows = Math.max(min, Math.floor((room + gap) / (h + gap)));
    setFit((f) => (f.rows === rows && f.room === room && f.h === h ? f : { rows, room, h }));
  }, [rowH, gap, below, min, measureFirst]);
  useLayoutEffect(() => { measure(); });
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);
  // The third value: each row's height when the rows share all the room
  // (no empty band under the last one).
  // Give it as an inline style (minHeight / height) so the next measure can
  // still find the items' own height.
  const stretched = fit.room > 0 ? Math.max(fit.h, Math.floor((fit.room + gap) / fit.rows) - gap) : fit.h;
  // Fourth: true once measured (fetch a page only then: no first load of
  // the wrong size, client 2026-12-09).
  return [ref, fit.rows, stretched, fit.room > 0];
}

/** The height left between the top of a box and the bottom of the window
 *  (less `below`), re-measured on resize: for pages whose cards share the
 *  window's height (client 2026-12-09). Returns [ref, height]. */
export function useRoomHeight(below = 24) {
  const ref = useRef(null);
  const [h, setH] = useState(0);
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const room = Math.floor(window.innerHeight - el.getBoundingClientRect().top - below);
    setH((old) => (Math.abs(old - room) > 1 ? room : old));
  }, [below]);
  useLayoutEffect(() => { measure(); });
  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);
  return [ref, h];
}
