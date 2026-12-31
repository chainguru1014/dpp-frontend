import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useBackStep, useBackTrail, usePageBack } from '../../utils/pageBack';
import useFitRows from '../../hooks/useFitRows';
import { Alert, Box, Button, Chip, Dialog, DialogContent, DialogTitle, IconButton, Link, MenuItem, Pagination, Stack, TextField, Tooltip, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import HistoryIcon from '@mui/icons-material/History';
import RefreshIcon from '@mui/icons-material/Refresh';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import GppMaybeOutlinedIcon from '@mui/icons-material/GppMaybeOutlined';
import GppBadIcon from '@mui/icons-material/GppBad';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SpaIcon from '@mui/icons-material/Spa';
import PrecisionManufacturingIcon from '@mui/icons-material/PrecisionManufacturing';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import FactoryIcon from '@mui/icons-material/Factory';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import ViewWeekIcon from '@mui/icons-material/ViewWeek';
import NfcIcon from '@mui/icons-material/Nfc';
import SensorsIcon from '@mui/icons-material/Sensors';
import LinkIcon from '@mui/icons-material/Link';
import OpenInBrowserIcon from '@mui/icons-material/OpenInBrowser';
import NewLabelIcon from '@mui/icons-material/PostAdd';
import AskField from '../../components/AskField';
import PageHeader, { BarTabs } from '../../components/PageHeader';
import ProductBar from '../../components/ProductBar';
import ProductChooser from '../../components/ProductChooser';
import Loader from '../../components/Loader';
import CopyIconButton from '../../components/CopyIconButton';
import { ProductCopies, toCheck, useSuspects } from '../security/SecurityPage';
import { getTraceItem, getTraceProduct, searchTrace } from '../../helper';
import { processStepTypeLabel } from '../../utils/processStepTypes';
import { METHOD_LABELS } from './TracePage';
import { pageProductChoice, rememberPageProduct } from '../../utils/selectionMemory';
import { fmtDateTime } from '../../utils/euDate';

// Google Maps when a key is configured (REACT_APP_GOOGLE_MAPS_KEY), otherwise OpenStreetMap.
const USE_GOOGLE_MAPS = !!process.env.REACT_APP_GOOGLE_MAPS_KEY;
const ItemMap = React.lazy(() => (USE_GOOGLE_MAPS ? import('./GoogleItemMap') : import('./ItemMap')));
// Same green as the lifecycle line and dots on the map.
const LIFECYCLE_COLOR = '#1b4f72';
// A lifecycle step's icon by what it is (client 2026-12-10): one box for
// every material or trim that was sourced, a factory where it was made, a
// lorry when it left and a warehouse where it arrived. Shared with the map.
export const lifecycleIcon = (s) => {
  if (s.stage === 'materials') return Inventory2OutlinedIcon;
  if (s.stage === 'manufacturing') return FactoryIcon;
  if (s.stage === 'transport') return /^arriv/i.test(s.title || '') ? WarehouseIcon : LocalShippingIcon;
  return SpaIcon;
};
// Each code type its own icon (client 2026-12-10).
const SCAN_ICONS = { qr: QrCode2Icon, barcode: ViewWeekIcon, nfc: NfcIcon, rfid: SensorsIcon, gs1dl: LinkIcon };
const eventIcon = (e) => {
  if (e.kind !== 'scan') return (EVENT_KINDS[e.kind] || EVENT_KINDS.scan).Icon;
  return e.source === 'visit' ? OpenInBrowserIcon : SCAN_ICONS[e.identifierType] || QrCode2Icon;
};

// The panels under the product, and the map's height: what the window leaves
// under the top bar and the product card.
const PANEL_SX = { bgcolor: '#fff', borderRadius: '24px', boxShadow: '0 1px 2px rgba(18,58,86,0.06)', p: 2 };
const MAP_H = 'max(320px, calc(100vh - 330px - var(--page-tabs-h, 0px)))';
const MAP_PANEL_H = 'max(380px, calc(100vh - 262px - var(--page-tabs-h, 0px)))';
// Activity in the window, a page at a time.
// Activity events per page (client 2026-12-06: 4, so the window needs no scrolling).
const ACT_PAGE = 4;

const IDENTIFIER_LABELS = { qr: 'QR code', barcode: 'Barcode', nfc: 'NFC tag', rfid: 'RFID tag', gs1dl: 'GS1 Digital Link' };

// One entry per kind of event: its icon, colour (also the map dot) and how
// to say it in a sentence.
const EVENT_KINDS = {
  created: { Icon: NewLabelIcon, color: '#5c6b84', title: () => 'Code created' },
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
    return fmtDateTime(d);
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
const NO_FILTER = { from: '', to: '', who: 'all', outcome: 'all', q: '' };
// The one voice / text box's fields (client 2026-12-10: as the app's scan
// history), read by the AI into the filters above.
const ACTIVITY_FIELDS = [
  { key: 'dates', label: 'When', type: 'daterange' },
  { key: 'who', label: 'Who', type: 'choice', options: WHO.filter(([k]) => k !== 'all').map(([key, label]) => ({ key, label })) },
  { key: 'outcome', label: 'What happened', type: 'choice', options: OUTCOME.filter(([k]) => k !== 'all').map(([key, label]) => ({ key, label })) },
  { key: 'q', label: 'Place or item', type: 'text', hint: 'a city, region, country or item number' },
];
const filterSummary = (flt) => [
  flt.from || flt.to ? (flt.from && flt.to ? (flt.from === flt.to ? flt.from : `${flt.from} – ${flt.to}`) : flt.from ? `from ${flt.from}` : `until ${flt.to}`) : '',
  flt.who !== 'all' ? (WHO.find(([k]) => k === flt.who) || [])[1] : '',
  flt.outcome !== 'all' ? (OUTCOME.find(([k]) => k === flt.outcome) || [])[1] : '',
  flt.q ? `“${flt.q}”` : '',
].filter(Boolean).join(' · ');
const whoOf = (e) => (e.kind === 'capture' ? 'staff' : e.kind === 'transfer' ? 'consumer' : e.kind === 'created' ? '' : e.byAppUser ? 'consumer' : 'visitor');
const outcomeOf = (e) => ({ scan: 'genuine', security_pass: 'genuine', security_fail: 'failed', capture: 'work', transfer: 'transfer' }[e.kind] || '');
const passes = (e, flt) => {
  const t = new Date(e.at).getTime();
  if (flt.from && !(t >= new Date(`${flt.from}T00:00:00`).getTime())) return false;
  if (flt.to && !(t <= new Date(`${flt.to}T23:59:59.999`).getTime())) return false;
  if (flt.who !== 'all' && whoOf(e) !== flt.who) return false;
  if (flt.outcome !== 'all' && outcomeOf(e) !== flt.outcome) return false;
  if (flt.q) {
    const hay = `${placeText(e.place)} ${e.itemId != null ? `item ${e.itemId} #${e.itemId}` : ''} ${e.identifierType || ''} ${e.step || ''} ${e.worker || ''}`.toLowerCase();
    if (!String(flt.q).toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return false;
  }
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

export function Timeline({ events, showItem, onOpenItem, emptyText, onSelect, selected }) {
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
          // A click on the entry centres the map on its place (client 2026-12-10).
          <Box component="li" key={i} onClick={onSelect ? () => onSelect(e) : undefined}
            sx={{ display: 'flex', gap: 1.25, position: 'relative', pb: 1.25, cursor: onSelect && e.place?.latitude != null ? 'pointer' : 'default', borderRadius: 2, '&:hover .tl-title': onSelect ? { color: 'primary.main' } : undefined, ...(selected === e ? { '& .tl-title': { color: 'primary.main', fontWeight: 400 } } : {}) }}>
            {i < events.length - 1 && <Box sx={{ position: 'absolute', left: 16, top: 34, bottom: 0, width: 2, bgcolor: LIFECYCLE_COLOR, opacity: 0.3 }} />}
            <Box sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: '#fff', border: `1.5px solid ${LIFECYCLE_COLOR}`, boxSizing: 'border-box', color: LIFECYCLE_COLOR, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, position: 'relative', zIndex: 1 }}>
              {React.createElement(eventIcon(e), { sx: { fontSize: 17 } })}
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
                <Typography className="tl-title" noWrap sx={{ fontWeight: 300, fontSize: 15, lineHeight: 1.35, flex: 1, minWidth: 0 }}>{kind.title(e)}</Typography>
                {showItem && e.itemId != null && (
                  <Link component="button" type="button" variant="body2" onClick={(ev) => { ev.stopPropagation(); onOpenItem(e.itemId); }} sx={{ flexShrink: 0 }}>
                    Open item #{e.itemId}
                  </Link>
                )}
                {/* A barcode (EAN-13) names the product, not one item, so
                    there is no single item to open (client 2026-12-10). */}
                {showItem && e.itemId == null && e.identifierType === 'barcode' && (
                  <Tooltip title="A barcode identifies the product model, not one item, so there is no single item history to open.">
                    <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>Whole product</Typography>
                  </Tooltip>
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
  // Back from an item that was opened from another page.
  onReturn,
  // Suspected copies (client 2026-12-31): a tab beside Products, and a tab of
  // each product. openCode: { productId, qrcodeId } opens on that code.
  canSeeCopies = false, canBlock = false, openCode = null, onOpenAllCopies,
}) {
  const { suspects, error: copiesError, reload: reloadCopies } = useSuspects(token, canSeeCopies);
  const [copyCode, setCopyCode] = useState(openCode?.qrcodeId ?? null);
  const copiesOf = (id) => (suspects || []).filter((r) => String(r.productId) === String(id));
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

  const findCode = (q, opts) => {
    const value = String(q || '').trim();
    if (value.length < 2) {
      setError('Type at least 2 characters, then press Find.');
      return;
    }
    setInput(value);
    load(() => searchTrace(token, value), opts);
  };

  const openProduct = (id) => load(() => getTraceProduct(token, id));

  // A code typed into the top bar arrives through `query`; a product picked
  // elsewhere (the dashboard's "Analyze products") through `productId`.
  useEffect(() => {
    if (!query) return;
    // A code handed over from another page (e.g. Suspected copies): only
    // the loader, no chooser with the code in its box, and no scrolling
    // that would push the top bar away (client 2026-12-10).
    setDirectOpen(true);
    openingRef.current = true; // handed over by another page: not a Back step
    findCode(query, { scroll: false });
    if (onQueryHandled) onQueryHandled();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);
  useEffect(() => {
    if (!productId) return;
    setInput('');
    setDirectOpen(true);
    openingRef.current = true; // handed over by another page: not a Back step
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
    openingRef.current = true; // the page as it was left: not a Back step
    load(() => getTraceProduct(token, id), { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, productsLoading]);

  // Opening one item keeps where the product's activity was (page, tab,
  // filters), so Back returns there exactly (client 2026-12-10).
  const savedRef = useRef(null);
  const openItem = (id, itemId) => {
    if (result?.type === 'product') {
      setParent(result);
      savedRef.current = { actPage, view, flt, ask };
      // Back: to the product's activity, as it was (one step).
      openingRef.current = true;
      // The product as it is now (state set above is not in this closure yet).
      const productResult = result;
      pushBackStep(() => {
        openingRef.current = true;
        const sv = savedRef.current;
        setResult(productResult); setParent(null); setFocus(null);
        if (sv) { setActPage(sv.actPage); setView(sv.view); setFlt(sv.flt); setAsk(sv.ask); }
        savedRef.current = null;
      });
    }
    setActPage(1); setFlt(NO_FILTER); setAsk(''); setFocus(null); setView('activity');
    load(() => getTraceItem(token, id, itemId), { keepParent: true, scroll: false });
  };
  const backToProduct = () => {
    const sv = savedRef.current;
    setResult(parent); setParent(null); setFocus(null);
    if (sv) { setActPage(sv.actPage); setView(sv.view); setFlt(sv.flt); setAsk(sv.ask); }
    savedRef.current = null;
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
  const [ask, setAsk] = useState('');
  // The entry clicked in the list: the map centres on it.
  const [focus, setFocus] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const applyAsk = (r) => {
    const pick = (list, v) => (list.some(([k]) => k === v) ? v : 'all');
    setActPage(1); setFocus(null);
    setFlt({ from: /^\d{4}-\d{2}-\d{2}$/.test(r.from || '') ? r.from : '', to: /^\d{4}-\d{2}-\d{2}$/.test(r.to || '') ? r.to : '', who: pick(WHO, r.who), outcome: pick(OUTCOME, r.outcome), q: String(r.q || '').trim() });
  };
  const clearAsk = () => { setActPage(1); setFlt(NO_FILTER); setAsk(''); setFocus(null); };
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
  const [view, setView] = useState(openCode ? 'copies' : 'journey');
  // Set while an item opens or closes: its view change is part of that step.
  const openingRef = useRef(false);
  const pushBackStep = useBackStep();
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
  // One item (opened from the list or found by its code) shows its history.
  useEffect(() => { if (result?.type === 'item' && view !== 'activity') setView('activity'); }, [result, view]);
  // The product list shows while choosing; afterwards the product bar.
  const [pickingProduct, setPickingProduct] = useState(false);
  // Back in the top bar: from a product to Choose a product (client 2026-12-09).
  // From one item: back to the product's activity as it was; from a
  // product: to Choose a product.
  // An item found from another page (e.g. Suspected copies): back there,
  // as it was (onReturn).
  // Steps on this page (client 2026-12-10): Journey / Activity, the product
  // chooser and an item opened from the product undo in the order made.
  useBackTrail(view, setView, !openingRef.current);
  // Cleared once the opened product or item is on screen (not on mount,
  // where a handed-over product is still loading).
  useEffect(() => { if (result) openingRef.current = false; }, [view, result]);
  // (Before the chooser's step, so 'Change product' then a pick undoes to the
  // chooser first.) The product shown (not while one item is open): Back returns to the
  // product before, or to the chooser when there was none.
  useBackTrail(result?.type === 'item' ? null : (selectedId || ''), (old) => {
    setPickingProduct(false);
    if (old) openProduct(old); else setResult(null);
  }, result?.type !== 'item' && !parent && !openingRef.current, (v) => (v == null ? '__item' : v));
  useBackTrail(pickingProduct, setPickingProduct);
  // An item opened from another page (e.g. Suspected copies): back there.
  usePageBack(result?.type === 'item' && !parent && onReturn ? () => { setInput(''); onReturn(); } : null);
  // This page's own choice (client 2026-12-04): the product shown, or ''
  // when it was left on the products to choose from.
  useEffect(() => {
    if (productsLoading || !products.length || loading) return;
    // Opened from the list of suspected copies: not a choice made here, so
    // Back leads to that list and then to the products.
    if (openCode && selectedId === openCode.productId) return;
    rememberPageProduct('productAnalysis', selectedId && !pickingProduct ? selectedId : '');
  }, [selectedId, pickingProduct, productsLoading, products.length, loading, openCode]);
  const copiesToCheck = (suspects || []).filter(toCheck).length;
  // The lifecycle the brand entered for the product, in order.
  const lifecycle = (result && result.type !== 'list' && result.lifecycle) || [];
  const lifecyclePoints = lifecycle
    .filter((s) => typeof s.latitude === 'number' && typeof s.longitude === 'number')
    .map((s) => ({ lat: s.latitude, lng: s.longitude, color: LIFECYCLE_COLOR, label: `${s.title}: ${s.detail}`, place: s.placeName || '', stage: s.stage || '' }));

  return (
    <Box>
      <PageHeader
        title="Traceability"
        description="Click a product to see where and when it was scanned, handled by your employees or changed owner."
        // One box to type or say what to show, in the top bar (client
        // 2026-12-10): dates, who, what happened, a place or an item.
        actions={result && result.type !== 'list' && view === 'activity' ? (
          <AskField
            value={ask}
            onChange={setAsk}
            placeholder='e.g. "last week in Germany"'
            ariaLabel="Filter the activity"
            canNavigate={false}
            size="small"
            fitPlaceholder
            filterFields={ACTIVITY_FIELDS}
            onFilters={(r) => applyAsk(r)}
            sx={{ '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
          />
        ) : canSeeCopies && !((selectedId && !pickingProduct) || directOpen || loading) ? (
          // No tabs over the products to choose from (client 2026-12-31):
          // every product's suspected copies open from the top bar.
          <Button variant="outlined" startIcon={<GppMaybeOutlinedIcon />} onClick={onOpenAllCopies}>{`Suspected copies${copiesToCheck ? ` (${copiesToCheck})` : ''}`}</Button>
        ) : undefined}
        moreActions={result && result.type !== 'list' ? [{ label: 'Reload', icon: RefreshIcon, onClick: refresh }] : undefined}
      />

      {/* The same product chooser as on every page; its box also looks a
          code up (Find code). Hidden once a product is chosen. */}
      {(selectedId && !pickingProduct) || directOpen || loading ? null : ( /* a pick hides the chooser at once; only the loader shows (2026-12-10) */
        <>
        <ProductChooser
          searchId="activity-search"
          cardInfo={(p) => {
            const n = copiesOf(p._id).filter(toCheck).length;
            const codes = Number(p.total_minted_amount) || 0;
            return [[`${codes.toLocaleString('en-GB')} ${codes === 1 ? 'code' : 'codes'}`, n ? `${n} to check` : ''].filter(Boolean).join(' · ')];
          }}
          query={input}
          onQueryChange={(v) => { setInput(v); setError(''); }}
          placeholder='e.g. "wool coat" or a code'
          onSubmit={(q) => findCode(typeof q === 'string' ? q : input)}
          aiPage="itemSearch"
          actions={(
            <Tooltip title="Look this text up as a code: product master code (PMC), QR link, serial number, RFID or NFC tag, barcode">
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
        </>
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
            {/* One item: no product card and no tabs (client 2026-12-10);
                its codes sit in the history panel, Back returns. */}
            {result.type !== 'item' && <ProductBar
              product={{ ...((products || []).find((p) => p._id === result.product?._id) || {}), ...result.product }}
              onChange={selectedId && !pickingProduct ? () => {
                setPickingProduct(true);
                // Up to the search box and the products to choose from.
                setTimeout(() => document.getElementById('activity-search')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
              } : undefined}
            >
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 0.75 }}>
                {/* "Showing all N items" only on the Activity tab: the Journey is
                    the product's, not its items' (client 2026-12-11). */}
                {(result.type === 'item' || view === 'activity') && (
                  <Chip size="small" color="primary" label={result.type === 'item' ? `Item #${result.item.qrcodeId}` : `Showing all ${result.product.totalCodes} items`} />
                )}
                {result.type === 'item' && <Chip size="small" variant="outlined" label={`Found by: ${result.matchedBy}`} />}
                {result.type === 'item' && result.item.blocked && (
                  <Chip size="small" color="error" label="Marked as suspected copy" title={result.item.blockedNote || undefined} />
                )}
              </Stack>
              {result.type === 'item' && (
                <Box sx={{ mt: 1 }}>
                  <CodeLine label="Product master code (PMC)" value={result.item.pmcCode} />
                  {result.item.identifiers.map((id, i) => (
                    <CodeLine key={`i${i}`} label={IDENTIFIER_LABELS[id.type] || id.type} value={id.value} />
                  ))}
                  {result.item.serials.map((s, i) => (
                    <CodeLine key={`s${i}`} label={`Serial${s.type ? ` (${s.type})` : ''}`} value={s.value} />
                  ))}
                </Box>
              )}
            </ProductBar>}

            {result.type !== 'item' && <BarTabs value={view} onChange={(v) => { setActPage(1); setView(v); }} label="This product"
              tabs={[['journey', 'Journey'], ['activity', `Activity (${filtered ? `${events.length} of ${allEvents.length}` : allEvents.length})`],
                ...(canSeeCopies ? [['copies', 'Suspected copies', copiesOf(result.product?._id).filter(toCheck).length]] : [])]} />}
            {view === 'copies' && result.type !== 'item' ? (
              copiesError && !suspects ? <Alert severity="info">{copiesError}</Alert>
                : !suspects ? <Loader label="Checking this product’s codes…" />
                  : (
                    <ProductCopies key={result.product?._id} token={token} rows={copiesOf(result.product?._id)} totalCodes={result.product?.totalCodes}
                      canBlock={canBlock} chosen={copyCode} onChoose={setCopyCode} onChanged={reloadCopies} />
                  )
            ) : (<>
            {/* Under the product: its journey as a list (a third) and the
                map (two thirds), both as tall as the window leaves, so the
                page needs no scrolling (client 2026-12-03). */}
            {/* Small laptops: the lifecycle a little wider, the map a little narrower (client 2026-12-05). */}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: view === 'activity' ? 'minmax(0, 1.25fr) minmax(0, 1.75fr)' : 'minmax(0, 1fr) minmax(0, 2fr)' }, '@media (min-width:1200px) and (max-width:1366px)': { gridTemplateColumns: view === 'activity' ? 'minmax(0, 1.4fr) minmax(0, 1.6fr)' : 'minmax(0, 1.3fr) minmax(0, 1.7fr)' }, gap: 2, alignItems: 'stretch' }}>
              {view === 'activity' ? (
              <Box sx={{ ...PANEL_SX, display: 'flex', flexDirection: 'column', minHeight: 0, maxHeight: { lg: MAP_PANEL_H } }}>
                <Typography variant="h6" component="h3">{result.type === 'item' ? `${result.product?.name || 'Item'} · item #${result.item.qrcodeId}` : 'Activity'}</Typography>
                {result.type === 'item' ? (
                  <Box sx={{ mb: 1.25 }}>
                    <Typography variant="body2" color="text.secondary">This item only, newest first.</Typography>
                    <CodeLine label="Product master code (PMC)" value={result.item.pmcCode} />
                    {result.item.identifiers.map((id, i) => (
                      <CodeLine key={`i${i}`} label={IDENTIFIER_LABELS[id.type] || id.type} value={id.value} />
                    ))}
                    {result.item.blocked && <Chip size="small" color="error" label="Marked as suspected copy" title={result.item.blockedNote || undefined} sx={{ mt: 0.5 }} />}
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
                    {`All ${result.product?.totalCodes ?? ''} items, newest first.`.replace('All  items', 'All items')}
                  </Typography>
                )}
                <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1, minHeight: 32 }}>
                  {filtered ? (
                    <>
                      <Typography variant="body2" color="text.secondary" noWrap sx={{ minWidth: 0, flexShrink: 1 }} title={filterSummary(flt)}>{filterSummary(flt)}</Typography>
                      <Button size="small" startIcon={<RestartAltIcon />} onClick={clearAsk} sx={{ mr: 'auto', flexShrink: 0 }}>Show all</Button>
                    </>
                  ) : <Box sx={{ mr: 'auto' }} />}
                  {/* The count alone when it all fits on one page (client 2026-12-09). */}
                  <Typography variant="body2" color="text.secondary">
                    {!events.length ? '' : events.length > actFit ? `${(actPage - 1) * actFit + 1}–${Math.min(actPage * actFit, events.length)} of ${events.length}` : `${events.length} ${events.length === 1 ? 'entry' : 'entries'}`}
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
                    onSelect={(ev) => { setSelectedEvent(ev); if (typeof ev.place?.latitude === 'number' && typeof ev.place?.longitude === 'number') setFocus({ lat: ev.place.latitude, lng: ev.place.longitude, t: Date.now() }); }}
                    selected={selectedEvent}
                    emptyText={filtered ? 'Nothing matches this. Please try other words, or show everything.' : undefined}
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
                      const StepIcon = lifecycleIcon(s);
                      return (
                        <Box component="li" key={i} sx={{ display: 'flex', gap: 1.25, position: 'relative', pb: i < lifecycle.length - 1 ? 1.5 : 0 }}>
                          {i < lifecycle.length - 1 && <Box sx={{ position: 'absolute', left: 16, top: 34, bottom: 0, width: 2, bgcolor: LIFECYCLE_COLOR, opacity: 0.3 }} />}
                          <Box sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: '#fff', border: `1.5px solid ${LIFECYCLE_COLOR}`, boxSizing: 'border-box', color: LIFECYCLE_COLOR, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, position: 'relative', zIndex: 1 }}>
                            <StepIcon sx={{ fontSize: 17 }} />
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

                </Box>
                {(view === 'activity' ? mapPoints.length : lifecyclePoints.length) ? (
                  <Suspense fallback={<Loader label="Loading the map…" />}>
                    {/* Journey: its journey only; Activity: the recorded
                        activity only (client 2026-12-09). */}
                    <ItemMap key={view} points={view === 'activity' ? mapPoints : []} lifecycle={view === 'journey' ? lifecyclePoints : []} height={MAP_H} focus={view === 'activity' ? focus : null} />
                  </Suspense>
                ) : (
                  <Typography color="text.secondary">{view === 'journey' ? 'No journey places entered yet. Add them in the product’s Journey part.' : filtered ? 'No activity with a place matches these filters.' : 'No activity with a place yet. Located scans, work steps and transfers of this product appear here.'}</Typography>
                )}
              </Box>
            </Box>
            </>)}
          </Box>
        )}
      </Box>
    </Box>
  );
}
