import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePageBack } from '../../utils/pageBack';
import useFitRows from '../../hooks/useFitRows';
import { Alert, Box, Button, Chip, Dialog, DialogContent, DialogTitle, IconButton, Link, MenuItem, Pagination, Stack, TextField, Tooltip, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import HistoryIcon from '@mui/icons-material/History';
import RefreshIcon from '@mui/icons-material/Refresh';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import GppBadIcon from '@mui/icons-material/GppBad';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SpaIcon from '@mui/icons-material/Spa';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import PageHeader, { BarTabs } from '../../components/PageHeader';
import ProductBar from '../../components/ProductBar';
import ProductChooser from '../../components/ProductChooser';
import Loader from '../../components/Loader';
import CopyIconButton from '../../components/CopyIconButton';
import { getTraceItem, getTraceProduct, searchTrace } from '../../helper';
import { processStepTypeLabel } from '../../utils/processStepTypes';
import { METHOD_LABELS } from './TracePage';
import { pageProductChoice, rememberPageProduct } from '../../utils/selectionMemory';

// Google Maps when a key is configured (REACT_APP_GOOGLE_MAPS_KEY), otherwise OpenStreetMap.
const USE_GOOGLE_MAPS = !!process.env.REACT_APP_GOOGLE_MAPS_KEY;
const ItemMap = React.lazy(() => (USE_GOOGLE_MAPS ? import('./GoogleItemMap') : import('./ItemMap')));
// Same green as the lifecycle line and dots on the map.
const LIFECYCLE_COLOR = '#1b4f72';
const LIFECYCLE_ICONS = { materials: SpaIcon, manufacturing: PrecisionManufacturingIcon, transport: LocalShippingIcon };

// The panels under the product, and the map's height: what the window leaves
// under the top bar and the product card.
const PANEL_SX = { bgcolor: '#fff', borderRadius: '24px', boxShadow: '0 1px 2px rgba(18,58,86,0.06)', p: 2 };
const MAP_H = 'max(320px, calc(100vh - 330px))';
const MAP_PANEL_H = 'max(380px, calc(100vh - 262px))';
// Activity in the window, a page at a time.
// Activity events per page (client 2026-12-06: 4, so the window needs no scrolling).
const ACT_PAGE = 4;

const IDENTIFIER_LABELS = { qr: 'QR code', barcode: 'Barcode', nfc: 'NFC tag', rfid: 'RFID tag', gs1dl: 'GS1 Digital Link' };

// One entry per kind of event: its icon, colour (also the map dot) and how
// to say it in a sentence.
const EVENT_KINDS = {
  created: { Icon: AddCircleOutlineIcon, color: '#5c6b84', title: () => 'Code created' },
  scan: {
    Icon: QrCodeScannerIcon,
    color: '#2f80c8',
    title: (e) => `${e.source === 'visit' ? 'Product page opened' : 'Scanned'} (${IDENTIFIER_LABELS[e.identifierType] || 'QR code'})`,
  },
  security_pass: { Icon: VerifiedUserIcon, color: '#1b4f72', title: () => 'Security QR check passed' },
  security_fail: { Icon: GppBadIcon, color: '#1b4f72', title: () => 'Security QR check failed' },
  capture: {
    Icon: AssignmentTurnedInIcon,
    color: '#1b4f72',
    title: (e) => `Work step recorded: ${e.step || processStepTypeLabel(e.stepType) || 'step'}`,
  },
  transfer: {
    Icon: SwapHorizIcon,
    color: '#1b4f72',
    title: (e) => `Ownership ${e.status === 'confirmed' ? 'transferred' : `transfer ${e.status}`} (${METHOD_LABELS[e.method] || e.method})`,
  },
};

const formatWhen = (d) => {
  try {
    return new Date(d).toLocaleString();
  } catch (e) {
    return '';
  }
};

const placeText = (place) => [place?.address, place?.city, place?.region, place?.country].filter(Boolean).join(', ');

const eventDetail = (e) => {
  if (e.kind === 'capture') return [e.worker && `by ${e.worker}`, e.refNumber && `ref ${e.refNumber}`].filter(Boolean).join(' · ');
  if (e.kind === 'transfer') return [e.from && `from ${e.from}`, e.to && `to ${e.to}`, e.quantity > 1 && `× ${e.quantity}`].filter(Boolean).join(' ');
  if (e.kind === 'scan' || e.kind === 'security_pass' || e.kind === 'security_fail') return e.byAppUser ? 'by a signed-in app user' : 'by a visitor';
  return '';
};

// The filters over the map and the activity list (client 2026-11-26): a
// date range, who it was and what came of it. Everything shows by default.
const WHO = [['all', 'All user types'], ['consumer', 'Consumers (signed in)'], ['visitor', 'Visitors (not signed in)'], ['staff', 'Staff (work steps)']];
const OUTCOME = [['all', 'All results'], ['genuine', 'Genuine scans'], ['failed', 'Security check failed'], ['work', 'Work steps'], ['transfer', 'Ownership transfers']];
const NO_FILTER = { from: '', to: '', who: 'all', outcome: 'all' };
const whoOf = (e) => (e.kind === 'capture' ? 'staff' : e.kind === 'transfer' ? 'consumer' : e.kind === 'created' ? '' : e.byAppUser ? 'consumer' : 'visitor');
const outcomeOf = (e) => ({ scan: 'genuine', security_pass: 'genuine', security_fail: 'failed', capture: 'work', transfer: 'transfer' }[e.kind] || '');
const passes = (e, flt) => {
  const t = new Date(e.at).getTime();
  if (flt.from && !(t >= new Date(`${flt.from}T00:00:00`).getTime())) return false;
  if (flt.to && !(t <= new Date(`${flt.to}T23:59:59.999`).getTime())) return false;
  if (flt.who !== 'all' && whoOf(e) !== flt.who) return false;
  if (flt.outcome !== 'all' && outcomeOf(e) !== flt.outcome) return false;
  return true;
};

function CodeLine({ label, value }) {
  if (!value) return null;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}>
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>{label}:</Typography>
      <Typography variant="body2" sx={{ fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={value}>{value}</Typography>
      <CopyIconButton value={value} />
    </Box>
  );
}

export function Timeline({ events, showItem, onOpenItem, emptyText }) {
  if (!events.length) {
    return <Typography color="text.secondary">{emptyText || <>Nothing has been recorded yet. Scans, recorded work steps and ownership transfers appear here as they happen.</>}</Typography>;
  }
  return (
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {events.map((e, i) => {
        const kind = EVENT_KINDS[e.kind] || EVENT_KINDS.scan;
        const where = placeText(e.place);
        const detail = eventDetail(e);
        return (
          // "Open item" on the title's line and the journey list's icon
          // colour (client 2026-12-09): lower entries, more of them a page.
          <Box component="li" key={i} sx={{ display: 'flex', gap: 1.25, position: 'relative', pb: 1.25 }}>
            {i < events.length - 1 && <Box sx={{ position: 'absolute', left: 16, top: 34, bottom: 0, width: 2, bgcolor: LIFECYCLE_COLOR, opacity: 0.3 }} />}
            <Box sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: LIFECYCLE_COLOR, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <kind.Icon sx={{ fontSize: 19 }} />
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
                <Typography noWrap sx={{ fontWeight: 300, fontSize: 15, lineHeight: 1.35, flex: 1, minWidth: 0 }}>{kind.title(e)}</Typography>
                {showItem && e.itemId != null && (
                  <Link component="button" type="button" variant="body2" onClick={() => onOpenItem(e.itemId)} sx={{ flexShrink: 0 }}>
                    Open item #{e.itemId}
                  </Link>
                )}
              </Box>
              <Typography variant="body2" color="text.secondary" noWrap sx={{ lineHeight: 1.4 }}>
                {formatWhen(e.at)}{where ? ` · ${where}` : ''}{detail ? ` · ${detail}` : ''}
              </Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

// "Product Journey": pick a product from the list (as on the Products page)
// to see everything recorded for it — every scan, staff capture and
// ownership transfer, newest first, and where each happened on a map. The
// search box narrows the list as you type; pressing Find looks the text up
// as a code (passport ID, QR link, serial, RFID/NFC tag, barcode/GTIN) and
// opens that one item's own history.
export default function ItemTracePage({
  token, products = [], productsLoading = false, showOwner = false, onReloadProducts,
  query, onQueryHandled, productId, onProductHandled,
  // From the dashboard's "Analyze a product": start on the product list.
  startPicking = false, onPickingHandled,
}) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  // A product opened straight from elsewhere (a dashboard row, client
  // 2026-12-10): no product chooser meanwhile, only the loader, then the
  // product. Set from the first render so the chooser never flashes.
  const [directOpen, setDirectOpen] = useState(!!productId);
  // The product result we came from, so an item opened from it can go back.
  const [parent, setParent] = useState(null);
  const resultRef = useRef(null);

  // How the open view was loaded, so Refresh can load it again.
  const lastLoad = useRef(null);
  const load = (factory, opts) => { lastLoad.current = factory; return show(factory(), opts); };
  const show = async (request, { keepParent = false, scroll = true } = {}) => {
    setLoading(true);
    setError('');
    const res = await request;
    setLoading(false);
    setDirectOpen(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    if (!keepParent) setParent(null);
    setResult(res.data);
    if (scroll) setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  const findCode = (q) => {
    const value = String(q || '').trim();
    if (value.length < 2) {
      setError('Type at least 2 characters, then press Find.');
      return;
    }
    setInput(value);
    load(() => searchTrace(token, value));
  };

  const openProduct = (id) => load(() => getTraceProduct(token, id));

  // A code typed into the top bar arrives through `query`; a product picked
  // elsewhere (the dashboard's "Analyze products") through `productId`.
  useEffect(() => {
    if (!query) return;
    findCode(query);
    if (onQueryHandled) onQueryHandled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);
  useEffect(() => {
    if (!productId) return;
    setInput('');
    setDirectOpen(true);
    openProduct(productId);
    if (onProductHandled) onProductHandled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  // With only one product there is nothing to choose: show its journey.
  const autoOpened = useRef(!!startPicking);
  useEffect(() => { if (startPicking && onPickingHandled) onPickingHandled(); }, [startPicking]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (autoOpened.current || productsLoading || query || productId || result || loading) return;
    // As this page was left last time (client 2026-12-04): its product, or
    // the chooser (''); a first visit opens the only product, if just one.
    const carried = pageProductChoice('productAnalysis');
    const id = (carried && products.some((p) => String(p._id) === carried) && carried) || (carried == null && products.length === 1 && products[0]._id);
    if (!id) return;
    autoOpened.current = true;
    load(() => getTraceProduct(token, id), { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, productsLoading]);

  const openItem = (id, itemId) => {
    if (result?.type === 'product') setParent(result);
    load(() => getTraceItem(token, id, itemId), { keepParent: true });
  };

  // The box narrows the list by product name, model, brand or style number.
  const filteredProducts = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => [p.name, p.model, p.brandInfo?.name, p.skuStyleNumber, p.company_id?.name]
      .some((v) => String(v || '').toLowerCase().includes(q)));
  }, [products, input]);

  const allEvents = result?.timeline || [];
  const [flt, setFlt] = useState(NO_FILTER);
  const filtered = flt.from || flt.to || flt.who !== 'all' || flt.outcome !== 'all';
  const events = useMemo(() => (filtered ? allEvents.filter((e) => passes(e, flt)) : allEvents), [allEvents, flt, filtered]);
  const refresh = () => { if (lastLoad.current) show(lastLoad.current(), { keepParent: true, scroll: false }); };
  // Oldest first, so the line on the map follows the item's journey.
  const mapPoints = [...events]
    .reverse()
    .filter((e) => typeof e.place?.latitude === 'number' && typeof e.place?.longitude === 'number')
    .map((e) => ({
      lat: e.place.latitude,
      lng: e.place.longitude,
      color: (EVENT_KINDS[e.kind] || EVENT_KINDS.scan).color,
      // The bubble's colour and its GPS / IP mark (ItemMap).
      kind: e.kind === 'security_fail' ? 'problem' : e.kind === 'capture' ? 'staff' : e.kind === 'transfer' ? 'transfer' : 'genuine',
      viaIp: e.place?.source === 'ip',
      label: `${(EVENT_KINDS[e.kind] || EVENT_KINDS.scan).title(e)} — ${formatWhen(e.at)}`,
      // Shown on the map beside the dot: "Tokyo, Japan".
      place: [...new Set([e.place?.city, e.place?.country].filter(Boolean))].join(', ') || e.place?.region || '',
    }));
  const selectedId = result && result.type !== 'list' ? result.product?._id : undefined;
  const [activityOpen, setActivityOpen] = useState(false);
  // Journey / Activity as top-bar tabs (client 2026-12-09): Activity is the
  // page's own content, not a window; each map shows only its own circles.
  const [view, setView] = useState('journey');
  // Only whole entries in the Activity list (client 2026-12-10: the last
  // one showed half cut): the height of a drawn entry, measured, not a guess.
  const [actRowH, setActRowH] = useState(58);
  const [actRef, actFit] = useFitRows(actRowH, 0, 48, 2);
  useLayoutEffect(() => {
    const li = actRef.current?.querySelector('li');
    if (!li) return;
    const h = Math.ceil(li.getBoundingClientRect().height);
    if (h > 20 && Math.abs(h - actRowH) > 1) setActRowH(h);
  });
  const [actPage, setActPage] = useState(1);
  // The product list shows while choosing; afterwards the product bar.
  const [pickingProduct, setPickingProduct] = useState(false);
  // Back in the top bar: from a product to Choose a product (client 2026-12-09).
  usePageBack(selectedId && !pickingProduct ? () => setPickingProduct(true) : null);
  // This page's own choice (client 2026-12-04): the product shown, or ''
  // when it was left on the products to choose from.
  useEffect(() => {
    if (productsLoading || !products.length || loading) return;
    rememberPageProduct('productAnalysis', selectedId && !pickingProduct ? selectedId : '');
  }, [selectedId, pickingProduct, productsLoading, products.length, loading]);
  // The lifecycle the brand entered for the product, in order.
  const lifecycle = (result && result.type !== 'list' && result.lifecycle) || [];
  const lifecyclePoints = lifecycle
    .filter((s) => typeof s.latitude === 'number' && typeof s.longitude === 'number')
    .map((s) => ({ lat: s.latitude, lng: s.longitude, color: LIFECYCLE_COLOR, label: `${s.title}: ${s.detail}`, place: s.placeName || '', stage: s.stage || '' }));

  return (
    <Box>
      <PageHeader
        title="Product analysis"
        description="Click a product to see where and when it was scanned, handled by your employees or changed owner."
        moreActions={result && result.type !== 'list' ? [{ label: 'Reload', icon: RefreshIcon, onClick: refresh }] : undefined}
      />

      {/* The same product chooser as on every page; its box also looks a
          code up (Find code). Hidden once a product is chosen. */}
      {(selectedId && !pickingProduct) || directOpen ? null : (
        <ProductChooser
          searchId="activity-search"
          query={input}
          onQueryChange={(v) => { setInput(v); setError(''); }}
          placeholder="Search by product or company name, or a code"
          onSubmit={(q) => findCode(typeof q === 'string' ? q : input)}
          aiPage="itemSearch"
          actions={(
            <Tooltip title="Look this text up as a code: passport ID, QR link, serial number, RFID or NFC tag, barcode">
              <span>
                <Button type="submit" variant="outlined" disabled={loading || input.trim().length < 2}>Find code</Button>
              </span>
            </Tooltip>
          )}
          products={filteredProducts}
          loading={productsLoading}
          selectedId={selectedId}
          showOwner={showOwner}
          emptyText="No products yet."
          onSelect={(row) => { setPickingProduct(false); openProduct(row._id); }}
        />
      )}

      <Box ref={resultRef} sx={{ mt: (selectedId && !pickingProduct) || directOpen ? 0 : 2.5, scrollMarginTop: 16 }}>
        {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}
        {(loading || directOpen) && <Loader label="Loading the activity…" />}

        {!loading && result?.type === 'list' && (
          <Alert severity="info">
            {result.products.length === 0
              ? `No code matches “${input}”. Check it for typing mistakes: a code is only found when it’s entered in full.`
              : 'That isn’t a code. Click one of the products above to see its activity.'}
          </Alert>
        )}

        {/* Only the chooser while choosing (client 2026-12-09): the last
            product's bar, tabs and map stay hidden until one is picked. */}
        {!loading && result && result.type !== 'list' && !(selectedId && pickingProduct) && (
          <Box>
            {result.type === 'item' && parent && (
              <Button startIcon={<ArrowBackIcon />} onClick={() => { setResult(parent); setParent(null); }} sx={{ mb: 1 }}>
                Back to all items of {parent.product.name || 'the product'}
              </Button>
            )}
            <ProductBar
              product={{ ...((products || []).find((p) => p._id === result.product?._id) || {}), ...result.product }}
              onChange={selectedId && !pickingProduct ? () => {
                setPickingProduct(true);
                // Up to the search box and the products to choose from.
                setTimeout(() => document.getElementById('activity-search')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
              } : undefined}
            >
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
                <Chip size="small" color="primary" label={result.type === 'item' ? `Item #${result.item.qrcodeId}` : `All items (${result.product.totalCodes} codes)`} />
                {result.type === 'item' && <Chip size="small" variant="outlined" label={`Found by: ${result.matchedBy}`} />}
                {result.type === 'item' && result.item.blocked && (
                  <Chip size="small" color="error" label="Marked as suspected copy" title={result.item.blockedNote || undefined} />
                )}
              </Stack>
              {result.type === 'item' && (
                <Box sx={{ mt: 1 }}>
                  <CodeLine label="Passport ID" value={result.item.pmcCode} />
                  {result.item.identifiers.map((id, i) => (
                    <CodeLine key={`i${i}`} label={IDENTIFIER_LABELS[id.type] || id.type} value={id.value} />
                  ))}
                  {result.item.serials.map((s, i) => (
                    <CodeLine key={`s${i}`} label={`Serial${s.type ? ` (${s.type})` : ''}`} value={s.value} />
                  ))}
                </Box>
              )}
            </ProductBar>

            <BarTabs value={view} onChange={(v) => { setActPage(1); setView(v); }} label="Journey or activity"
              tabs={[['journey', 'Journey'], ['activity', `${result.type === 'item' ? 'Item history' : 'Activity'} (${filtered ? `${events.length} of ${allEvents.length}` : allEvents.length})`]]} />
            {/* Under the product: its journey as a list (a third) and the
                map (two thirds), both as tall as the window leaves, so the
                page needs no scrolling (client 2026-12-03). */}
            {/* Small laptops: the lifecycle a little wider, the map a little narrower (client 2026-12-05). */}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: view === 'activity' ? 'minmax(0, 1.25fr) minmax(0, 1.75fr)' : 'minmax(0, 1fr) minmax(0, 2fr)' }, '@media (min-width:1200px) and (max-width:1366px)': { gridTemplateColumns: view === 'activity' ? 'minmax(0, 1.4fr) minmax(0, 1.6fr)' : 'minmax(0, 1.3fr) minmax(0, 1.7fr)' }, gap: 2, alignItems: 'stretch' }}>
              {view === 'activity' ? (
              <Box sx={{ ...PANEL_SX, display: 'flex', flexDirection: 'column', minHeight: 0, maxHeight: { lg: MAP_PANEL_H } }}>
                <Typography variant="h6" component="h3">{result.type === 'item' ? `History of item #${result.item.qrcodeId}` : 'Activity'}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
                  {result.type === 'item' ? 'This item only, newest first.' : `All its ${result.product?.totalCodes ?? ''} codes, newest first.`.replace('All its  codes', 'All its codes')}
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mb: 1.25 }}>
                  <TextField type="date" size="small" label="From" value={flt.from} onChange={(e) => { setActPage(1); setFlt((v) => ({ ...v, from: e.target.value })); }} InputLabelProps={{ shrink: true }} inputProps={{ max: flt.to || undefined }} />
                  <TextField type="date" size="small" label="To" value={flt.to} onChange={(e) => { setActPage(1); setFlt((v) => ({ ...v, to: e.target.value })); }} InputLabelProps={{ shrink: true }} inputProps={{ min: flt.from || undefined }} />
                  <TextField select size="small" value={flt.who} onChange={(e) => { setActPage(1); setFlt((v) => ({ ...v, who: e.target.value })); }} inputProps={{ 'aria-label': 'User type' }}>
                    {WHO.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}
                  </TextField>
                  <TextField select size="small" value={flt.outcome} onChange={(e) => { setActPage(1); setFlt((v) => ({ ...v, outcome: e.target.value })); }} inputProps={{ 'aria-label': 'Result' }}>
                    {OUTCOME.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}
                  </TextField>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                  {filtered && <Button size="small" startIcon={<RestartAltIcon />} onClick={() => { setActPage(1); setFlt(NO_FILTER); }} sx={{ mr: 'auto' }}>Reset</Button>}
                  <Typography variant="body2" color="text.secondary">
                    {events.length ? `${(actPage - 1) * actFit + 1}–${Math.min(actPage * actFit, events.length)} of ${events.length}` : ''}
                  </Typography>
                  {events.length > actFit && (
                    <Pagination count={Math.ceil(events.length / actFit)} page={Math.min(actPage, Math.ceil(events.length / actFit))} onChange={(e, p) => setActPage(p)} color="primary" shape="rounded" size="small" siblingCount={0} />
                  )}
                </Box>
                <Box ref={actRef} sx={{ minHeight: 0, overflow: 'hidden' }}>
                  <Timeline
                    events={events.slice((actPage - 1) * actFit, actPage * actFit)}
                    showItem={result.type === 'product'}
                    onOpenItem={(itemId) => openItem(result.product._id, itemId)}
                    emptyText={filtered ? 'No activity matches these filters.' : undefined}
                  />
                </Box>
              </Box>
              ) : (
              <Box sx={{ ...PANEL_SX, display: 'flex', flexDirection: 'column', minHeight: 0, maxHeight: { lg: MAP_PANEL_H } }}>
                <Typography variant="h6" component="h3">Product lifecycle</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  Where its materials come from, where it was made and how it was shipped.
                </Typography>
                {lifecycle.length === 0 ? (
                  <Typography color="text.secondary">
                    No lifecycle places entered yet. Add the country of manufacture, material suppliers and shipping route in the product’s “Origin &amp; shipping” step.
                  </Typography>
                ) : (
                  <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, overflowY: 'auto', minHeight: 0 }}>
                    {lifecycle.map((s, i) => {
                      const StepIcon = LIFECYCLE_ICONS[s.stage] || SpaIcon;
                      return (
                        <Box component="li" key={i} sx={{ display: 'flex', gap: 1.25, position: 'relative', pb: i < lifecycle.length - 1 ? 1.5 : 0 }}>
                          {i < lifecycle.length - 1 && <Box sx={{ position: 'absolute', left: 16, top: 34, bottom: 0, width: 2, bgcolor: LIFECYCLE_COLOR, opacity: 0.3 }} />}
                          <Box sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: LIFECYCLE_COLOR, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <StepIcon sx={{ fontSize: 20 }} />
                          </Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontWeight: 300, fontSize: 15, lineHeight: 1.35 }}>{s.title}</Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.4 }}>
                              {s.detail}{s.latitude == null ? ' · not found on the map' : ''}
                            </Typography>
                          </Box>
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </Box>
              )}
              <Box sx={PANEL_SX}>
                <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, mb: 1 }}>
                  <Typography variant="h6" component="h3" sx={{ mr: 'auto' }}>On the map</Typography>
                  {view === 'journey' && lifecyclePoints.length > 0 && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                      <Box sx={{ width: 22, height: 0, borderTop: '3px solid #1b4f72', position: 'relative' }}>
                        <Box sx={{ position: 'absolute', left: 6, top: -7, width: 11, height: 11, borderRadius: '50%', bgcolor: '#1b4f72', border: '2px solid #fff', boxSizing: 'border-box' }} />
                      </Box>
                      <Typography variant="body2" color="text.secondary">Product journey</Typography>
                    </Box>
                  )}
                  {view === 'activity' && <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: '#2f80c8', border: '2px solid #fff', boxShadow: '0 0 0 1px #c5cbd6' }} />
                    <Typography variant="body2" color="text.secondary">Recorded activity ({mapPoints.length} with a place{filtered ? ', filtered' : ''})</Typography>
                  </Box>}
                  {view === 'activity' && filtered && <Button size="small" startIcon={<RestartAltIcon />} onClick={() => setFlt(NO_FILTER)}>Show all</Button>}
                </Box>
                {(view === 'activity' ? mapPoints.length : lifecyclePoints.length) ? (
                  <Suspense fallback={<Loader label="Loading the map…" />}>
                    {/* Journey: its journey only; Activity: the recorded
                        activity only (client 2026-12-09). */}
                    <ItemMap key={view} points={view === 'activity' ? mapPoints : []} lifecycle={view === 'journey' ? lifecyclePoints : []} height={MAP_H} />
                  </Suspense>
                ) : (
                  <Typography color="text.secondary">{view === 'journey' ? 'No journey places entered yet. Add them in the product’s Journey part.' : filtered ? 'No activity with a place matches these filters.' : 'No activity with a place yet. Located scans, work steps and transfers of this product appear here.'}</Typography>
                )}
              </Box>
            </Box>

          </Box>
        )}
      </Box>
    </Box>
  );
}
