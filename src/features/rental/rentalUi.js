import { THEME_FILL } from '../../components/PageHeader';
import React, { useLayoutEffect, useRef, useState } from 'react';
import useFitRows from '../../hooks/useFitRows';
import {
  Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Radio, Checkbox, Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CheckIcon from '@mui/icons-material/Check';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { getSizedFileUrl } from '../../helper';
import { TABLE_CARD_SX, TABLE_HEAD_SX } from '../../components/tableStyle';
import { NAVY_OUTLINED } from '../../theme';

// Building blocks of the rental pages, drawn as the design (Claude Design
// "Rental inventory: full flow", A03-A38): white 24 px cards with a soft
// shadow, figures with a round icon, plain tables, neutral status badges.

export const NAVY = '#1b4f72';
export const MUTED = '#5f6b7a';
export const SOFT = '0 8px 24px rgba(31,51,97,0.08)';
export const LINE = '#edf0f4';

export const STATUS = {
  available: 'Available', reserved: 'Reserved', on_the_way: 'On the way', on_rent: 'On rent',
  inspection: 'Being checked', cleaning: 'In cleaning', repair: 'In repair', retired: 'Retired',
};
export const RENTAL_STATUS = {
  // The same words as the consumer and staff apps (simple flow 2026-12-23).
  requested: 'Requested', approved: 'Confirmed', ready: 'Ready to collect', active: 'On rent', return_planned: 'Return booked',
  inspection: 'Being checked', completed: 'Returned', declined: 'Declined', cancelled: 'Cancelled',
};
export const rentalStatus = (r) => {
  if (!r) return '';
  if (r.overdue) return 'Overdue';
  if (r.extension?.status === 'asked' && ['active', 'return_planned'].includes(r.status)) return 'Extension asked';
  if (r.status === 'ready' && r.pickup?.how === 'courier') return 'On the way';
  return RENTAL_STATUS[r.status] || r.status;
};

export const day = (d, withYear = true) => {
  if (!d) return '–';
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return '–';
  return x.toLocaleDateString('en-GB', withYear ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
};
export const when = (d) => {
  if (!d) return '–';
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return '–';
  const now = new Date();
  const time = x.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  if (x.toDateString() === now.toDateString()) return `Today, ${time}`;
  const y = new Date(now.getTime() - 864e5);
  if (x.toDateString() === y.toDateString()) return `Yesterday, ${time}`;
  return `${day(x)}, ${time}`;
};
export const period = (from, until) => {
  const a = new Date(from); const b = new Date(until);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return '–';
  const sameYear = a.getFullYear() === b.getFullYear();
  const sameMonth = sameYear && a.getMonth() === b.getMonth();
  if (sameMonth) return `${a.getDate()} – ${day(b)}`;
  return `${day(a, !sameYear)} – ${day(b)}`;
};
export const euro = (n) => (n == null ? '–' : `€${Number(n).toLocaleString('en-GB')}`);
export const pieces = (n) => `${n} ${n === 1 ? 'piece' : 'pieces'}`;
export const img = (file, w = 120) => (file ? getSizedFileUrl(file, w) : undefined);

export function Card({ children, sx, grow }) {
  return (
    <Box sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: SOFT, p: '18px 22px', boxSizing: 'border-box', minWidth: 0, display: 'flex', flexDirection: 'column', ...(grow ? { flex: '1 1 auto' } : {}), ...sx }}>
      {children}
    </Box>
  );
}
export function CardHead({ title, right }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, minHeight: 32 }}>
      <FitLine component="h2" sx={{ fontSize: 19, fontWeight: 300, m: 0, flex: 1 }}>{title}</FitLine>
      {right}
    </Box>
  );
}
export const Muted = ({ children, sx }) => <Typography component="span" sx={{ fontSize: 15, color: MUTED, ...sx }}>{children}</Typography>;
export const Words = ({ children, sx }) => <Typography sx={{ fontSize: 16, lineHeight: 1.5, color: '#3b4452', ...sx }}>{children}</Typography>;

/** One line of text whose font gets smaller until it fits its box, down to
 *  `min` of its size (client 2026-12-23: what fits on one line is on one
 *  line, at any laptop size; nothing cut off). */
