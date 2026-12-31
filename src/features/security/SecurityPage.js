import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, ButtonBase, Pagination, Stack, Typography } from '@mui/material';
import AskField from '../../components/AskField';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import RefreshIcon from '@mui/icons-material/Refresh';
import GppMaybeOutlinedIcon from '@mui/icons-material/GppMaybeOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import BlockIcon from '@mui/icons-material/Block';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import ReplayIcon from '@mui/icons-material/Replay';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import PublicIcon from '@mui/icons-material/Public';
import PageHeader, { BarTabs } from '../../components/PageHeader';
import Loader from '../../components/Loader';
import TopPager from '../../components/TopPager';
import { getSizedFileUrl, getSecurityInsights, getTraceItem, setItemBlocked } from '../../helper';
import { Timeline } from '../trace/ItemTracePage';
import { Figure, Figures, Pills } from '../rental/rentalUi';
import useSmallLaptop from '../../hooks/useSmallLaptop';
import useFitRows from '../../hooks/useFitRows';
import { fmtDateTime } from '../../utils/euDate';
import { confirmAction, notifyError, notifySuccess } from '../../utils/feedbackBus';

// The period, typed or said in the search-style box (client 2026-12-10):
// "last 2 weeks", "this year", "since March"… The server counts 7–365 days.
const PERIOD_FIELDS = [{ key: 'dates', label: 'Period', type: 'daterange', hint: 'how far back to look' }];
const clampDays = (n) => Math.max(7, Math.min(365, Math.round(n)));
const periodLabel = (d) => (d >= 365 ? 'Last 12 months' : d % 30 === 0 && d >= 60 ? `Last ${d / 30} months` : d % 7 === 0 && d < 60 ? `Last ${d / 7} week${d === 7 ? '' : 's'}` : `Last ${d} days`);
// Without the AI: a number and a unit in the words ("30 days", "3 months").
const daysFromWords = (text) => {
  const t = String(text || '').toLowerCase();
  if (/\ball\b|any ?time|ever\b|everything|no limit/.test(t)) return 0;
  const m = /(\d+)\s*(day|week|month|year)/.exec(t);
  if (m) return clampDays(Number(m[1]) * ({ day: 1, week: 7, month: 30, year: 365 })[m[2]]);
  if (/year|12 months/.test(t)) return 365;
  if (/month/.test(t)) return 30;
  if (/week/.test(t)) return 7;
  return null;
};

const LEVELS = {
  high: { label: 'Likely copy', color: 'error' },
  medium: { label: 'Worth a look', color: 'warning' },
  none: { label: 'No warning signs', color: 'default' },
};

const formatWhen = (d) => {
  if (!d) return '';
  try {
    return fmtDateTime(d);
  } catch (e) {
    return '';
  }
};
const many = (n, one, more) => `${Number(n).toLocaleString('en-GB')} ${n === 1 ? one : more}`;

// A code still to look at: it shows warning signs and nobody marked it yet.
export const toCheck = (row) => row.level !== 'none' && !row.blocked;

// The last answer per period, kept while the admin site is open: going back
// to a page shows the figures at once, then refreshes them quietly.
const insightsCache = new Map();
const loadInsights = async (token, days, more) => {
  const res = await getSecurityInsights(token, days, more);
  if (res.ok) insightsCache.set(JSON.stringify([days, more || {}]), res.data || null);
  return res;
};
const cached = (days, more) => insightsCache.get(JSON.stringify([days, more || {}])) || null;

/** Every code that behaves like a copy, all dates (Traceability's tabs and
 *  the "to check" counts on its product cards). */
export function useSuspects(token, enabled = true) {
  const [data, setData] = useState(() => cached(0));
  const [error, setError] = useState('');
  const load = async () => {
    const res = await loadInsights(token, 0);
    if (res.ok) { setData(res.data || null); setError(''); } else setError(res.message);
  };
  useEffect(() => {
    if (enabled) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, enabled]);
  return { suspects: enabled ? data?.suspects || null : null, error, reload: load };
}

