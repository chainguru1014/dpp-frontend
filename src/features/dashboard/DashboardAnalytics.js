import useFitRows from '../../hooks/useFitRows';
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Box, Button, Card, CardActionArea, CardContent, Typography, Grid, Stack, TextField, MenuItem, Table,
  TableHead, TableRow, TableCell, TableBody, Paper, Collapse, Pagination, IconButton, Tooltip, useMediaQuery,
} from '@mui/material';
import FilterAltOffOutlinedIcon from '@mui/icons-material/FilterAltOffOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import PublicIcon from '@mui/icons-material/Public';
import VerifiedIcon from '@mui/icons-material/Verified';
import GppMaybeOutlinedIcon from '@mui/icons-material/GppMaybeOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import FavoriteIcon from '@mui/icons-material/Favorite';
import useSaveCounts from '../products/useSaveCounts';
import axios from 'axios';
import { getAnalytics, getCaptureStats, Backend_URL } from '../../helper';
import { toCheck, useSuspects } from '../security/SecurityPage';
import { useAuth } from '../auth/AuthContext';
import FitLine from '../../components/FitLine';
import Loader from '../../components/Loader';
import { fmtDayMonth } from '../../utils/euDate';

// Clearly different hues (was five similar blue-greys, hard to tell apart,
// especially for older eyes or colour-blind users). Navy/blue lead so the
// palette still matches the app.
const N = 'var(--y-navy, #1b4f72)';
const COLORS = [N, 'var(--y-mid, #2f80c8)', N, N, N, N, '#6b7a93'];

const CATEGORY_LABELS = {
  denim: 'Denim',
  tops: 'Tops (T-Shirts / Knit)',
  bottoms: 'Bottoms',
  outerwear: 'Outerwear',
  others: 'Others',
};

// Icon on the left, number + label (+ change vs 30 days ago) on the right.
// `onClick`, when given, makes the whole card a link to that metric's page
// (shown by a "View" hint); omitted when the role can't see that page.
const KpiContent = ({ icon: Icon, label, value, delta, sub, linked }) => (
  <CardContent sx={{ py: 1.25, '&:last-child': { pb: 1.25 }, display: 'flex', alignItems: 'center', gap: 1.25, height: '100%', position: 'relative' }}>
    <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: '#eaf2fb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon sx={{ fontSize: 24, color: 'primary.main' }} />
    </Box>
    <Box sx={{ minWidth: 0, flex: 1 }}>
      <Typography sx={{ color: 'primary.main', fontWeight: 300, fontSize: '1.45rem', lineHeight: 1.15 }}>
        {value}
      </Typography>
      <Typography sx={{ fontSize: '0.95rem', color: 'text.secondary', lineHeight: 1.3 }}>
        {label}
      </Typography>
      {delta != null && (
        <Typography variant="caption" sx={{ color: delta > 0 ? 'success.main' : delta < 0 ? 'error.main' : 'text.secondary', fontWeight: 300, display: 'block', whiteSpace: 'nowrap' }}>
          {delta === 0 ? 'No change (30 days)' : `${delta > 0 ? '▲ +' : '▼ '}${delta}% (30 days)`}
        </Typography>
      )}
      {sub && (
        <Typography variant="caption" sx={{ color: 'success.main', fontWeight: 300, display: 'block' }}>
          {sub}
        </Typography>
      )}
    </Box>
    {linked && (
      <Box sx={{ position: 'absolute', top: 8, right: 8, display: 'flex', alignItems: 'center', color: 'primary.main', fontSize: '0.85rem', fontWeight: 300 }}>
        View<ChevronRightIcon fontSize="small" />
      </Box>
    )}
  </CardContent>
);

const Kpi = ({ onClick, ...props }) => (
  <Card sx={{ height: '100%' }}>
    {onClick ? (
      <CardActionArea onClick={onClick} sx={{ height: '100%' }} aria-label={`${props.label}: ${props.value}. Open`}>
        <KpiContent {...props} linked />
      </CardActionArea>
    ) : (
      <KpiContent {...props} />
    )}
  </Card>
);

// Rows per page: 4, small laptops 3 (client 2026-12-05).
const TRACE_PAGE_WIDE = 4;

