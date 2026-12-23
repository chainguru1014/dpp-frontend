import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Pagination, Stack, Typography } from '@mui/material';
import AskField from '../../components/AskField';
import CloseIcon from '@mui/icons-material/Close';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import ScheduleIcon from '@mui/icons-material/Schedule';
import RefreshIcon from '@mui/icons-material/Refresh';
import GppMaybeIcon from '@mui/icons-material/GppMaybe';
import BlockIcon from '@mui/icons-material/Block';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import ReplayIcon from '@mui/icons-material/Replay';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import PublicIcon from '@mui/icons-material/Public';
import PageHeader from '../../components/PageHeader';
import Loader from '../../components/Loader';
import { getSizedFileUrl, getSecurityInsights, getTraceItem, setItemBlocked } from '../../helper';
import { Timeline } from '../trace/ItemTracePage';
import useSmallLaptop from '../../hooks/useSmallLaptop';
import { confirmAction, notifyError, notifySuccess } from '../../utils/feedbackBus';

// The period, typed or said in the search-style box (client 2026-12-10):
// "last 2 weeks", "this year", "since March"… The server counts 7–365 days.
const PERIOD_FIELDS = [{ key: 'dates', label: 'Period', type: 'daterange', hint: 'how far back to look' }];
const clampDays = (n) => Math.max(7, Math.min(365, Math.round(n)));
const periodLabel = (d) => (d >= 365 ? 'Last 12 months' : d % 30 === 0 && d >= 60 ? `Last ${d / 30} months` : d % 7 === 0 && d < 60 ? `Last ${d / 7} week${d === 7 ? '' : 's'}` : `Last ${d} days`);
// Without the AI: a number and a unit in the words ("30 days", "3 months").
const daysFromWords = (text) => {
  const t = String(text || '').toLowerCase();
  if (/all|any ?time|ever|everything|no limit/.test(t)) return 0;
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
    return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
};

// A figure card as on Scan records (client 2026-12-03): the number large
// and centred, its name under it.
// eslint-disable-next-line no-unused-vars
function Kpi({ icon, label, value, sub, color = 'primary.main' }) {
  return (
    <Box sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, px: 2, py: 1.5, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', minWidth: 0, height: '100%' }}>
      <Typography component="p" sx={{ fontSize: '1.8rem', lineHeight: 1.2, color }}>{value}</Typography>
      <Typography color="text.secondary" noWrap sx={{ maxWidth: '100%' }} title={sub ? `${label} · ${sub}` : label}>
        {label}{sub ? ` · ${sub}` : ''}
      </Typography>
    </Box>
  );
}