// The Consumer scans figures: scans by country on the left, how much on the
// right. `from`, `to` and `companyId` as the page's filter.
export function ScanFigures({ token, from = '', to = '', companyId = '' }) {
  const more = { consumers: 1, ...(from ? { from } : {}), ...(to ? { to } : {}), ...(companyId ? { company_id: companyId } : {}) };
  const key = JSON.stringify(more);
  const [data, setData] = useState(() => cached(0, more));
  const small = useSmallLaptop();
  useEffect(() => {
    let alive = true;
    const kept = cached(0, more);
    if (kept) setData(kept);
    loadInsights(token, 0, more).then((res) => { if (alive && res.ok) setData(res.data || null); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, key]);
  if (!data?.totals) return null;
  const { totals } = data;
  const countries = [...(data.countries || [])].sort((a, b) => b.count - a.count);
  const TOP = small ? 4 : 5;
  return (
    <Box sx={{ display: 'grid', gap: 2, alignItems: 'stretch', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(0, 1.5fr)', lg: '1fr 1fr' } }}>
      <Section title="Scans by country" description={countries.length > TOP ? `The ${TOP} countries with the most scans.` : undefined}>
        <Bars rows={countries.slice(0, TOP).map((c) => ({ label: c.country, value: c.count }))} unit="scans" unitOne="scan" emptyText="No scans with a known place." />
      </Section>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: '1fr 1fr', gridAutoRows: '1fr' }}>
        <Figure Icon={QrCodeScannerIcon} value={totals.scans.toLocaleString('en-GB')} label="Scans" sub="By consumers and visitors" />
        <Figure Icon={QrCode2Icon} value={totals.itemsScanned.toLocaleString('en-GB')} label="Codes scanned" sub="At least once" />
        <Figure Icon={ReplayIcon} value={totals.repeatItems.toLocaleString('en-GB')} label="Scanned more than once" sub={totals.repeatItems === 1 ? 'Code' : 'Codes'} />
        <Figure Icon={PublicIcon} value={countries.length.toLocaleString('en-GB')} label="Countries" sub="With a scan" />
      </Box>
    </Box>
  );
}

// Horizontal bars: [{ label, value }]. The longest bar fills the row.
function Bars({ rows, unit, unitOne = unit, color = '#2f80c8', emptyText }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.some((r) => r.value > 0)) return <Typography color="text.secondary">{emptyText}</Typography>;
  return (
    <Stack spacing={0.75}>
      {rows.map((r) => (
        <Box key={r.label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Typography variant="body2" sx={{ width: 104, flexShrink: 0 }} noWrap title={r.label}>{r.label}</Typography>
          <Box sx={{ flex: 1, height: 14, bgcolor: '#eef1f6', borderRadius: 1, overflow: 'hidden' }}>
            <Box sx={{ width: `${(r.value / max) * 100}%`, height: '100%', bgcolor: color, borderRadius: 1, minWidth: r.value ? 4 : 0 }} />
          </Box>
          <Typography variant="body2" sx={{ width: 90, flexShrink: 0, textAlign: 'right', fontWeight: 300 }}>
            {r.value.toLocaleString('en-GB')} {r.value === 1 ? unitOne : unit}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
}


// How sure, as a small label in dark blue, gray or white only (client
// 2026-12-03: no red, orange or green): likely copy = solid dark blue,
// worth a look = dark blue outline, none = gray.
const TONE = {
  high: { bg: '#1b4f72', fg: '#ffffff', border: '#1b4f72' },
  medium: { bg: '#ffffff', fg: '#1b4f72', border: '#1b4f72' },
  none: { bg: '#eef1f5', fg: '#5f6b78', border: '#eef1f5' },
};

const Level = ({ row }) => {
  const level = LEVELS[row.level] || LEVELS.none;
  const tone = TONE[row.level] || TONE.none;
  return (
    <>
      {!(row.blocked && level === LEVELS.none) && <Box component="span" sx={{ px: 1, py: 0.25, borderRadius: 10, fontSize: 12, bgcolor: tone.bg, color: tone.fg, border: `1px solid ${tone.border}`, whiteSpace: 'nowrap' }}>{level.label}</Box>}
      {row.blocked && (
        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.25, borderRadius: 10, fontSize: 12, bgcolor: '#1c2430', color: '#ffffff', border: '1px solid #1c2430', whiteSpace: 'nowrap' }}>
          <BlockIcon sx={{ fontSize: 14 }} />Marked as copy
        </Box>
      )}
    </>
  );
};

// What we know of a code, on one line.
const factsOf = (row, last = true) => [
  many(row.scans, 'scan', 'scans'),
  row.countries.length ? many(row.countries.length, 'country', 'countries') : '',
  last && row.lastScan ? `last ${formatWhen(row.lastScan)}` : '',
].filter(Boolean).join(', ');

// One code in the list: its product, how sure we are, why, and the facts.
function SuspectRow({ row, onOpen }) {
  const why = row.reasons[0] || (row.blocked ? 'Marked as a copy by the company.' : '');
  return (
    <ButtonBase onClick={onOpen} sx={{ display: 'flex', width: '100%', gap: 1.75, alignItems: 'center', justifyContent: 'flex-start', textAlign: 'left', height: ROW_H, px: 2.5, boxSizing: 'border-box', '& + &': { borderTop: '1px solid #edf0f4' }, '&:hover': { bgcolor: '#f3f7fc' }, '&:focus-visible': { outline: '2px solid #1b4f72', outlineOffset: -2 } }}>
      <Box component="img" alt="" src={row.productImage ? getSizedFileUrl(row.productImage, 160) : undefined}
        sx={{ width: 50, height: 50, borderRadius: '12px', objectFit: 'cover', bgcolor: '#eef1f6', flexShrink: 0, visibility: row.productImage ? 'visible' : 'hidden' }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: 15.5, fontWeight: 400, lineHeight: 1.35, color: '#1c2430', minWidth: 0 }}>{`${row.productName}, code #${row.qrcodeId}`}</Typography>
          <Level row={row} />
        </Box>
        {!!why && <Typography noWrap title={why} sx={{ fontSize: 14.5, fontWeight: 300, lineHeight: 1.4, color: '#1c2430' }}>{why}</Typography>}
        <Typography noWrap sx={{ fontSize: 13.5, fontWeight: 300, lineHeight: 1.4, color: 'text.secondary' }}>{factsOf(row)}</Typography>
      </Box>
      <ChevronRightIcon sx={{ color: '#1b4f72', flexShrink: 0 }} />
    </ButtonBase>
  );
}
const ROW_H = 78;

/** Marks a code as a suspected copy, or takes the warning off again, after
 *  asking. Returns true when it was changed. */
async function changeMark(token, row) {
  const blocking = !row.blocked;
  const sure = await confirmAction(blocking
    ? {
        title: 'Mark this code as a suspected copy?',
        message: `Everyone who scans code #${row.qrcodeId} of “${row.productName}” will see a warning that it may be a copy. The genuine item carries the same code, so its owner sees the warning too. You can undo this at any time.`,
        confirmText: 'Mark as suspected copy',
        danger: true,
      }
    : {
        title: 'Remove the warning?',
        message: `Code #${row.qrcodeId} of “${row.productName}” will show as authenticated again.`,
        confirmText: 'Remove warning',
      });
  if (!sure) return false;
  const res = await setItemBlocked(token, row.productId, row.qrcodeId, blocking, blocking ? row.reasons.join(' ') : '');
  if (!res.ok) { notifyError(res.message); return false; }
  notifySuccess(blocking ? 'The code is marked. Consumers who scan it now see a warning.' : 'The warning has been removed.');
  return true;
}

// One code: why it was flagged, where and when it was scanned, and marking it.
function CodeDetail({ row, token, canBlock, onChanged }) {
  const [log, setLog] = useState(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  // As many scans as the window holds, a page at a time.
  const [logRef, logFit] = useFitRows(53, 0, canBlock ? 130 : 48, 2);
  const LOG_PAGE = Math.min(8, logFit);
  useEffect(() => {
    let alive = true;
    setLog(null);
    setPage(1);
    getTraceItem(token, row.productId, row.qrcodeId).then((res) => { if (alive) setLog(res.ok ? (res.data?.timeline || []) : []); });
    return () => { alive = false; };
  }, [row.productId, row.qrcodeId, token]);
  const shown = (log || []).slice((page - 1) * LOG_PAGE, page * LOG_PAGE);
  return (
    <Box sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, px: { xs: 2, md: 3 }, py: 2.25, minWidth: 0 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
        <Typography component="h2" sx={{ fontSize: 24, fontWeight: 300, color: '#1c1c1e', lineHeight: 1.25 }}>{`Code #${row.qrcodeId}`}</Typography>
        <Level row={row} />
        <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto' }}>{factsOf(row)}</Typography>
      </Box>
      {!!row.pmcCode && <Typography variant="body2" color="text.secondary">{`Product master code ${row.pmcCode}`}</Typography>}
      {row.reasons.length > 0 && (
        <Box sx={{ px: 2, py: 1.25, borderRadius: '18px', bgcolor: '#f1f6fb', mt: 1.5 }}>
          <Typography sx={{ fontSize: 15.5, fontWeight: 400, color: '#1c1c1e' }}>Why we flagged it</Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5, fontSize: 15, fontWeight: 300, lineHeight: 1.55, color: '#1c2430' }}>
            {row.reasons.map((reason) => <li key={reason}>{reason}</li>)}
          </Box>
        </Box>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mt: 2, mb: 1, minHeight: 32 }}>
        <Typography component="h3" sx={{ fontSize: 18, fontWeight: 300, color: '#1c1c1e', mr: 'auto' }}>Where and when it was scanned</Typography>
        {!!log && log.length > LOG_PAGE && (
          <TopPager page={page} pageSize={LOG_PAGE} total={log.length} onChange={setPage} noun="entries" sx={{ mb: 0 }} />
        )}
      </Box>
      {log === null ? <Loader label="Loading the scans…" /> : <Box ref={logRef}><Timeline events={shown} emptyText="Nothing is recorded for this code yet." /></Box>}
      {canBlock && (
        <Box sx={{ borderTop: '1px solid #e3e8ee', mt: 1, pt: 1.75, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="body2" color="text.secondary" sx={{ flex: '1 1 300px' }}>
            {row.blocked
              ? 'Everyone who scans this code sees a warning that it may be a copy.'
              : 'If you mark it, everyone who scans this code sees a warning, including the owner of the genuine piece. You can undo this at any time.'}
          </Typography>
          <Button variant={row.blocked ? 'outlined' : 'contained'} disabled={busy} startIcon={<GppMaybeOutlinedIcon />} sx={{ height: 44 }}
            onClick={async () => { setBusy(true); const changed = await changeMark(token, row); if (changed) await onChanged(); setBusy(false); }}>
            {row.blocked ? 'Remove warning' : 'Mark as suspected copy'}
          </Button>
        </Box>
      )}
    </Box>
  );
}

/** Suspected copies of one product (Traceability › a product): its codes on
 *  the left, the chosen one on the right. */
export function ProductCopies({ token, rows, totalCodes, canBlock, chosen, onChoose, onChanged }) {
  const row = rows.find((r) => String(r.qrcodeId) === String(chosen)) || rows[0];
  const [page, setPage] = useState(() => Math.floor(Math.max(0, rows.indexOf(row)) / CODES_PAGE) + 1);
  if (!row) {
    return (
      <Box sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <VerifiedUserOutlinedIcon sx={{ fontSize: 34, color: '#1b4f72' }} />
        <Box>
          <Typography component="h2" sx={{ fontSize: 20, fontWeight: 300, color: '#1c1c1e' }}>No suspected copies</Typography>
          <Typography variant="body2" color="text.secondary">None of this product’s codes shows warning signs. If one does, it appears here.</Typography>
        </Box>
      </Box>
    );
  }
  const rest = Math.max(0, (Number(totalCodes) || 0) - rows.length);
  return (
    <Box sx={{ display: 'grid', gap: 2.5, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(260px, 1fr) minmax(0, 2.6fr)' } }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h2" sx={{ fontSize: 20, fontWeight: 300, color: '#1c1c1e' }}>Codes to look at</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
          {rest ? `The other ${many(rest, 'code shows', 'codes show')} no warning signs.` : 'Choose a code to see why it is here.'}
        </Typography>
        <Stack spacing={1.25}>
          {rows.slice((page - 1) * CODES_PAGE, page * CODES_PAGE).map((r) => {
            const on = r === row;
            return (
              <ButtonBase key={r.qrcodeId} aria-pressed={on} onClick={() => onChoose(r.qrcodeId)}
                sx={{ display: 'block', width: '100%', textAlign: 'left', bgcolor: '#fff', border: '2px solid', borderColor: on ? '#1b4f72' : 'transparent', borderRadius: '24px', boxShadow: 1, px: 2, py: 1.25, '&:hover': { borderColor: '#1b4f72' }, '&:focus-visible': { outline: '2px solid #1b4f72', outlineOffset: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                  <Typography sx={{ fontSize: 16.5, fontWeight: 400, color: '#1c1c1e' }}>{`Code #${r.qrcodeId}`}</Typography>
                  <Level row={r} />
                </Box>
                <Typography variant="body2" color="text.secondary">{factsOf(r, false)}</Typography>
              </ButtonBase>
            );
          })}
        </Stack>
        {rows.length > CODES_PAGE && (
          <Pagination count={Math.ceil(rows.length / CODES_PAGE)} page={page} onChange={(e, p) => setPage(p)} color="primary" shape="rounded" size="small" sx={{ mt: 1.5 }} />
        )}
      </Box>
      <CodeDetail row={row} token={token} canBlock={canBlock} onChanged={onChanged} />
    </Box>
  );
}
const CODES_PAGE = 5;

// `action` (e.g. the pager) sits at the right of the description line.
const Section = ({ title, description, action, children }) => (
  <Box sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, px: 2, py: 1.5 }}>
    <Typography variant="h6" component="h2" sx={{ mb: description ? 0.25 : 1 }}>{title}</Typography>
    {(description || action) && (
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, mb: 1 }}>
        {description && <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto' }}>{description}</Typography>}
        {action}
      </Box>
    )}
    {children}
  </Box>
);

// Security: how often each label is scanned, where, and which labels behave
// like copies. A genuine label is on one item; a copied one turns up in
// places the item could not have reached in time. The brand decides what to
// do with a flagged label — blocking it warns every consumer who scans it.
export default function SecurityPage({ token, onOpenProducts, onOpenCode, reopenKey, onReopened }) {
  // All scans until a period is asked for (client 2026-12-10).
  const [days, setDays] = useState(0);
  const [periodText, setPeriodText] = useState('');
  const [data, setData] = useState(() => cached(0));
  // Loading only shows when there is nothing to show yet (first visit).
  const [loading, setLoading] = useState(!cached(0));
  const [error, setError] = useState('');
  const [show, setShow] = useState('all');
  const [page, setPage] = useState(1);
  const [listRef, fitRows] = useFitRows(ROW_H, 0, 30, 3);
  useEffect(() => { setPage(1); }, [days, show]);
  const suspects = useMemo(() => data?.suspects || [], [data]);
  const kinds = {
    all: suspects,
    high: suspects.filter((r) => r.level === 'high' && !r.blocked),
    medium: suspects.filter((r) => r.level === 'medium' && !r.blocked),
    blocked: suspects.filter((r) => r.blocked),
  };
  const rows = kinds[show];
  // Back from a code: the list on the page it was on.
  useEffect(() => {
    if (!reopenKey || !data?.suspects) return;
    const at = data.suspects.findIndex((r) => `${r.productId}:${r.qrcodeId}` === reopenKey);
    if (at >= 0) setPage(Math.floor(at / fitRows) + 1);
    if (onReopened) onReopened();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reopenKey, data]);

  const load = async (period = days) => {
    if (!cached(period)) setLoading(true);
    else setData(cached(period));
    setError('');
    const res = await loadInsights(token, period);
    setLoading(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setData(res.data);
  };

  useEffect(() => {
    load(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, token]);

  const totals = data?.totals;

  return (
    <Box>
      <PageHeader
        title="Traceability"
        description="Codes that behave like copies, and how often your codes are scanned."
        actions={(
          <>
            <AskField
              value={periodText}
              onChange={setPeriodText}
              placeholder='e.g. "last 30 days"'
              ariaLabel="Period"
              filterFields={PERIOD_FIELDS}
              onFilters={(r, words) => {
                let next = null;
                if (r && r.from) {
                  const from = new Date(r.from);
                  if (!Number.isNaN(from.getTime())) next = clampDays((Date.now() - from.getTime()) / 86400000);
                }
                const said = daysFromWords(words);
                if (said === 0) next = 0;
                if (next == null) next = said;
                if (next == null) { notifyError('Please give a period, for example “last 30 days” or “last 6 months”.'); return; }
                setDays(next);
                setPeriodText(next ? periodLabel(next) : 'All time');
              }}
            />
          </>
        )}
        moreActions={[{ label: 'Reload', icon: RefreshIcon, onClick: () => load(days) }]}
      />
      <BarTabs value="copies" onChange={(v) => { if (v === 'products') onOpenProducts(); }} label="Traceability" tabs={[['products', 'Products'], ['copies', 'Suspected copies', kinds.high.length + kinds.medium.length]]} />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading && <Loader label="Checking your codes…" />}

      {!loading && data && (
        <Stack spacing={2.5}>
          <Figures>
            <Figure Icon={GppMaybeOutlinedIcon} label="Likely copies" value={kinds.high.length} sub="Please check first" onClick={kinds.high.length ? () => setShow(show === 'high' ? 'all' : 'high') : undefined} on={show === 'high'} />
            <Figure Icon={VisibilityOutlinedIcon} label="Worth a look" value={kinds.medium.length} sub="Unusual scans" onClick={kinds.medium.length ? () => setShow(show === 'medium' ? 'all' : 'medium') : undefined} on={show === 'medium'} />
            <Figure Icon={BlockIcon} label="Marked as copies" value={kinds.blocked.length} sub="Consumers see a warning" onClick={kinds.blocked.length ? () => setShow(show === 'blocked' ? 'all' : 'blocked') : undefined} on={show === 'blocked'} />
            <Figure Icon={VerifiedUserOutlinedIcon} label="Security checks passed" value={totals.securityVerified.toLocaleString('en-GB')} sub={totals.securityFailed ? `${totals.securityFailed.toLocaleString('en-GB')} failed` : 'None failed'} />
          </Figures>
          <Box sx={{ display: 'grid', gap: 2.5, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 2fr) minmax(300px, 1fr)' } }}>
            <Box sx={{ minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 1.5 }}>
                <Pills value={show} onChange={setShow} items={[['all', 'All'], ['high', 'Likely copies'], ['medium', 'Worth a look'], ['blocked', 'Marked as copies']]} />
                <TopPager page={page} pageSize={fitRows} total={rows.length} onChange={setPage} noun="codes" sx={{ mb: 0, ml: 'auto' }} />
              </Box>
              <Box ref={listRef} sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, overflow: 'hidden' }}>
                {rows.length === 0 ? (
                  <Typography sx={{ px: 2.5, py: 2, color: 'text.secondary' }}>{show === 'all' ? 'No code shows warning signs. If one does, it appears here.' : 'No codes of this kind.'}</Typography>
                ) : rows.slice((page - 1) * fitRows, page * fitRows).map((row) => (
                  <SuspectRow key={`${row.productId}:${row.qrcodeId}`} row={row} onOpen={() => onOpenCode(row)} />
                ))}
              </Box>
            </Box>
            <Section title="How often each code was scanned" description="Most codes are scanned a few times. Many scans of one code can mean it was copied.">
              <Bars
                rows={data.repeatHistogram.map((b) => ({ label: `${b.label.replace('-', '–')} ${b.label === '1' ? 'scan' : 'scans'}`, value: b.items }))}
                unit="codes"
                unitOne="code"
                emptyText="No scans in this period."
              />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, pt: 1.25, borderTop: '1px solid #e3e8ee' }}>
                We compare the places, times and security checks of every scan. A place can be wrong, for example with a VPN, so please check before you mark a code.
              </Typography>
            </Section>
          </Box>
        </Stack>
      )}
    </Box>
  );
}