// The content fills the card, so a chart can take the card's whole height.
const Section = ({ title, children, sx }) => (
  <Card sx={{ height: '100%', ...sx }}>
    <CardContent sx={{ py: 1.25, '&:last-child': { pb: 1.25 }, height: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>
      <Typography variant="subtitle1" component="h2" sx={{ mb: 0.75 }}>
        {title}
      </Typography>
      {children}
    </CardContent>
  </Card>
);

// Small laptops (the CEO's 1280 x 720, up to 1366 wide): shorter figure
// cards, no shares in the category list, smaller country rows (client 2026-12-05).
const COMPACT_QUERY = '(max-width:1366px)';

const EmptyChart = ({ text = 'No scans yet.' }) => (
  <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>{text}</Typography>
);

// Pie chart (client 2026-12-02): the pie on the left, and on its right one
// line per category — its colour, its name and its share — largest first.
// The seven largest categories, the rest together as "Other" (client
// 2026-12-10), one line each with its share, in one column at every size.
// Seven clearly different blues / grays / black, and a mid gray for Other
// (client 2026-12-11: two categories had the same colour).
const PIE_COLORS = ['var(--y-dark, #13365a)', 'var(--y-mid, #2f80c8)', 'var(--y-art-b, #9ccbf2)', 'var(--y-gb, #1f5f99)', 'var(--y-light, #5f8db8)', '#c3ccd6', '#4a5866'];
const PIE_OTHER = '#8e9aa6';
const PIE_MAX = 7;
// `tall`: the card is taller (app users' 8-country card): a bigger pie.
const Donut = ({ segments, labels = CATEGORY_LABELS, compact = false }) => {
  const [boxRef, box] = useBoxSize();
  // The list's own width, measured whenever it is on screen.
  const [leg, setLeg] = useState({ width: 0 });
  const legObs = useRef(null);
  const legRef = useCallback((el) => {
    if (legObs.current) { legObs.current.disconnect(); legObs.current = null; }
    if (!el) return;
    const update = () => setLeg((v) => (Math.abs(v.width - el.offsetWidth) > 1 ? { width: el.offsetWidth } : v));
    update();
    if (typeof ResizeObserver !== 'undefined') { legObs.current = new ResizeObserver(update); legObs.current.observe(el); }
  }, []);
  const sorted = [...segments].filter((s) => s.count > 0).sort((a, b) => b.count - a.count);
  const total = sorted.reduce((t, x) => t + x.count, 0);
  if (!total) return <Box ref={boxRef} sx={{ flex: 1 }}><EmptyChart /></Box>;
  const rest = sorted.slice(PIE_MAX).reduce((t, x) => t + x.count, 0);
  const items = sorted.length > PIE_MAX ? [...sorted.slice(0, PIE_MAX), { category: '__other', count: rest }] : sorted;
  const nameOf = (s) => (s.category === '__other' ? 'Other' : labels[s.category] || s.category);
  const R = 100;
  const C = 110;
  let angle = -Math.PI / 2;
  const slices = items.map((s, i) => {
    const frac = s.count / total;
    const a0 = angle;
    const a1 = angle + frac * Math.PI * 2;
    angle = a1;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const p = (a, r = R) => [C + r * Math.cos(a), C + r * Math.sin(a)];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a1);
    const d = items.length === 1
      ? `M ${C - R} ${C} A ${R} ${R} 0 1 1 ${C + R} ${C} A ${R} ${R} 0 1 1 ${C - R} ${C} Z`
      : `M ${C} ${C} L ${x0} ${y0} A ${R} ${R} 0 ${large} 1 ${x1} ${y1} Z`;
    return { key: s.category, d, color: s.category === '__other' ? PIE_OTHER : PIE_COLORS[i % PIE_COLORS.length], pct: frac * 100, name: nameOf(s) };
  });
  // The pie as large as the left half allows, centred there; the list on
  // the right in one column, every line with its share (client 2026-12-10).
  const fs = compact ? 12 : 13;
  const ROW = Math.round(fs * 1.5);
  const GAP = 6;
  // The list at the card's right edge; the pie centred in the room left of
  // it, as large as that room allows (client 2026-12-10).
  const pie = Math.max(60, Math.min(box.width - leg.width - 32, box.height - 4));
  return (
    <Box ref={boxRef} sx={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) max-content', alignItems: 'center', columnGap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', minWidth: 0 }}>
        {box.width > 0 && (
          <svg width={pie} height={pie} viewBox="0 0 220 220" role="img" aria-label="Scans by item category" style={{ display: 'block' }}>
            {slices.map((sl) => <path key={sl.key} d={sl.d} fill={sl.color} stroke="#fff" strokeWidth="1.5" />)}
          </svg>
        )}
      </Box>
      <Box ref={legRef} sx={{ display: 'grid', gridAutoFlow: 'column', gridTemplateRows: `repeat(${slices.length}, ${ROW}px)`, gridAutoColumns: 'max-content', columnGap: 2, rowGap: `${GAP}px`, alignContent: 'center', justifyContent: 'end', justifySelf: 'end' }}>
        {slices.map((sl) => (
          <Box key={sl.key} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0 }} title={`${sl.name}: ${sl.pct.toFixed(sl.pct >= 10 ? 0 : 1)}%`}>
            <Box sx={{ width: 11, height: 11, flex: 'none', borderRadius: '3px', bgcolor: sl.color }} />
            <Typography sx={{ fontSize: fs, color: '#2d3748', whiteSpace: 'nowrap' }}>{sl.name}</Typography>
            <Typography sx={{ fontSize: fs, color: 'text.secondary', whiteSpace: 'nowrap', ml: 'auto', pl: 1 }}>{`${sl.pct.toFixed(sl.pct >= 10 ? 0 : 1)}%`}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

// Rounds a chart max up to a "nice" number (1/2/5 x 10^n) so the gridlines
// land on round values.
const niceStep = (max) => {
  if (max <= 0) return 1;
  const rough = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const residual = rough / magnitude;
  if (residual > 5) return 10 * magnitude;
  if (residual > 2) return 5 * magnitude;
  if (residual > 1) return 2 * magnitude;
  return magnitude;
};
const formatShort = (n) => (n >= 1000 ? `${Math.round(n / 100) / 10}K` : `${Math.round(n)}`);
const formatDay = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? String(iso).slice(5) : fmtDayMonth(d);
};

// The size of a box on screen, kept up to date as the window changes.
const useBoxSize = () => {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
};

// Area chart with Y gridlines and weekly X labels. Drawn at the size of its
// box (the card's whole height, as tall as the cards beside it; client
// 2026-12-05), so the text never stretches and no space is left below.
const LineChart = ({ data, noun = 'scans', compact = false }) => {
  const [boxRef, box] = useBoxSize();
  const empty = !data.length || !data.some((d) => d.count > 0);
  return (
    <Box ref={boxRef} sx={{ flex: 1, minHeight: compact ? 0 : 120, width: '100%', position: 'relative' }}>
      {empty
        ? <EmptyChart text={`No ${noun} in the last 30 days.`} />
        : box.width > 0 && box.height > 0 && <LineChartSvg data={data} noun={noun} width={box.width} height={box.height} />}
    </Box>
  );
};

const LineChartSvg = ({ data, noun, width, height }) => {
  const leftPad = 34;
  const rightPad = 14;
  const topPad = 12;
  const bottomPad = 24;
  const plotWidth = Math.max(40, width - leftPad - rightPad);
  const plotHeight = Math.max(30, height - topPad - bottomPad);

  const rawMax = Math.max(1, ...data.map((d) => d.count));
  const step = niceStep(rawMax);
  const niceMax = step * Math.ceil(rawMax / step);
  const ticks = [];
  for (let v = 0; v <= niceMax; v += step) ticks.push(v);

  const xAt = (i) => leftPad + (i / Math.max(1, data.length - 1)) * plotWidth;
  const yAt = (v) => topPad + plotHeight - (v / niceMax) * plotHeight;

  const linePoints = data.map((d, i) => `${xAt(i)},${yAt(d.count)}`).join(' ');
  const areaPoints = `${xAt(0)},${yAt(0)} ${linePoints} ${xAt(data.length - 1)},${yAt(0)}`;

  // A label about once a week, never two crowded together at the end.
  const labelIndices = [];
  for (let i = 0; i < data.length; i += 7) labelIndices.push(i);
  const last = data.length - 1;
  if (labelIndices[labelIndices.length - 1] !== last) {
    if (last - labelIndices[labelIndices.length - 1] < 4) labelIndices.pop();
    labelIndices.push(last);
  }

  return (
    <Box sx={{ position: 'absolute', inset: 0 }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${noun} per day for the last 30 days`} style={{ display: 'block' }}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={leftPad} x2={leftPad + plotWidth} y1={yAt(tick)} y2={yAt(tick)} stroke="#e3e8ef" strokeWidth="1" />
            <text x={leftPad - 6} y={yAt(tick) + 4} fontSize="11" fill="#51617a" textAnchor="end">
              {formatShort(tick)}
            </text>
          </g>
        ))}
        <polygon points={areaPoints} fill={COLORS[1]} opacity="0.15" />
        <polyline points={linePoints} fill="none" stroke={COLORS[0]} strokeWidth="2.5" strokeLinejoin="round" />
        {labelIndices.map((i) => (
          <text
            key={i}
            x={xAt(i)}
            y={height - 6}
            fontSize="11"
            fill="#51617a"
            textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'}
          >
            {formatDay(data[i].date)}
          </text>
        ))}
      </svg>
    </Box>
  );
};

// Horizontal bars for [{country,count}].
const CountryBars = ({ items }) => {
  if (!items || !items.length) return <EmptyChart />;
  const total = items.reduce((s, x) => s + x.count, 0) || 1;
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <Stack spacing={0.9}>
      {items.map((it, i) => (
        <Box key={it.country}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4, gap: 1 }}>
            <Typography variant="body1">{it.country}</Typography>
            <Typography variant="body1" sx={{ fontWeight: 300, whiteSpace: 'nowrap' }}>
              {it.count} <Typography component="span" variant="body2" color="text.secondary">({Math.round((it.count / total) * 100)}%)</Typography>
            </Typography>
          </Box>
          <Box sx={{ height: 8, borderRadius: 4, bgcolor: '#eef1f6', overflow: 'hidden' }}>
            <Box sx={{ height: '100%', width: `${(it.count / max) * 100}%`, bgcolor: COLORS[i % COLORS.length], borderRadius: 5 }} />
          </Box>
        </Box>
      ))}
    </Stack>
  );
};

// A figure card (client dashboard): line icon, label, the number, the change.
const Stat = ({ icon: Icon, label, value, delta, sub, onClick, compact = false }) => {
  const body = (
    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.5, '&:last-child': { pb: 1.5 } }}>
      {!compact && <Icon sx={{ fontSize: 34, color: 'primary.main', flexShrink: 0 }} />}
      <Box sx={{ minWidth: 0 }}>
        <FitLine max={compact ? 15 : 13.5} min={10} sx={{ color: 'text.secondary', lineHeight: 1.25 }}>{label}</FitLine>
        <Typography sx={{ fontSize: 24, fontWeight: 300, color: '#1c2430', lineHeight: 1.25 }} noWrap>{typeof value === 'number' ? value.toLocaleString('en-GB') : value}</Typography>
        {compact ? null : delta != null ? (
          <Typography className="stat-sub" sx={{ fontSize: 12.5, color: delta >= 0 ? 'primary.main' : 'error.main' }} noWrap>{delta === 0 ? 'No change (30 days)' : `${delta > 0 ? '+' : ''}${delta}% (30 days)`}</Typography>
        ) : sub ? (
          <Typography className="stat-sub" sx={{ fontSize: 12.5, color: 'text.secondary' }} noWrap>{sub}</Typography>
        ) : null}
      </Box>
    </CardContent>
  );
  return (
    <Card sx={{ height: '100%' }}>
      {onClick ? <CardActionArea onClick={onClick} sx={{ height: '100%' }} aria-label={`${label}: ${value}`}>{body}</CardActionArea> : body}
    </Card>
  );
};

// Scans by country: name, bar, number and share on one line each.
const CountryRows = ({ items, compact = false, limit }) => {
  // As many countries as the card's height holds, close together (client
  // 2026-12-09); the card keeps its height.
  const [boxRef, box] = useBoxSize();
  if (!items || !items.length) return <Box ref={boxRef} sx={{ flex: 1 }}><EmptyChart /></Box>;
  const total = items.reduce((t, x) => t + x.count, 0) || 1;
  const max = Math.max(1, ...items.map((i) => i.count));
  const fs = compact ? 12 : 13.5;
  const ROW = Math.round(fs * 1.55);
  const GAP = 5;
  const fits = box.height ? Math.max(1, Math.floor((box.height + GAP) / (ROW + GAP))) : (compact ? 5 : 6);
  const count = Math.min(items.length, limit || fits);
  return (
    <Box ref={boxRef} sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
    {/* One grid for every row (client 2026-12-09): the name column as wide
        as the longest name shown, the figures as wide as their own text,
        and the bar takes everything between. */}
    <Box sx={{ display: 'grid', gridTemplateColumns: 'max-content minmax(0, 1fr) max-content max-content', gridAutoRows: `${ROW}px`, alignItems: 'center', alignContent: 'start', columnGap: compact ? 1 : 1.25, rowGap: `${GAP}px` }}>
      {/* The top six countries (client 2026-12-04). */}
      {/* Small laptops: the top five (client 2026-12-05). */}
      {/* App users: the top eight (client 2026-12-06). */}
      {items.slice(0, count).map((it) => (
        <React.Fragment key={it.country}>
          <Typography sx={{ fontSize: fs, whiteSpace: 'nowrap', maxWidth: 170, overflow: 'hidden', textOverflow: 'ellipsis' }} title={it.country}>{it.country}</Typography>
          <Box sx={{ height: 12, borderRadius: 1, bgcolor: '#eef1f6', overflow: 'hidden' }}>
            <Box sx={{ height: '100%', width: `${(it.count / max) * 100}%`, bgcolor: 'primary.main', opacity: 0.55 + 0.45 * (it.count / max), borderRadius: 1 }} />
          </Box>
          <Typography sx={{ fontSize: fs, textAlign: 'right' }}>{it.count.toLocaleString('en-GB')}</Typography>
          <Typography sx={{ fontSize: fs, textAlign: 'right', color: 'text.secondary' }}>{`${((it.count / total) * 100).toFixed(1)}%`}</Typography>
        </React.Fragment>
      ))}
    </Box>
    </Box>
  );
};

// Country name -> its two-letter ISO code ("Japan" -> "JP"), built once from
// the browser's own region names (Intl), plus a few common spellings.
const RETIRED_CODES = ['AN', 'BU', 'CS', 'DD', 'FX', 'NT', 'SU', 'TP', 'UK', 'YU', 'ZR'];
const COUNTRY_CODES = (() => {
  const map = {};
  try {
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    for (let a = 65; a <= 90; a += 1) {
      for (let b = 65; b <= 90; b += 1) {
        const code = String.fromCharCode(a, b);
        let name;
        try { name = names.of(code); } catch (e) { name = null; }
        // Retired / reserved codes the browser still names (DD = East Germany).
        if (!name || name === code || RETIRED_CODES.includes(code)) continue;
        // The first (standard) code wins: FR, not the old FX; GB, not UK.
        const key = name.toLowerCase();
        if (!map[key]) map[key] = code;
        // "Hong Kong SAR China" -> also "Hong Kong".
        const short = name.replace(/\s+SAR China$/, '').toLowerCase();
        if (!map[short]) map[short] = code;
      }
    }
  } catch (e) { /* no Intl: names stay as they are */ }
  Object.assign(map, { 'hong kong': 'HK', macau: 'MO', macao: 'MO', taiwan: 'TW', usa: 'US', 'united states of america': 'US', uk: 'GB', 'great britain': 'GB', uae: 'AE', 'south korea': 'KR', korea: 'KR', russia: 'RU', vietnam: 'VN', 'czech republic': 'CZ', turkey: 'TR' });
  return map;
})();
const countryCode = (name) => COUNTRY_CODES[String(name || '').trim().toLowerCase()] || name;

const EMPTY_FILTERS = { date_from: '', date_to: '', item_category: '', origin_country: '', destination_country: '', city: '' };
const activeFilterCount = (f) => Object.values(f).filter(Boolean).length;

export default function DashboardAnalytics({
  ownerKind = null, ownerId = null,
  onNavigateToScanHistory, onNavigateToCaptureHistory, onNavigateToProducts, onNavigateToGenerateCode, onNavigateToFavorites,
  filtersOpen = false, onActiveFilterCountChange, askFilters = null, onClearAsk,
  // The dashboard has two layers: four figures and two charts, then
  // everything else once "More analytics" is opened.
  moreOpen = false, onToggleMore,
  // Told the unfiltered totals once loaded (the setup strip ticks "scanned" from it).
  onTotalsLoaded,
  // "Needs your attention" (brands, Supervisors, super admin): the left half
  // of the first row, the six figures on the right in two columns (scans,
  // captures), the two charts below.
  attention = null,
  // Opens Suspected copies.
  onNavigateToSecurity,
  // Opens a product's Product Journey (a Traceability overview row).
  onOpenProduct,
}) {
  const [a, setA] = useState(null);
  const compact = useMediaQuery(COMPACT_QUERY);
  const statsRef = useRef(null);
  const [hideStatSubs, setHideStatSubs] = useState(false);
  useLayoutEffect(() => {
    if (hideStatSubs || !statsRef.current) return;
    const cut = [...statsRef.current.querySelectorAll('.stat-sub')].some((el) => el.scrollWidth > el.clientWidth + 1);
    if (cut) setHideStatSubs(true);
  });
  useEffect(() => {
    const onResize = () => setHideStatSubs(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  // As many overview rows as fill the window (client 2026-12-09: no empty
  // space under the table, no scroll bar).
  const [traceBodyRef, traceRows, traceRowH] = useFitRows(38, 0, 44, TRACE_PAGE_WIDE);
  const TRACE_PAGE = traceRows;
  // No Apply button: the figures follow the filters as they change, a moment
  // after the last change (client 2026-12-05).
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  useEffect(() => {
    const id = setTimeout(() => setAppliedFilters(filters), 350);
    return () => clearTimeout(id);
  }, [filters]);
  // While new figures load, the old ones stay (dimmed), so the filter
  // being changed stays on screen.
  const [refreshing, setRefreshing] = useState(false);
  const requestRef = useRef(0);
  useEffect(() => { setA(null); }, [ownerKind, ownerId]);
  // Traceability overview, three rows a page (client 2026-12-03).
  const [tracePage, setTracePage] = useState(1);
  useEffect(() => { setTracePage(1); }, [appliedFilters]);

  useEffect(() => {
    const request = ++requestRef.current;
    setRefreshing(true);
    const cleaned = Object.fromEntries(Object.entries(appliedFilters).filter(([, v]) => v));
    getAnalytics(ownerKind, ownerId, cleaned).then((data) => {
      if (request !== requestRef.current) return; // a newer change won
      setRefreshing(false);
      setA(data);
      if (onTotalsLoaded && !Object.keys(cleaned).length) onTotalsLoaded(data?.totals || {});
    });
  }, [ownerKind, ownerId, appliedFilters]);

  // Capture figures: super admin — every capture; company / Supervisor —
  // its company's; working employee — their own. Not shown to app users.
  const { token, company, isAppUser } = useAuth();
  const saveTotal = useSaveCounts().total;
  const [favCount, setFavCount] = useState(0);
  useEffect(() => {
    if (!isAppUser || !company?._id) return;
    axios.get(`${Backend_URL}engagement/album/list?user_id=${encodeURIComponent(company._id)}`)
      .then((r) => setFavCount((r.data?.data || []).length)).catch(() => {});
  }, [isAppUser, company?._id]);
  const isWorkingEmployee = company?.actorKind === 'Employee' && company?.employeeType !== 'supervisor';
  const showCaptures = !isAppUser;
  const [captureStats, setCaptureStats] = useState(null);
  useEffect(() => {
    if (!showCaptures || !token) return;
    getCaptureStats(token, { mine: isWorkingEmployee }).then(setCaptureStats);
  }, [showCaptures, token, isWorkingEmployee]);

  // Codes that look copied, still to check (brands and the super admin).
  const { suspects } = useSuspects(token, showCaptures && !isWorkingEmployee);

  // Countries with at least one scan (from the backend, most-scanned first).
  // Older backends don't send destinationColumns — fall back to the country
  // keys they already put in each row's destinationBreakdown (incl. Others).
  const allTraceabilityColumns = a?.destinationColumns
    || Object.keys(a?.traceabilityOverview?.[0]?.destinationBreakdown || {});
  // Small laptops: no per-country columns in the table (client 2026-12-05).
  const traceabilityColumns = compact ? [] : allTraceabilityColumns;
  // Managed category names (super admin > Manage Categories), with the
  // built-in names as a fallback for older backends.
  const categoryLabels = { ...CATEGORY_LABELS, ...(a?.filterOptions?.itemCategoryLabels || {}) };

  // The top bar's box (client 2026-12-10): the AI's reading of the words,
  // matched to the choices this dashboard has.
  useEffect(() => {
    if (!askFilters) return;
    const opts = a?.filterOptions || {};
    const pick = (text, list, labelOf = (x) => x) => {
      const t = String(text || '').trim().toLowerCase();
      if (!t) return '';
      const words = t.replace(/s$/, '');
      return (list || []).find((o) => String(labelOf(o)).toLowerCase() === t || String(o).toLowerCase() === t)
        || (list || []).find((o) => String(labelOf(o)).toLowerCase().includes(words) || words.includes(String(labelOf(o)).toLowerCase().replace(/s$/, '')))
        || '';
    };
    setFilters({
      date_from: askFilters.from || '',
      date_to: askFilters.to || '',
      item_category: pick(askFilters.category, opts.itemCategories, (k) => categoryLabels[k] || k),
      origin_country: pick(askFilters.made_in, opts.originCountries),
      destination_country: pick(askFilters.destination, opts.destinationCountries),
      city: pick(askFilters.city, opts.cities),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askFilters]);
  const appliedCount = activeFilterCount(appliedFilters);
  const fmtDay = (d) => { const x = new Date(`${d}T12:00:00`); return Number.isNaN(x.getTime()) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const askSummary = [
    appliedFilters.item_category ? (categoryLabels[appliedFilters.item_category] || appliedFilters.item_category) : '',
    appliedFilters.origin_country ? `made in ${appliedFilters.origin_country}` : '',
    appliedFilters.destination_country ? `scanned in ${appliedFilters.destination_country}` : '',
    appliedFilters.city || '',
    appliedFilters.date_from && appliedFilters.date_to ? `${fmtDay(appliedFilters.date_from)} – ${fmtDay(appliedFilters.date_to)}` : appliedFilters.date_from ? `from ${fmtDay(appliedFilters.date_from)}` : appliedFilters.date_to ? `until ${fmtDay(appliedFilters.date_to)}` : '',
  ].filter(Boolean).join(' · ');
  useEffect(() => {
    onActiveFilterCountChange?.(appliedCount);
  }, [appliedCount, onActiveFilterCountChange]);

  if (!a) {
    return <Loader label="Loading your figures…" />;
  }

  const t = a.totals || {};
  const applied = appliedCount;
  const last30 = (n) => (n == null ? undefined : `${Number(n).toLocaleString('en-GB')} in the last 30 days`);
  const staffLast30 = (captureStats?.capturesByDay || []).reduce((n, d) => n + (d.count || 0), 0);

  // The client's dashboard (2026-11-24): six figures in a row; scans by
  // category, the 30-day trend and scans by country side by side; the
  // filters; then the traceability table.
  const topStats = isAppUser
    ? [
      { key: 'scans', icon: QrCodeScannerIcon, label: 'My scans', value: t.scans ?? 0, delta: t.deltas?.scans, onClick: onNavigateToScanHistory },
      { key: 'favorites', icon: FavoriteIcon, label: 'Favourites', value: favCount, onClick: onNavigateToFavorites || onNavigateToProducts },
      { key: 'countries', icon: PublicIcon, label: 'Countries', value: t.countries ?? 0 },
    ]
    // Five figures, each role its own (client 2026-12-31: no Data integrity,
    // which showed 100% with nothing checked, and no Scan locations).
    : isWorkingEmployee ? [
      { key: 'mine', icon: FactCheckOutlinedIcon, label: 'My scans', value: captureStats?.total ?? '–', sub: captureStats ? last30(staffLast30) : undefined, onClick: onNavigateToCaptureHistory },
      { key: 'myProducts', icon: Inventory2Icon, label: 'Products I scanned', value: captureStats?.uniqueProducts ?? '–', sub: 'Different products', onClick: onNavigateToCaptureHistory },
      { key: 'myCodes', icon: QrCode2Icon, label: 'Codes I scanned', value: captureStats?.uniqueCodes ?? '–', sub: 'Different codes', onClick: onNavigateToCaptureHistory },
      { key: 'scans', icon: QrCodeScannerIcon, label: 'Consumer scans', value: t.scans ?? 0, sub: last30(t.scansLast30) },
      { key: 'countries', icon: PublicIcon, label: 'Countries', value: t.countries ?? 0, sub: 'Where consumers scanned' },
    ] : [
      // Consumer scans and staff scans, each opening its own page (client
      // 2026-12-16: "Total scans" and "Items scanned" were too alike).
      { key: 'scans', icon: QrCodeScannerIcon, label: 'Consumer scans', value: t.scans ?? 0, sub: last30(t.scansLast30), onClick: onNavigateToScanHistory },
      { key: 'codes', icon: QrCode2Icon, label: 'Codes scanned', value: t.uniqueItems ?? 0, sub: t.codes != null ? `Of ${t.codes.toLocaleString('en-GB')} codes` : undefined, onClick: onNavigateToScanHistory },
      { key: 'staff', icon: FactCheckOutlinedIcon, label: 'Staff scans', value: captureStats?.total ?? '–', sub: captureStats ? last30(staffLast30) : undefined, onClick: onNavigateToCaptureHistory },
      { key: 'countries', icon: PublicIcon, label: 'Countries', value: t.countries ?? 0, sub: 'Where consumers scanned', onClick: onNavigateToScanHistory },
      { key: 'copies', icon: GppMaybeOutlinedIcon, label: 'Suspected copies', value: suspects ? suspects.filter(toCheck).length : '–', sub: 'To check', onClick: onNavigateToSecurity },
    ];

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const sel = (label, k, options, all, render = (x) => x, minWidth = 120) => (
    <TextField select size="small" label={label} value={filters[k]} onChange={set(k)} sx={{ minWidth: compact ? Math.round(minWidth * 0.82) : minWidth, flex: k === 'destination_country' ? 1.45 : 1 }}>
      <MenuItem value="">{all}</MenuItem>
      {options.map((o) => <MenuItem key={o} value={o}>{render(o)}</MenuItem>)}
    </TextField>
  );
  // Hidden until the header's Filters button opens it; everything on one
  // line on wide screens (client request 2026-11-25).
  const filterBar = (
    <Collapse in={filtersOpen} unmountOnExit>
    <Paper sx={{ px: 2, py: 1.5, mb: 1.5, display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: { xs: 'wrap', lg: 'nowrap' }, '& .MuiInputBase-input, & .MuiSelect-select': { fontSize: 14 },
      // The labels inside the boxes (Category, Made in…) a little smaller too,
      // still centred in the box (client 2026-12-05).
      '& .MuiInputLabel-root:not(.MuiInputLabel-shrink)': { fontSize: 14, transform: 'translate(14px, 10px) scale(1)' } }}>
      {/* Slightly smaller type in the boxes, so the line ends inside the card. */}
      <TextField size="small" type="date" label="From" InputLabelProps={{ shrink: true }} value={filters.date_from} onChange={set('date_from')} sx={{ width: compact ? 138 : 150, flexShrink: 0 }} />
      <Typography color="text.secondary">to</Typography>
      <TextField size="small" type="date" label="To" InputLabelProps={{ shrink: true }} value={filters.date_to} onChange={set('date_to')} sx={{ width: compact ? 138 : 150, flexShrink: 0 }} />
      {sel('Category', 'item_category', a.filterOptions?.itemCategories || [], 'All', (k) => categoryLabels[k] || k)}
      {sel('Made in', 'origin_country', a.filterOptions?.originCountries || [], 'All')}
      {sel('Destination country', 'destination_country', a.filterOptions?.destinationCountries || [], 'All', undefined, 175)}
      {sel('City', 'city', a.filterOptions?.cities || [], 'All')}
      {/* Clear filters: an icon at the end of the line (client 2026-12-05). */}
      <Tooltip title="Clear filters">
        <span style={{ flexShrink: 0 }}>
          <IconButton aria-label="Clear filters" onClick={() => setFilters(EMPTY_FILTERS)} disabled={!activeFilterCount(filters)} sx={{ color: 'primary.main' }}>
            <FilterAltOffOutlinedIcon />
          </IconButton>
        </span>
      </Tooltip>
    </Paper>
    </Collapse>
  );

  return (
    <Box sx={{ '& .dash-figures': { opacity: refreshing ? 0.55 : 1, transition: 'opacity 150ms' } }} aria-busy={refreshing}>
      {/* What the top bar's box is showing, with Show all. */}
      {appliedCount > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
          <Typography variant="body2" color="text.secondary" noWrap sx={{ minWidth: 0 }} title={askSummary}>{`Showing ${askSummary}`}</Typography>
          <Button size="small" onClick={() => { setFilters(EMPTY_FILTERS); onClearAsk?.(); }}>Show all</Button>
        </Box>
      )}
      {/* If any card's bottom line would be cut with …, none shows it
          (client 2026-12-09). */}
      <Grid container spacing={2} sx={{ mb: 1.5, ...(hideStatSubs ? { '& .stat-sub': { display: 'none' } } : {}) }} className="dash-figures" ref={statsRef}>
        {topStats.map((c) => (
          <Grid item key={c.key} xs={12} sm={6} md={12 / topStats.length}>
            <Stat {...c} compact={compact} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2} sx={{ mb: 1.5 }} className="dash-figures">
        <Grid item xs={12} md={4}>
          <Section title={isAppUser ? 'My scans by category' : 'Scans by category'} sx={{ minHeight: compact ? 230 : 280 }}>
            <Donut segments={(a.categoryBreakdown || []).filter((x) => x.count > 0)} labels={categoryLabels} compact={compact} />
          </Section>
        </Grid>
        <Grid item xs={12} md={4}>
          <Section title="Scans in the last 30 days" sx={{ minHeight: compact ? 230 : 280 }}>
            <LineChart data={a.scansByDay || []} compact={compact} />
          </Section>
        </Grid>
        <Grid item xs={12} md={4}>
          <Section title="Scans by destination country" sx={{ minHeight: compact ? 230 : 280 }}>
            {/* The three cards are as tall as this one (the row stretches them). */}
            <CountryRows items={a.countryBreakdown || []} compact={compact} limit={isAppUser ? 8 : undefined} />
          </Section>
        </Grid>
      </Grid>

      {/* No filter card (client 2026-12-09). */}

      {!isAppUser && (
        <Paper sx={{ px: 2, py: 1.5 }} className="dash-figures">
          {/* Count and page numbers on the title line, at the right (client 2026-12-04). */}
          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 1, minHeight: 32 }}>
            <Typography variant="subtitle1" component="h2" sx={{ mr: 'auto' }}>Traceability overview</Typography>
            {(a.traceabilityOverview || []).length > TRACE_PAGE && (
              <>
                <Typography variant="body2" color="text.secondary">
                  Showing {(tracePage - 1) * TRACE_PAGE + 1}–{Math.min(tracePage * TRACE_PAGE, a.traceabilityOverview.length)} of {a.traceabilityOverview.length}
                </Typography>
                <Pagination count={Math.ceil(a.traceabilityOverview.length / TRACE_PAGE)} page={tracePage} onChange={(e, p) => setTracePage(p)} color="primary" shape="rounded" size="small" />
              </>
            )}
          </Box>
          <Box sx={{ overflowX: 'auto' }}>
            {/* Tighter cells and narrow country columns, so the table fits the card
                without a sideways scroll bar (client 2026-12-06). */}
            <Table size="small" sx={{ '& th': { fontSize: 13, color: '#5f6b78', bgcolor: '#f6f8fb', whiteSpace: 'nowrap', py: 0.5, lineHeight: 1.3, px: 1 }, '& td': { fontSize: 13.5, py: 0.9, px: 1 }, '& .dest-col': { px: 0.5, minWidth: 34 }, '& th:first-of-type, & td:first-of-type': { pl: 2 } }}>
              <TableHead>
                <TableRow>
                  <TableCell rowSpan={2}>Product</TableCell>
                  <TableCell rowSpan={2}>Category</TableCell>
                  <TableCell rowSpan={2}>SKU / style no.</TableCell>
                  <TableCell rowSpan={2} sx={{ minWidth: 150 }}>Made in</TableCell>
                  <TableCell rowSpan={2} align="center">Items scanned</TableCell>
                  {/* No Stores with scans column (client 2026-12-09). */}
                  {traceabilityColumns.length > 0 && (
                    <TableCell align="center" colSpan={traceabilityColumns.length}>Scans by destination country</TableCell>
                  )}

                </TableRow>
                <TableRow>
                  {traceabilityColumns.map((c) => <TableCell key={c} className="dest-col" align="center" title={c}>{countryCode(c)}</TableCell>)}
                </TableRow>
              </TableHead>
              <TableBody ref={traceBodyRef} sx={{ '& > .MuiTableRow-root': { height: traceRowH } }}>
                {(a.traceabilityOverview || []).slice((tracePage - 1) * TRACE_PAGE, tracePage * TRACE_PAGE).map((row) => {
                  return (
                    // Each row opens the product's journey (client 2026-12-03).
                    <TableRow
                      key={row.productId || `${row.skuStyleNumber || row.originCountry}-${row.itemCategory}`}
                      hover
                      onClick={onOpenProduct && row.productId ? () => onOpenProduct(row.productId) : undefined}
                      onKeyDown={onOpenProduct && row.productId ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenProduct(row.productId); } } : undefined}
                      tabIndex={onOpenProduct && row.productId ? 0 : undefined}
                      role={onOpenProduct && row.productId ? 'link' : undefined}
                      aria-label={onOpenProduct && row.productId ? `Open the journey of ${row.productName || 'this product'}` : undefined}
                      sx={onOpenProduct && row.productId ? { cursor: 'pointer', '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 } } : undefined}
                    >
                      <TableCell sx={{ maxWidth: 220 }}>
                        <Typography noWrap title={row.productName} sx={{ fontSize: 13.5, color: 'inherit' }}>{row.productName || '—'}</Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {/* No icon, the name only (client 2026-12-10). */}
                          {categoryLabels[row.itemCategory] || row.itemCategory}
                        </Box>
                      </TableCell>
                      <TableCell>{row.skuStyleNumber || '—'}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.originCountry || '—'}</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 300 }}>{Number(row.totalScanned || 0).toLocaleString('en-GB')}</TableCell>

                      {traceabilityColumns.map((c) => (
                        <TableCell key={c} className="dest-col" align="center">{Number(row.destinationBreakdown?.[c] || 0).toLocaleString('en-GB')}</TableCell>
                      ))}

                    </TableRow>
                  );
                })}
                {!(a.traceabilityOverview || []).length && (
                  <TableRow>
                    <TableCell colSpan={5 + traceabilityColumns.length}>
                      <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                        No scans yet. Figures will appear here once people scan your product codes.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
        </Paper>
      )}
    </Box>
  );
}