// The figures above each Scans & Security tab, each tab its own
// (2026-11-26: they used to be the same on both):
//  - All scans ('scans'): how much and where — total scans, codes scanned,
//    codes scanned more than once, countries; then scans by country.
//  - Suspected copies ('security'): likely copies, worth a look, marked as
//    copies, Security QR checks; then how many times each code was scanned
//    (a long tail is the copy signal).
export function SecurityFigures({ totals, data, view = 'security' }) {
  // Small laptops: the top four countries (client 2026-12-05).
  const TOP = useSmallLaptop() ? 4 : 6;
  if (!totals) return null;
  // The chart on the left, the four figures as a 2 x 2 block on its right,
  // as on Scan records (client 2026-12-03).
  const wrap = { display: 'grid', gap: 2, alignItems: 'stretch', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } };
  const grid = { display: 'grid', gap: 2, gridTemplateColumns: '1fr 1fr', gridAutoRows: '1fr' };
  const countries = data?.countries || [];
  if (view === 'scans') {
    return (
      <Box sx={wrap}>
        {data && (
          // The six countries with the most scans (client 2026-12-03).
          <Section title="Scans by country" description={countries.length > TOP ? `The top ${TOP} of ${countries.length} countries.` : undefined}>
            <Bars rows={[...countries].sort((a, b) => b.count - a.count).slice(0, TOP).map((c) => ({ label: c.country, value: c.count }))} unit="scans" unitOne="scan" color="#1b4f72" emptyText="No located scans in this period." />
          </Section>
        )}
        <Box sx={grid}>
          <Kpi icon={QrCodeScannerIcon} value={totals.scans.toLocaleString('en-GB')} label="Scans" />
          <Kpi icon={QrCodeScannerIcon} value={totals.itemsScanned.toLocaleString('en-GB')} label="Codes scanned" />
          <Kpi icon={ReplayIcon} value={totals.repeatItems.toLocaleString('en-GB')} label="Scanned more than once" />
          <Kpi icon={PublicIcon} value={countries.length.toLocaleString('en-GB')} label={countries.length === 1 ? 'Country' : 'Countries'} />
        </Box>
      </Box>
    );
  }
  return (
    <Box sx={wrap}>
      {data && (
        <Section title="How many times each code was scanned" description="Codes scanned many times, or in many places, are worth a look.">
          <Bars
            rows={data.repeatHistogram.map((b) => ({ label: `${b.label} ${b.label === '1' ? 'scan' : 'scans'}`, value: b.items }))}
            unit="codes"
            unitOne="code"
            emptyText="No scans in this period."
          />
        </Section>
      )}
      <Box sx={grid}>
        <Kpi icon={GppMaybeIcon} value={totals.highRisk.toLocaleString('en-GB')} label={totals.highRisk === 1 ? 'Likely copy' : 'Likely copies'} color="primary.main" />
        <Kpi icon={GppMaybeIcon} value={totals.mediumRisk.toLocaleString('en-GB')} label="Worth a look" color="primary.main" />
        <Kpi icon={BlockIcon} value={totals.blocked.toLocaleString('en-GB')} label={`Marked as ${totals.blocked === 1 ? 'a copy' : 'copies'}`} color="text.secondary" />
        <Kpi icon={VerifiedUserIcon} value={totals.securityVerified.toLocaleString('en-GB')} label="Security QR passed" sub={totals.securityFailed ? `${totals.securityFailed} failed` : undefined} color="primary.main" />
      </Box>
    </Box>
  );
}

// The last answer per period, kept while the admin site is open: switching
// between the All scans and Suspected copies tabs shows the figures at once
// (only the tab's own content loads), then refreshes them quietly.
const insightsCache = new Map();
const loadInsights = async (token, days) => {
  const res = await getSecurityInsights(token, days);
  if (res.ok) insightsCache.set(days, res.data || null);
  return res;
};

// The same figures, loaded on their own (All scans tab: last 90 days).
export function SecurityFiguresLive({ token, days = 90 }) {
  const [data, setData] = useState(() => insightsCache.get(days) || null);
  useEffect(() => {
    let alive = true;
    loadInsights(token, days).then((res) => { if (alive && res.ok) setData(res.data || null); });
    return () => { alive = false; };
  }, [token, days]);
  return <SecurityFigures totals={data?.totals} data={data} view="scans" />;
}