export function FitLine({ children, min = 0.72, sx, component = 'div', title }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      el.style.fontSize = '';
      const base = parseFloat(getComputedStyle(el).fontSize) || 16;
      let f = base;
      while (el.scrollWidth > el.clientWidth + 0.5 && f > base * min) { f = Math.max(base * min, f - 0.5); el.style.fontSize = `${f}px`; }
    };
    fit();
    let frame = 0;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit); }) : null;
    if (ro && el.parentElement) ro.observe(el.parentElement);
    document.fonts?.ready?.then(fit).catch(() => {});
    return () => { cancelAnimationFrame(frame); ro?.disconnect(); };
  });
  return <Box component={component} ref={ref} title={title} sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, ...sx }}>{children}</Box>;
}

export function Disc({ Icon, size = 44 }) {
  return (
    <Box component="span" sx={{ width: size, height: size, flex: 'none', borderRadius: '50%', bgcolor: '#e8f1fb', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      {Icon && <Icon sx={{ fontSize: size * 0.52, color: NAVY }} />}
    </Box>
  );
}

/** A figure: round icon, label, big number, one line; a click opens its page. */
// on: the list under the figures shows just what this figure counts
// (client 2026-12-24: a click must list the number on the card).
export function Figure({ Icon, label, value, sub, onClick, on }) {
  return (
    <ButtonBase onClick={onClick} disabled={!onClick} aria-pressed={onClick ? !!on : undefined} sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: on ? `0 0 0 2px ${NAVY}, ${SOFT}` : SOFT, p: '16px 20px', '&:hover': onClick ? { bgcolor: '#f6f9fd' } : undefined, display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'flex-start', textAlign: 'left', minWidth: 0 }}>
      <Disc Icon={Icon} size={48} />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <FitLine sx={{ fontSize: 15, color: MUTED, lineHeight: 1.3 }}>{label}</FitLine>
        <FitLine sx={{ fontSize: 30, fontWeight: 300, lineHeight: 1.15 }} min={0.6}>{value == null ? '–' : value}</FitLine>
        {/* One line at any laptop size, smaller type when needed. */}
        <FitLine sx={{ fontSize: 14, color: MUTED, lineHeight: 1.3 }}>{sub}</FitLine>
      </Box>
    </ButtonBase>
  );
}
/** A detail page's buttons: right under the last card of its right
 *  column, together as wide as the column (client 2026-12-24: not in the
 *  top bar, not far down at the window's bottom; then full width). */
export function ActionBar({ children }) {
  const kids = React.Children.toArray(children).filter(Boolean);
  if (!kids.length) return null;
  return (
    <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'flex-end', flexWrap: 'wrap', '& > *': { flex: '1 1 0', minHeight: 48, whiteSpace: 'nowrap' } }}>{kids}</Box>
  );
}

/** Above a list filtered by a figure: what it shows, and Show all. */
export function FocusLine({ label, onClear }) {
  if (!label) return null;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 16, color: '#3a3a3c' }}>
      <span>{`Showing: ${label}`}</span>
      <ButtonBase onClick={onClear} sx={{ color: NAVY, fontSize: 16, minHeight: 32, textDecoration: 'underline' }}>Show all</ButtonBase>
    </Box>
  );
}
export const Figures = ({ children, cols = 4 }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', lg: `repeat(${cols}, minmax(0, 1fr))` }, gap: '20px' }}>{children}</Box>
);
export const Grid2 = ({ children, cols = 'minmax(0, 7fr) minmax(0, 5fr)', gap = '20px', sx }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: cols }, gap, alignItems: 'start', ...sx }}>{children}</Box>
);
export const Col = ({ children, gap = '16px' }) => <Box sx={{ display: 'flex', flexDirection: 'column', gap, minWidth: 0 }}>{children}</Box>;

/** A neutral status badge (admin colours: dark blue, gray, black, white). */
export function Badge({ children, strong }) {
  const s = String(children || '');
  const dark = strong ?? /overdue|late|not back|waiting|extension|in inspection|to send/i.test(s);
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', height: 28, px: 1.5, borderRadius: 14, fontSize: 14, whiteSpace: 'nowrap', bgcolor: dark ? NAVY : '#e8eef5', color: dark ? '#fff' : NAVY }}>
      {children}
    </Box>
  );
}

