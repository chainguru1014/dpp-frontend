import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, MenuItem, Pagination, Stack, TextField, Typography } from '@mui/material';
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
import { getFileUrl, getSecurityInsights, setItemBlocked } from '../../helper';
import { confirmAction, notifyError, notifySuccess } from '../../utils/feedbackBus';

const PERIODS = [
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 90 days' },
  { value: 365, label: 'Last 12 months' },
];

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

// A figure card, kept low (client 2026-12-03: the four cards were too tall):
// the icon, the number, and its name on one line under it.
function Kpi({ icon: Icon, label, value, sub, color = 'primary.main' }) {
  return (
    <Box sx={{ bgcolor: '#fff', borderRadius: 2, boxShadow: 1, px: 2, py: 1.25, display: 'flex', gap: 1.5, alignItems: 'center', minWidth: 0 }}>
      <Icon sx={{ fontSize: 28, color }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography component="p" sx={{ fontSize: 22, lineHeight: 1.15 }}>{value}</Typography>
        <Typography variant="body2" color="text.secondary" noWrap title={sub ? `${label} · ${sub}` : label}>
          {label}{sub ? ` · ${sub}` : ''}
        </Typography>
      </Box>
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
  if (!totals) return null;
  const grid = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' } };
  const countries = data?.countries || [];
  if (view === 'scans') {
    return (
      <Stack spacing={2}>
        <Box sx={grid}>
          <Kpi icon={QrCodeScannerIcon} value={totals.scans.toLocaleString()} label="Scans" />
          <Kpi icon={QrCodeScannerIcon} value={totals.itemsScanned.toLocaleString()} label="Codes scanned" />
          <Kpi icon={ReplayIcon} value={totals.repeatItems.toLocaleString()} label="Scanned more than once" />
          <Kpi icon={PublicIcon} value={countries.length.toLocaleString()} label={countries.length === 1 ? 'Country' : 'Countries'} />
        </Box>
        {data && (
          // The six countries with the most scans (client 2026-12-03).
          <Section title="Scans by country" description={countries.length > 6 ? `The top 6 of ${countries.length} countries.` : undefined}>
            <Bars rows={[...countries].sort((a, b) => b.count - a.count).slice(0, 6).map((c) => ({ label: c.country, value: c.count }))} unit="scans" unitOne="scan" color="#1b4f72" emptyText="No located scans in this period." />
          </Section>
        )}
      </Stack>
    );
  }
  return (
    <Stack spacing={2}>
      <Box sx={grid}>
        <Kpi icon={GppMaybeIcon} value={totals.highRisk.toLocaleString()} label={totals.highRisk === 1 ? 'Likely copy' : 'Likely copies'} color={totals.highRisk ? 'error.main' : 'success.main'} />
        <Kpi icon={GppMaybeIcon} value={totals.mediumRisk.toLocaleString()} label="Worth a look" color={totals.mediumRisk ? 'warning.main' : 'success.main'} />
        <Kpi icon={BlockIcon} value={totals.blocked.toLocaleString()} label={`Marked as ${totals.blocked === 1 ? 'a copy' : 'copies'}`} color="text.secondary" />
        <Kpi icon={VerifiedUserIcon} value={totals.securityVerified.toLocaleString()} label="Security QR passed" sub={totals.securityFailed ? `${totals.securityFailed} failed` : undefined} color={totals.securityFailed ? 'error.main' : 'success.main'} />
      </Box>
      {data && (
        <Section title="How many times each code was scanned" description="Most codes are scanned once or a few times. Codes scanned many times, or in many places, are worth a look.">
          <Bars
            rows={data.repeatHistogram.map((b) => ({ label: `${b.label} ${b.label === '1' ? 'scan' : 'scans'}`, value: b.items }))}
            unit="codes"
            unitOne="code"
            emptyText="No scans in this period."
          />
        </Section>
      )}
    </Stack>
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
    <Stack spacing={1}>
      {rows.map((r) => (
        <Box key={r.label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Typography variant="body2" sx={{ width: 120, flexShrink: 0 }} noWrap title={r.label}>{r.label}</Typography>
          <Box sx={{ flex: 1, height: 18, bgcolor: '#eef1f6', borderRadius: 1, overflow: 'hidden' }}>
            <Box sx={{ width: `${(r.value / max) * 100}%`, height: '100%', bgcolor: color, borderRadius: 1, minWidth: r.value ? 4 : 0 }} />
          </Box>
          <Typography variant="body2" sx={{ width: 90, flexShrink: 0, textAlign: 'right', fontWeight: 400 }}>
            {r.value.toLocaleString()} {r.value === 1 ? unitOne : unit}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
}

// Codes to check, five a page (client 2026-12-03).
const SUSPECT_PAGE = 5;

// How sure: a coloured bar down the left edge and a small tinted label.
const TONE = {
  high: { bar: '#e5484d', bg: '#fdecec', fg: '#b4232a' },
  medium: { bar: '#f5a524', bg: '#fff4e0', fg: '#9a5b00' },
  none: { bar: '#c5ccd6', bg: '#eef1f5', fg: '#5f6b78' },
};

// One code to check, read top to bottom (client 2026-12-03: simpler, easy
// to understand): the product picture; its name and how sure we are; the
// code; three plain facts (scans, where, when); why it was flagged; then
// what to do. A code already marked shows that in red.
function SuspectRow({ row, busy, canBlock, onOpen, onToggle }) {
  const level = LEVELS[row.level] || LEVELS.none;
  const tone = TONE[row.level] || TONE.none;
  const Fact = ({ icon: Icon, children }) => (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: 'text.secondary', fontSize: 13.5 }}>
      <Icon sx={{ fontSize: 16 }} />{children}
    </Box>
  );
  return (
    <Box sx={{ display: 'flex', gap: 1.75, alignItems: 'center', flexWrap: 'wrap', bgcolor: '#fff', border: '1px solid', borderColor: row.blocked ? 'error.light' : '#e3e8ee', borderLeft: '4px solid', borderLeftColor: row.blocked ? 'error.main' : tone.bar, borderRadius: 2.5, px: 2, py: 1.5 }}>
      <Box
        component="img"
        alt=""
        src={row.productImage ? getFileUrl(row.productImage) : undefined}
        sx={{ width: 52, height: 52, borderRadius: 2, objectFit: 'cover', bgcolor: '#eef1f6', flexShrink: 0, visibility: row.productImage ? 'visible' : 'hidden' }}
      />
      <Box sx={{ flex: '1 1 320px', minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography sx={{ fontSize: 16, lineHeight: 1.3, color: '#1c2430' }}>{row.productName}</Typography>
          <Box component="span" sx={{ px: 1, py: 0.25, borderRadius: 10, fontSize: 12, bgcolor: tone.bg, color: tone.fg }}>{level.label}</Box>
          {row.blocked && (
            <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.25, borderRadius: 10, fontSize: 12, bgcolor: '#fdecec', color: '#b4232a' }}>
              <BlockIcon sx={{ fontSize: 14 }} />Marked as copy
            </Box>
          )}
        </Box>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', mt: 0.25 }}>
          Code #{row.qrcodeId}{row.pmcCode ? ` · Passport ID ${row.pmcCode}` : ''}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 0.75 }}>
          <Fact icon={QrCodeScannerIcon}>{row.scans.toLocaleString()} {row.scans === 1 ? 'scan' : 'scans'}</Fact>
          {row.countries.length > 0 && <Fact icon={PlaceOutlinedIcon}>{row.countries.join(', ')}</Fact>}
          {row.lastScan && <Fact icon={ScheduleIcon}>Last {formatWhen(row.lastScan)}</Fact>}
        </Box>
        {row.reasons.length > 0 && (
          <Box sx={{ mt: 1, px: 1.25, py: 0.75, borderRadius: 1.5, bgcolor: '#f6f8fb' }}>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Why it was flagged</Typography>
            {row.reasons.map((reason, i) => (
              <Typography key={i} sx={{ fontSize: 13.5, lineHeight: 1.45, color: '#1c2430' }}>{reason}</Typography>
            ))}
          </Box>
        )}
      </Box>
      <Stack direction={{ xs: 'row', md: 'column' }} spacing={1} sx={{ flexShrink: 0, minWidth: { md: 200 } }}>
        {canBlock && (
          <Button
            variant={row.blocked ? 'outlined' : 'contained'}
            color={row.blocked ? 'primary' : 'error'}
            disabled={busy}
            onClick={onToggle}
            sx={{ height: 40, whiteSpace: 'nowrap' }}
          >
            {row.blocked ? 'Remove warning' : 'Mark as copy'}
          </Button>
        )}
        {onOpen && (
          <Button variant="outlined" endIcon={<ChevronRightIcon />} onClick={onOpen} sx={{ height: 40, whiteSpace: 'nowrap' }}>See its history</Button>
        )}
      </Stack>
    </Box>
  );
}

const Section = ({ title, description, children }) => (
  <Box sx={{ bgcolor: '#fff', borderRadius: 2, boxShadow: 1, p: 2 }}>
    <Typography variant="h6" component="h2" sx={{ mb: description ? 0.25 : 1.5 }}>{title}</Typography>
    {description && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{description}</Typography>}
    {children}
  </Box>
);

// Security: how often each label is scanned, where, and which labels behave
// like copies. A genuine label is on one item; a copied one turns up in
// places the item could not have reached in time. The brand decides what to
// do with a flagged label — blocking it warns every shopper who scans it.
export default function SecurityPage({ token, canBlock, onOpenItem }) {
  const [days, setDays] = useState(90);
  const [data, setData] = useState(() => insightsCache.get(90) || null);
  // Loading only shows when there is nothing to show yet (first visit).
  const [loading, setLoading] = useState(!insightsCache.get(90));
  const [error, setError] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [days]);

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
          message: `Everyone who scans code #${row.qrcodeId} of "${row.productName}" will see a warning that it may be a copy. The genuine item carries the same code, so its owner sees the warning too. You can undo this at any time.`,
          confirmText: 'Mark as suspected copy',
          danger: true,
        }
      : {
          title: 'Remove the warning?',
          message: `Code #${row.qrcodeId} of "${row.productName}" will show as authenticated again.`,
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
    notifySuccess(blocking ? 'Code marked. Shoppers who scan it now see a warning.' : 'Warning removed.');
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
            <TextField select size="small" value={days} onChange={(e) => setDays(Number(e.target.value))} inputProps={{ 'aria-label': 'Period' }} sx={{ minWidth: 170, bgcolor: 'background.paper' }}>
              {PERIODS.map((p) => <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>)}
            </TextField>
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
            description="Location comes from the scanner’s GPS or internet address, which can be wrong (for example with a VPN). Treat these as reasons to look, then decide."
          >
            {data.suspects.length === 0 ? (
              <Alert severity="success">No code shows warning signs in this period.</Alert>
            ) : (
              <>
                <Stack spacing={1.25}>
                  {data.suspects.slice((page - 1) * SUSPECT_PAGE, page * SUSPECT_PAGE).map((row) => (
                    <SuspectRow
                      key={`${row.productId}:${row.qrcodeId}`}
                      row={row}
                      busy={busyKey === `${row.productId}:${row.qrcodeId}`}
                      canBlock={canBlock}
                      onOpen={onOpenItem ? () => onOpenItem(row) : undefined}
                      onToggle={() => toggleBlocked(row)}
                    />
                  ))}
                </Stack>
                {data.suspects.length > SUSPECT_PAGE && (
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mt: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Showing {(page - 1) * SUSPECT_PAGE + 1}–{Math.min(page * SUSPECT_PAGE, data.suspects.length)} of {data.suspects.length} codes
                    </Typography>
                    <Pagination count={Math.ceil(data.suspects.length / SUSPECT_PAGE)} page={page} onChange={(e, p) => setPage(p)} color="primary" shape="rounded" />
                  </Box>
                )}
              </>
            )}
          </Section>

        </Stack>
      )}
    </Box>
  );
}