// Horizontal bars: [{ label, value }]. The longest bar fills the row.
function Bars({ rows, unit, unitOne = unit, color = '#2f80c8', emptyText }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.some((r) => r.value > 0)) return <Typography color="text.secondary">{emptyText}</Typography>;
  return (
    <Stack spacing={0.75}>
      {rows.map((r) => (
        <Box key={r.label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Typography variant="body2" sx={{ width: 120, flexShrink: 0 }} noWrap title={r.label}>{r.label}</Typography>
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

// Codes to check, four a page, so the page needs no scrolling (client 2026-12-03).
// Codes to check per page: 4, small laptops 2 (client 2026-12-05).
const SUSPECT_PAGE_WIDE = 4;
// The activity in a code's detail window, a page at a time.
const LOG_PAGE = 5;

// How sure, as a small label in dark blue, gray or white only (client
// 2026-12-03: no red, orange or green): likely copy = solid dark blue,
// worth a look = dark blue outline, none = gray.
const TONE = {
  high: { bg: '#1b4f72', fg: '#ffffff', border: '#1b4f72' },
  medium: { bg: '#ffffff', fg: '#1b4f72', border: '#1b4f72' },
  none: { bg: '#eef1f5', fg: '#5f6b78', border: '#eef1f5' },
};

const Fact = ({ icon: Icon, children }) => (
  <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: 'text.secondary', fontSize: 13.5 }}>
    <Icon sx={{ fontSize: 16 }} />{children}
  </Box>
);

const Level = ({ row }) => {
  const level = LEVELS[row.level] || LEVELS.none;
  const tone = TONE[row.level] || TONE.none;
  return (
    <>
      <Box component="span" sx={{ px: 1, py: 0.25, borderRadius: 10, fontSize: 12, bgcolor: tone.bg, color: tone.fg, border: `1px solid ${tone.border}`, whiteSpace: 'nowrap' }}>{level.label}</Box>
      {row.blocked && (
        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.25, borderRadius: 10, fontSize: 12, bgcolor: '#1c2430', color: '#ffffff', border: '1px solid #1c2430', whiteSpace: 'nowrap' }}>
          <BlockIcon sx={{ fontSize: 14 }} />Marked as copy
        </Box>
      )}
    </>
  );
};

// One code to check, kept simple (client 2026-12-03): the picture, the
// product and how sure we are, one line of facts, and See details.
function SuspectRow({ row, onDetails }) {
  const facts = [
    `Code #${row.qrcodeId}`,
    `${row.scans.toLocaleString('en-GB')} ${row.scans === 1 ? 'scan' : 'scans'}`,
    row.countries.length ? `${row.countries.length} ${row.countries.length === 1 ? 'country' : 'countries'}` : '',
    row.lastScan ? `last ${formatWhen(row.lastScan)}` : '',
  ].filter(Boolean).join(' · ');
  return (
    // The whole row opens the details (client 2026-12-10).
    <Box role="button" tabIndex={0} onClick={onDetails} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDetails(); } }}
      sx={{ display: 'flex', gap: 1.5, alignItems: 'center', bgcolor: '#fff', border: '1px solid', borderColor: '#e3e8ee', borderRadius: '24px', px: 1.75, py: 1, cursor: 'pointer', '&:hover': { borderColor: '#9fb6cf', boxShadow: '0 4px 14px rgba(31,51,97,0.08)' }, '&:focus-visible': { outline: '2px solid #1b4f72', outlineOffset: 2 } }}>
      <Box
        component="img"
        alt=""
        src={row.productImage ? getSizedFileUrl(row.productImage, 160) : undefined}
        sx={{ width: 44, height: 44, borderRadius: 1.5, objectFit: 'cover', bgcolor: '#eef1f6', flexShrink: 0, visibility: row.productImage ? 'visible' : 'hidden' }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: 15.5, lineHeight: 1.3, color: '#1c2430', minWidth: 0 }}>{row.productName}</Typography>
          <Level row={row} />
        </Box>
        <Typography noWrap sx={{ fontSize: 13.5, color: 'text.secondary', mt: 0.25 }} title={row.reasons[0] || ''}>{facts}</Typography>
      </Box>
      <Button variant="outlined" endIcon={<ChevronRightIcon />} onClick={(e) => { e.stopPropagation(); onDetails(); }} sx={{ flexShrink: 0 }}>See details</Button>
    </Box>
  );
}