/** A piece in a table: small photo, its code and size. */
export function PieceCell({ unit, onClick }) {
  if (!unit) return '–';
  const inner = (
    <>
      <Box component="img" alt="" src={img(unit.image, 88)} sx={{ width: 44, height: 44, flex: 'none', borderRadius: '10px', objectFit: 'contain', bgcolor: '#f5f3ef' }} />
      {/* A long name takes a second line. */}
      <Box component="span" sx={{ minWidth: 0, whiteSpace: 'normal', lineHeight: 1.2, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {unit.code || unit.productName}<Box component="span" sx={{ color: MUTED }}>{unit.size ? ` · ${unit.size}` : ''}</Box>
      </Box>
    </>
  );
  return onClick ? (
    <ButtonBase onClick={(e) => { e.stopPropagation(); onClick(); }} sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5, color: NAVY, fontSize: 16, minHeight: 40, maxWidth: '100%', justifyContent: 'flex-start' }}>{inner}</ButtonBase>
  ) : <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5, fontSize: 16, minWidth: 0, maxWidth: '100%', verticalAlign: 'middle' }}>{inner}</Box>;
}
export const Link = ({ children, onClick }) => (
  <ButtonBase onClick={(e) => { e.stopPropagation(); onClick?.(); }} sx={{ color: NAVY, fontSize: 16, fontWeight: 400, minHeight: 32, justifyContent: 'flex-start' }}>{children}</ButtonBase>
);

/**
 * A plain table. columns: [[label, weight]], rows: [{ key, cells: [...], onClick }].
 */
/** One row height for a table so that all its rows and what is under it
 *  fit the window with no scroll bar (client 2026-12-24: Rentals › Due
 *  back). Measures how far the page runs over and takes it from the rows,
 *  between `min` and `max`; starts again from `max` when the window or the
 *  number of rows changes. Put `ref` on any element inside the page. */
export function useShrinkRows(count, max = 66, min = 50) {
  const ref = useRef(null);
  const [h, setH] = useState(max);
  const [size, setSize] = useState(() => `${window.innerWidth}x${window.innerHeight}`);
  useLayoutEffect(() => {
    const on = () => setSize(`${window.innerWidth}x${window.innerHeight}`);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  useLayoutEffect(() => { setH(max); }, [count, size, max]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !count) return;
    let sc = null;
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const oy = window.getComputedStyle(n).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 1) { sc = n; break; }
    }
    sc = sc || document.scrollingElement || document.documentElement;
    const over = sc.scrollHeight - sc.clientHeight;
    if (over > 1 && h > min) setH(Math.max(min, h - Math.ceil(over / count)));
  });
  return [ref, h];
}

/** A list that shows as many rows as fit the window (no page scroll bar),
 *  one page at a time with page numbers above it (client 2026-12-23, in
 *  place of Show more). Give `ref` to the Table as bodyRef; `slice(list)`
 *  is this page's rows; `per`, `page`, `setPage` for TopPager;
 *  `reset` back to page 1 when the list changes. */
export function useFitList(rowH = 58, below = 24) {
  const [page, setPage] = useState(1);
  const [ref, n] = useFitRows(rowH, 0, below, 3);
  const per = Math.max(1, n);
  const slice = (list) => {
    const all = list || [];
    const p = Math.min(page, Math.max(1, Math.ceil(all.length / per)));
    return all.slice((p - 1) * per, p * per);
  };
  return { ref, per, page, setPage, slice, reset: () => setPage(1) };
}

