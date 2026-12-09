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
  // Room taken back when the page still overflows the window (padding and
  // margins under the list that `below` did not count; client 2026-12-09:
  // no window scroll bar on Generate codes). Reset on resize.
  const extra = useRef(0);
  const [fit, setFit] = useState({ rows: min, room: 0, h: rowH });
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    const room = Math.floor(window.innerHeight - top - below - extra.current);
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
  // After the rows are drawn: if the window still scrolls, take that much
  // off the room (at most 240 px, and only while there is room to give).
  useEffect(() => {
    const se = document.scrollingElement || document.documentElement;
    if (!ref.current || !se) return;
    const over = Math.ceil(se.scrollHeight - window.innerHeight);
    if (over > 0 && extra.current + over <= 240 && (fit.rows > min || Math.floor((fit.room + gap) / fit.rows) - gap > fit.h)) {
      extra.current += over;
      measure();
    }
  });
  useEffect(() => {
    const onResize = () => { extra.current = 0; measure(); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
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