// A code's details in a window: what we know, why it was flagged, what to
// do, and everything that happened to it (the activity log).
function SuspectDialog({ row, token, canBlock, busy, onToggle, onClose, onOpenItem }) {
  const [log, setLog] = useState(null);
  const [logPage, setLogPage] = useState(1);
  useEffect(() => {
    if (!row) return undefined;
    let alive = true;
    setLog(null);
    setLogPage(1);
    getTraceItem(token, row.productId, row.qrcodeId).then((res) => {
      if (alive) setLog(res.ok ? (res.data?.timeline || []) : []);
    });
    return () => { alive = false; };
  }, [row?.productId, row?.qrcodeId, token]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!row) return null;
  const pages = log ? Math.max(1, Math.ceil(log.length / LOG_PAGE)) : 1;
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
        <Box component="img" alt="" src={row.productImage ? getSizedFileUrl(row.productImage, 160) : undefined}
          sx={{ width: 52, height: 52, borderRadius: 2, objectFit: 'cover', bgcolor: '#eef1f6', flexShrink: 0, visibility: row.productImage ? 'visible' : 'hidden' }} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography component="span" sx={{ fontSize: 20, color: '#16324a' }}>{row.productName}</Typography>
            <Level row={row} />
          </Box>
          <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block' }}>
            Code #{row.qrcodeId}{row.pmcCode ? ` · PMC ${row.pmcCode}` : ''}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close" size="small" sx={{ bgcolor: 'rgba(0,0,0,0.05)', alignSelf: 'flex-start' }}><CloseIcon fontSize="small" /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ pt: '8px !important' }}>
        <Box sx={{ display: 'flex', gap: 2.5, flexWrap: 'wrap', mb: 1.5 }}>
          <Fact icon={QrCodeScannerIcon}>{row.scans.toLocaleString('en-GB')} {row.scans === 1 ? 'scan' : 'scans'}</Fact>
          {row.countries.length > 0 && <Fact icon={PlaceOutlinedIcon}>{row.countries.join(', ')}</Fact>}
          {row.lastScan && <Fact icon={ScheduleIcon}>Last scanned {formatWhen(row.lastScan)}</Fact>}
        </Box>
        {row.reasons.length > 0 && (
          <Box sx={{ px: 1.5, py: 1, borderRadius: 2, bgcolor: '#f6f8fb', mb: 2 }}>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Why it was flagged</Typography>
            {row.reasons.map((reason, i) => (
              <Typography key={i} sx={{ fontSize: 14, lineHeight: 1.5, color: '#1c2430' }}>{reason}</Typography>
            ))}
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.5 }}>
              Places come from the scanner’s GPS or internet address, which can be wrong (for example with a VPN).
            </Typography>
          </Box>
        )}
        <Typography sx={{ fontSize: 17, color: '#16324a', mb: 1 }}>Activity</Typography>
        {log === null ? <Loader label="Loading the activity…" /> : (
          <>
            <Timeline events={log.slice((logPage - 1) * LOG_PAGE, logPage * LOG_PAGE)} emptyText="Nothing recorded for this code yet." />
            {log.length > LOG_PAGE && (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1.5 }}>
                <Typography variant="body2" color="text.secondary">Showing {(logPage - 1) * LOG_PAGE + 1}–{Math.min(logPage * LOG_PAGE, log.length)} of {log.length}</Typography>
                <Pagination count={pages} page={logPage} onChange={(e, p) => setLogPage(p)} color="primary" shape="rounded" size="small" />
              </Box>
            )}
          </>
        )}
      </DialogContent>
      {(canBlock || onOpenItem) && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, px: 3, pb: 2.5 }}>
          {onOpenItem && <Button onClick={() => { onClose(); onOpenItem(row); }} sx={{ mr: 'auto' }}>Open in Product analysis</Button>}
          {canBlock && (
          <Button
            variant={row.blocked ? 'outlined' : 'contained'}
            color={row.blocked ? 'primary' : 'error'}
            disabled={busy}
            onClick={onToggle}
            sx={{ height: 44 }}
          >
            {row.blocked ? 'Remove warning' : 'Mark as suspected copy'}
          </Button>
          )}
        </Box>
      )}
    </Dialog>
  );
}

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
export default function SecurityPage({ token, canBlock, onOpenItem, reopenKey, onReopened }) {
  const SUSPECT_PAGE = useSmallLaptop() ? 2 : SUSPECT_PAGE_WIDE;
  // All scans until a period is asked for (client 2026-12-10).
  const [days, setDays] = useState(0);
  const [periodText, setPeriodText] = useState('');
  const [data, setData] = useState(() => insightsCache.get(90) || null);
  // Loading only shows when there is nothing to show yet (first visit).
  const [loading, setLoading] = useState(!insightsCache.get(90));
  const [error, setError] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [days]);
  // The code whose details are open (its row is read fresh from the data,
  // so marking it updates the window).
  const [detailKey, setDetailKey] = useState('');
  // Back from Product analysis: the same code's window opens again, on its
  // page of the list (client 2026-12-10).
  useEffect(() => {
    if (!reopenKey || !data?.suspects) return;
    const at = data.suspects.findIndex((r) => `${r.productId}:${r.qrcodeId}` === reopenKey);
    if (at >= 0) setPage(Math.floor(at / SUSPECT_PAGE) + 1);
    setDetailKey(reopenKey);
    if (onReopened) onReopened();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reopenKey, data]);
  const detailRow = (data?.suspects || []).find((r) => `${r.productId}:${r.qrcodeId}` === detailKey) || null;

  const load = async (period = days) => {
    if (!insightsCache.get(period)) setLoading(true);
    else setData(insightsCache.get(period));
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

  const toggleBlocked = async (row) => {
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
    if (!sure) return;
    const key = `${row.productId}:${row.qrcodeId}`;
    setBusyKey(key);
    const res = await setItemBlocked(token, row.productId, row.qrcodeId, blocking, blocking ? row.reasons.join(' ') : '');
    setBusyKey('');
    if (!res.ok) {
      notifyError(res.message);
      return;
    }
    // Done: the code's window closes by itself (client 2026-12-10).
    setDetailKey('');
    notifySuccess(blocking ? 'The code is marked. Consumers who scan it now see a warning.' : 'The warning has been removed.');
    load(days);
  };

  const totals = data?.totals;

  return (
    <Box>
      <PageHeader
        title="Security"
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
        // The four figures sit above the tabs (they sum up the page).
        aboveTabs={!loading && totals ? <SecurityFigures totals={totals} data={data} view="security" /> : null}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading && <Loader label="Checking your codes…" />}

      {!loading && data && (
        <Stack spacing={2}>
          <Section
            title="Codes to check"
            description="Codes that behave like copies. Open one to see why, and what happened to it."
            action={data.suspects.length > SUSPECT_PAGE && (
              // Count and pages at the top right (client 2026-12-04).
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1.5, ml: 'auto' }}>
                <Typography variant="body2" color="text.secondary">
                  Showing {(page - 1) * SUSPECT_PAGE + 1}–{Math.min(page * SUSPECT_PAGE, data.suspects.length)} of {data.suspects.length} codes
                </Typography>
                <Pagination count={Math.ceil(data.suspects.length / SUSPECT_PAGE)} page={page} onChange={(e, p) => setPage(p)} color="primary" shape="rounded" size="small" />
              </Box>
            )}
          >
            {data.suspects.length === 0 ? (
              <Typography sx={{ px: 2, py: 1.25, borderRadius: 2, bgcolor: '#f4f6f9', color: '#5f6b78' }}>No code shows warning signs in this period.</Typography>
            ) : (
              <>
                <Stack spacing={1}>
                  {data.suspects.slice((page - 1) * SUSPECT_PAGE, page * SUSPECT_PAGE).map((row) => (
                    <SuspectRow
                      key={`${row.productId}:${row.qrcodeId}`}
                      row={row}
                      onDetails={() => setDetailKey(`${row.productId}:${row.qrcodeId}`)}
                    />
                  ))}
                </Stack>
              </>
            )}
          </Section>

        </Stack>
      )}
      <SuspectDialog
        row={detailRow}
        token={token}
        canBlock={canBlock}
        busy={!!detailRow && busyKey === detailKey}
        onToggle={() => detailRow && toggleBlocked(detailRow)}
        onClose={() => setDetailKey('')}
        onOpenItem={onOpenItem}
      />
    </Box>
  );
}