export function Table({ columns, rows, rowH = 58, nested = false, empty = 'Nothing here yet.', bodyRef, top }) {
  const grid = columns.map(([, w]) => `minmax(0, ${w}fr)`).join(' ');
  return (
    <Box sx={{ ...TABLE_CARD_SX, ...(nested ? { boxShadow: 'none', border: '1px solid #e6ebf1' } : { boxShadow: SOFT }) }}>
      {top}
      <Box sx={{ ...TABLE_HEAD_SX, display: 'grid', gridTemplateColumns: grid, gap: 2, px: 2.75 }}>
        {columns.map(([h], i) => <Typography key={i} noWrap sx={{ fontSize: 14, color: 'inherit' }}>{h}</Typography>)}
      </Box>
      {rows.length === 0 && <Typography sx={{ px: 2.75, py: 2, color: MUTED }}>{empty}</Typography>}
      <Box ref={bodyRef}>
      {rows.map((r, i) => (
        <Box key={r.key || i} role={r.onClick ? 'button' : undefined} tabIndex={r.onClick ? 0 : undefined}
          onClick={r.onClick}
          onKeyDown={r.onClick ? (e) => { if (e.key === 'Enter') r.onClick(); } : undefined}
          sx={{ display: 'grid', gridTemplateColumns: grid, gap: 2, alignItems: 'center', px: 2.75, minHeight: rowH, boxSizing: 'border-box', py: 0.5,
            borderTop: `1px solid ${LINE}`, fontSize: 16, cursor: r.onClick ? 'pointer' : 'default', '&:hover': r.onClick ? { bgcolor: '#f3f7fc' } : undefined }}>
          {r.cells.map((c, j) => (
            // Each cell on one line, its type smaller when needed (client
            // 2026-12-23).
            <FitLine key={j} sx={{ lineHeight: 1.35 }}>{c}</FitLine>
          ))}
        </Box>
      ))}
      </Box>
    </Box>
  );
}

/** Label and value rows. */
// rowH: a lower row on short windows (a rental request at 1280x720).
export function KV({ rows, rowH = 44 }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {rows.filter(Boolean).map(([k, v], i) => (
        <Box key={k} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, minHeight: rowH, borderTop: i ? `1px solid ${LINE}` : 0, fontSize: 16 }}>
          <FitLine sx={{ fontSize: 16, color: MUTED, flex: '0 1 auto', maxWidth: '58%' }}>{k}</FitLine>
          <FitLine sx={{ fontSize: 16, textAlign: 'right', flex: 1 }}>{v}</FitLine>
        </Box>
      ))}
    </Box>
  );
}

/** A time line: done (filled), now (ring), next (empty). */
// dense: lower steps on a short window (1280x720, client 2026-12-21).
// line: the step and its date on one line (a short window, client
// 2026-12-23: the history ran under the bottom of the window).
export function Steps({ items, dense, line, rowH = 34 }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', mt: dense || line ? 0.5 : 1 }}>
      {items.map(([title, sub, state], i) => line ? (
        <Box key={i} sx={{ display: 'flex', gap: 1.75, minHeight: rowH }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 18, flex: 'none' }}>
            <Box sx={{ width: 14, height: 14, mt: '4px', borderRadius: '50%', boxSizing: 'border-box', bgcolor: state === 'done' ? NAVY : '#fff', border: `2.5px solid ${state === 'next' ? '#c4cfdb' : NAVY}` }} />
            {i < items.length - 1 && <Box sx={{ flex: 1, width: 2, bgcolor: state === 'done' ? NAVY : '#d3dbe5', my: '2px' }} />}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5, flex: 1, minWidth: 0 }}>
            <FitLine sx={{ fontSize: 15, lineHeight: 1.4, fontWeight: state === 'now' ? 400 : 300, flex: '0 1 auto' }}>{title}</FitLine>
            <FitLine sx={{ fontSize: 13, lineHeight: 1.4, color: MUTED, flex: 1, textAlign: 'right' }}>{sub}</FitLine>
          </Box>
        </Box>
      ) : (
        <Box key={i} sx={{ display: 'flex', gap: 1.75, minHeight: dense ? 40 : 54 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 18, flex: 'none' }}>
            <Box sx={{ width: 14, height: 14, mt: '5px', borderRadius: '50%', boxSizing: 'border-box', bgcolor: state === 'done' ? NAVY : '#fff', border: `2.5px solid ${state === 'next' ? '#c4cfdb' : NAVY}` }} />
            {i < items.length - 1 && <Box sx={{ flex: 1, width: 2, bgcolor: state === 'done' ? NAVY : '#d3dbe5', my: '2px' }} />}
          </Box>
          <Box sx={{ minWidth: 0, pb: dense ? 0.25 : 1 }}>
            <Typography sx={{ fontSize: dense ? 15 : 16, lineHeight: dense ? 1.3 : undefined, fontWeight: state === 'now' ? 400 : 300 }}>{title}</Typography>
            <Typography sx={{ fontSize: dense ? 13 : 14, lineHeight: dense ? 1.3 : undefined, color: MUTED }}>{sub}</Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}

