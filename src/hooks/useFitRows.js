import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

// How many rows of items fit between the top of a list and the bottom of
// the window on this laptop (client 2026-12-09: no scroll bars and no empty
// space under the items on any laptop size). `rowH`: one row's height,
// `gap`: the space between rows, `below`: room to keep under the list
// (page numbers, the page's bottom margin). Re-measured when the window
// changes size. Returns [ref for the list's box, rows, stretched row height].
// `measure`: take the row height from the list's first child (cards whose
// height depends on their content), `rowH` until it is there.
// The box that scrolls around `el`: the page's own content area, or the window.
function scrollerOf(el) {
  for (let n = el?.parentElement; n && n !== document.body; n = n.parentElement) {
    const oy = window.getComputedStyle(n).overflowY;
    if (oy === 'auto' || oy === 'scroll') return n;
  }
  return document.scrollingElement || document.documentElement;
}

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
    if (!ref.current) return;
    const se = scrollerOf(ref.current);
    const over = Math.ceil(se.scrollHeight - se.clientHeight);
    if (over > 0 && extra.current + over <= 240 && fit.rows > min) {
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
  // Not stretched any more (client 2026-12-09: an item keeps its own
  // height; only how many rows fit changes).
  const stretched = fit.h;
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

/**
 * A grid of items that keep their own size (client 2026-12-09: never
 * stretch or shrink an item to fill the page). From the box's width and the
 * height left in the window it works out how many columns and rows of
 * `itemW` × `itemH` fit; a full page spreads what is left over into the
 * gaps (no empty band at the right or the bottom, no scroll bar). With
 * fewer items than fit, they keep their size and gap, from the top left.
 * Returns { ref, cols, rows, perPage, ready, gridSx(count) }.
 */
export function useFitGrid({ itemW, itemH, gap = 16, below = 24, minCols = 1, maxCols = 99, minRows = 1, maxGrow = Infinity }) {
  const ref = useRef(null);
  const extra = useRef(0);
  const [box, setBox] = useState({ w: 0, room: 0 });
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const w = Math.floor(el.clientWidth);
    const room = Math.floor(window.innerHeight - el.getBoundingClientRect().top - below - extra.current);
    setBox((b) => (b.w === w && b.room === room ? b : { w, room }));
  }, [below]);
  useLayoutEffect(() => { measure(); });
  useEffect(() => {
    const onResize = () => { extra.current = 0; measure(); };
    window.addEventListener('resize', onResize);
    let ro;
    if (typeof ResizeObserver !== 'undefined' && ref.current) {
      ro = new ResizeObserver(() => measure());
      ro.observe(ref.current);
    }
    return () => { window.removeEventListener('resize', onResize); if (ro) ro.disconnect(); };
  }, [measure]);
  const cols = Math.max(minCols, Math.min(maxCols, Math.floor((box.w + gap) / (itemW + gap)) || minCols));
  const rows = Math.max(minRows, Math.floor((box.room + gap) / (itemH + gap)) || minRows);
  // If the window still scrolls (margins under the grid that `below` did
  // not count), take that much off the room, while a row can still go.
  useEffect(() => {
    if (!ref.current) return;
    const se = scrollerOf(ref.current);
    const over = Math.ceil(se.scrollHeight - se.clientHeight);
    if (over > 0 && extra.current + over <= 240 && (rows > minRows || box.room > itemH)) {
      extra.current += over;
      measure();
    }
  });
  const perPage = cols * rows;
  // Small gaps (client 2026-12-09). A full row shares the width; a full
  // page shares the height, less 2 px so no scroll bar ever shows. Fewer
  // items keep their own size, from the top left.
  const gridSx = (count) => {
    const fullRow = count >= cols;
    const fullPage = count >= perPage && box.room > 0;
    const rowH = fullPage ? Math.min(itemH + maxGrow, Math.max(itemH - 12, Math.floor((box.room - 2 - (rows - 1) * gap) / rows))) : itemH;
    return {
      display: 'grid',
      gridTemplateColumns: fullRow ? `repeat(${cols}, minmax(0, 1fr))` : `repeat(${cols}, ${itemW}px)`,
      gridAutoRows: `${rowH}px`,
      columnGap: `${gap}px`,
      rowGap: `${gap}px`,
      justifyContent: 'start',
      alignContent: 'start',
    };
  };
  return { ref, cols, rows, perPage, ready: box.w > 0 && box.room > 0, gridSx };
}