export function Choices({ items, value, onChange, multi = false, rowH = 52 }) {
  return (
    <Box sx={{ border: '1px solid #e3e8ef', borderRadius: '16px', overflow: 'hidden' }}>
      {items.map(([key, label, sub], i) => {
        const on = multi ? (value || []).includes(key) : value === key;
        const toggle = () => (multi ? onChange(on ? value.filter((v) => v !== key) : [...(value || []), key]) : onChange(key));
        return (
          <ButtonBase key={key} onClick={toggle} sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'flex-start', textAlign: 'left', minHeight: rowH, px: 1.5, borderTop: i ? `1px solid ${LINE}` : 0 }}>
            {multi ? <Checkbox checked={on} tabIndex={-1} size="small" sx={{ p: 0.5 }} /> : <Radio checked={on} tabIndex={-1} size="small" sx={{ p: 0.5 }} />}
            <Typography sx={{ fontSize: 16, flex: 1 }}>{label}</Typography>
            {sub && <Typography sx={{ fontSize: 14, color: MUTED }}>{sub}</Typography>}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/** The tabs of a list, joined to the top of its card: the open one
 *  underlined in the theme's colour, with how many each holds; `right` for
 *  the page numbers (client 2026-12-31: the round buttons did not look like
 *  tabs). items: [[key, label, count]]. */
export function ListTabs({ items, value, onChange, right, label }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'stretch', flexWrap: 'wrap', columnGap: 2, minHeight: 54, px: 1.25, bgcolor: '#fff', borderBottom: '1px solid #d5dde6' }}>
      <Box role="tablist" aria-label={label} sx={{ display: 'flex', minWidth: 0 }}>
        {items.map(([key, text, n]) => {
          const on = value === key;
          return (
            <ButtonBase key={key} role="tab" aria-selected={on} onClick={() => onChange(key)}
              sx={{ position: 'relative', gap: 1, px: 2, minHeight: 54, fontSize: 16.5, fontWeight: 400, color: on ? NAVY : '#4a5563', whiteSpace: 'nowrap', '@media (max-width:1100px)': { px: 1.25, fontSize: 15 },
                '&:hover': { bgcolor: '#f3f7fc' }, '&:focus-visible': { outline: `2px solid ${NAVY}`, outlineOffset: -4 },
                '&::after': { content: '""', position: 'absolute', left: 10, right: 10, bottom: -1, height: 4, borderRadius: '4px 4px 0 0', background: on ? THEME_FILL : 'transparent' } }}>
              {text}
              {n != null && <Box component="span" sx={{ minWidth: 24, height: 24, px: 0.75, boxSizing: 'border-box', borderRadius: '12px', fontSize: 13.5, lineHeight: '24px', textAlign: 'center', background: on ? THEME_FILL : '#e8eef5', color: on ? '#fff' : '#4a5563' }}>{n}</Box>}
            </ButtonBase>
          );
        })}
      </Box>
      {right && <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', pr: 1 }}>{right}</Box>}
    </Box>
  );
}

export function Pills({ items, value, onChange }) {
  return (
    <Box sx={{ display: 'inline-flex', gap: 1, flexWrap: 'wrap' }}>
      {items.map(([key, label]) => {
        const on = value === key;
        return (
          <ButtonBase key={key} onClick={(e) => { e.stopPropagation(); onChange(key); }} sx={{ height: 40, px: 2, borderRadius: 20, fontSize: 15, border: `1.5px solid ${on ? NAVY : '#c9d2dd'}`, bgcolor: on ? NAVY : '#fff', color: on ? '#fff' : '#1c1c1e' }}>
            {label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/** A centred form dialog: title with X, content, buttons. */
export function FormDialog({ open, title, onClose, children, actions, width = 600 }) {
  return (
    <Dialog open={!!open} onClose={onClose} maxWidth={false} PaperProps={{ sx: { width, maxWidth: 'calc(100% - 32px)' } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, pr: 1.5 }}>
        <Box component="span" sx={{ flex: 1 }}>{title}</Box>
        <IconButton aria-label="Close" onClick={onClose}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '4px !important' }}>{children}</DialogContent>
      {actions && <DialogActions sx={{ justifyContent: 'center' }}>{actions}</DialogActions>}
    </Dialog>
  );
}

/** A centred message: round icon, title, words, buttons. */
export function Tell({ open, alert, title, text, buttons = [], onClose }) {
  return (
    // Stays until one of its buttons is pressed (client 2026-12-21): a click
    // beside it does not close it.
    <Dialog open={!!open} onClose={(e, why) => { if (why !== 'backdropClick') onClose?.(); }} maxWidth={false} PaperProps={{ sx: { width: 480, maxWidth: 'calc(100% - 32px)' } }}>
      <Box sx={{ p: '30px', display: 'flex', flexDirection: 'column', gap: 1.75, alignItems: 'center', textAlign: 'center' }}>
        <Box sx={{ width: 68, height: 68, borderRadius: '50%', bgcolor: '#2a78bd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {alert ? <ErrorOutlineIcon sx={{ color: '#fff', fontSize: 36 }} /> : <CheckIcon sx={{ color: '#fff', fontSize: 36 }} />}
        </Box>
        <Typography component="h2" sx={{ fontSize: 24, fontWeight: 300 }}>{title}</Typography>
        <Typography sx={{ fontSize: 16, lineHeight: 1.5, textWrap: 'balance' }}>{text}</Typography>
        <Box sx={{ display: 'flex', gap: 1.5, mt: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
          {buttons.map(([label, onClick, grey]) => (
            <Button key={label} variant={grey ? 'outlined' : 'contained'} onClick={onClick} sx={grey ? NAVY_OUTLINED : undefined}>{label}</Button>
          ))}
        </Box>
      </Box>
    </Dialog>
  );
}

export const Primary = ({ children, ...p }) => <Button variant="contained" {...p}>{children}</Button>;
export const Outlined = ({ children, sx, ...p }) => <Button variant="outlined" sx={{ ...NAVY_OUTLINED, ...sx }} {...p}>{children}</Button>;

/** Horizontal bars: label, value of max. */
export function Bars({ items }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 1 }}>
      {items.map(([label, value, max, right]) => (
        <Box key={label}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, mb: 0.5 }}>
            <span>{label}</span><Muted>{right ?? value}</Muted>
          </Box>
          <Box sx={{ height: 10, borderRadius: 5, bgcolor: '#e3e9f0', overflow: 'hidden' }}>
            <Box sx={{ height: '100%', width: `${Math.max(2, Math.min(100, (100 * value) / Math.max(1, max)))}%`, borderRadius: 5, background: 'linear-gradient(90deg,#2a78bd,#1b4f72)' }} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/** Tabs drawn like the design's: gradient pill for the open one. */
export function Tabs({ value, onChange, tabs }) {
  return (
    <Box role="tablist" sx={{ display: 'inline-flex', gap: 0.5, p: 0.5, borderRadius: 24, bgcolor: '#fff', boxShadow: SOFT, alignSelf: 'flex-start' }}>
      {tabs.map(([key, label]) => {
        const on = value === key;
        return (
          <ButtonBase key={key} role="tab" aria-selected={on} onClick={() => onChange(key)}
            sx={{ height: 38, px: 2.25, borderRadius: 19, fontSize: 15.5, fontWeight: on ? 400 : 300, color: on ? '#fff' : '#1c1c1e', background: on ? 'linear-gradient(135deg,#2a78bd,#1b4f72)' : 'transparent' }}>
            {label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export function Empty({ text, action }) {
  return (
    <Card sx={{ alignItems: 'center', textAlign: 'center', py: 4 }}>
      <Typography sx={{ color: MUTED, mb: action ? 1.5 : 0 }}>{text}</Typography>
      {action}
    </Card>
  );
}
