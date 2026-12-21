import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Chip, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SpaIcon from '@mui/icons-material/SpaOutlined';
import EnergySavingsLeafIcon from '@mui/icons-material/EnergySavingsLeaf';
import StraightenIcon from '@mui/icons-material/StraightenOutlined';
import WaterDropIcon from '@mui/icons-material/WaterDropOutlined';
import ShieldIcon from '@mui/icons-material/ShieldOutlined';
import QrCodeIcon from '@mui/icons-material/QrCode2';
import EditIcon from '@mui/icons-material/Edit';
import PhoneIphoneIcon from '@mui/icons-material/PhoneIphone';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import RefreshIcon from '@mui/icons-material/Refresh';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import { getFileUrl, getSizedFileUrl, getProductTransfers, getYoutubeVideoId, isVideoFileUrl } from '../../helper';
import MediaLightbox from '../../components/MediaLightbox';
import { METHOD_LABELS, StatusChip } from '../trace/TracePage';
import useSmallLaptop from '../../hooks/useSmallLaptop';

// Products page, a product chosen (client design 2026-11-24):
//  - a card: the brand, the product's name and line, its key facts with
//    icons, and four photos in a row that move with < > — under them Edit
//    product, Preview product, Generate code and Remove;
//  - its ownership history: date range, status, method and search filters
//    over a table of transfers (time, product, from, to, method).
const FACTS = [
  ['material', SpaIcon, 'Material'],
  ['fit', StraightenIcon, 'Fit'],
  ['wash', WaterDropIcon, 'Wash'],
  ['durability', ShieldIcon, 'Durability'],
];
const ymd = (d) => {
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? '' : `${x.getFullYear()}/${String(x.getMonth() + 1).padStart(2, '0')}/${String(x.getDate()).padStart(2, '0')}`;
};
const hm = (d) => {
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? '' : `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
};

// The ownership-transfer list under the product is hidden (client request
// 2026-11-25); set to true to show it again.
const SHOW_TRANSFERS = false;

// actionsLeft: the buttons in the left column under the facts, two a row
// (consumers, client 2026-11-28) instead of under the photos.
// One height for the four buttons under the photos (client 2026-12-03).
const BTN_H = 44;

// One line of text at the largest size (up to `max`) that fits its box.
function FitLine({ text, max = 26, min = 14, sx }) {
  const ref = useRef(null);
  const [size, setSize] = useState(max);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      const w = el.clientWidth;
      if (!w) return;
      const cs = window.getComputedStyle(el);
      const ctx = (fit.c || (fit.c = document.createElement('canvas'))).getContext('2d');
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily}`;
      const at100 = ctx.measureText(text).width + (parseFloat(cs.letterSpacing) || 0) * text.length;
      const next = Math.max(min, Math.min(max, Math.floor(((w - 2) * 100) / Math.max(1, at100) * 10) / 10));
      setSize((o) => (Math.abs(o - next) > 0.2 ? next : o));
    };
    fit();
    if (document.fonts?.ready) document.fonts.ready.then(fit).catch(() => {});
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, max, min]);
  return <Typography ref={ref} title={text} sx={{ ...sx, fontSize: size, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{text}</Typography>;
}

// codesLabel: "View codes" for the super admin, who cannot make codes.
// allUnderPhotos: every button in one row under the photos (super admin).
export default function ProductShowcase({ product, onEdit, onPreview, onCodes, onAnalyze, onRemove, onChange, onSustainability, actionsLeft = false, codesLabel = 'Generate codes', allUnderPhotos = false }) {
  // Small laptops (client 2026-12-05): the text 2/5 and three photos 3/5 of
  // the card, the photos as tall as the text; Edit and Preview side by side
  // under the text, the other buttons one under each photo.
  const small = useSmallLaptop() && !actionsLeft;
  const PER_ROW = small ? 3 : 4;
  // Photos, then videos (as in the app); each tile says which it is with an
  // icon at its bottom right (client 2026-11-26).
  const images = useMemo(() => {
    // slide: what the full-screen viewer (MediaLightbox) shows for it.
    const photos = (Array.isArray(product?.images) ? product.images : []).filter((x) => typeof x === 'string' && x.trim())
      .map((x) => ({ kind: 'image', src: getSizedFileUrl(x, 320), slide: { type: 'image', src: x } }));
    const videos = (Array.isArray(product?.videos) ? product.videos : []).map((v) => {
      const url = typeof v === 'string' ? v : v?.url || '';
      const description = (typeof v === 'object' && v?.description) || '';
      const poster = typeof v === 'object' && v?.poster ? getSizedFileUrl(v.poster, 320) : '';
      const yt = getYoutubeVideoId(url);
      if (yt) return { kind: 'video', src: poster || `https://img.youtube.com/vi/${yt}/hqdefault.jpg`, slide: { type: 'video', video: { url, description, videoId: yt, fileUrl: '' } } };
      if (isVideoFileUrl(url)) return { kind: 'video', src: poster, file: getFileUrl(url), slide: { type: 'video', video: { url, description, videoId: '', fileUrl: url } } };
      return null;
    }).filter(Boolean);
    return [...photos, ...videos];
  }, [product]);
  const [start, setStart] = useState(0);
  useEffect(() => { setStart(0); }, [product?._id]);
  // A photo or video clicked: shown on the whole screen (close with X).
  const [viewAt, setViewAt] = useState(-1);
  const slides = useMemo(() => images.map((m) => m.slide), [images]);
  const shown = [0, 1, 2, 3].slice(0, PER_ROW).map((k) => (images.length ? images[(start + k) % images.length] : null)).slice(0, Math.min(PER_ROW, Math.max(1, images.length)));
  const step = (d) => setStart((s) => (images.length ? (s + d + images.length) % images.length : 0));

  const brand = product?.brandInfo || {};
  // The text block's height, for the photos beside it.
  const infoRef = useRef(null);
  const [infoH, setInfoH] = useState(0);
  useLayoutEffect(() => {
    const el = infoRef.current;
    if (!el) return undefined;
    const update = () => { const h = Math.round(el.getBoundingClientRect().height); setInfoH((o) => (Math.abs(o - h) > 2 ? h : o)); };
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const facts = product?.detailFacts || {};
  const buttons = [
    // Edit Product sits in the left column under the facts (client
    // 2026-12-03); under the photos: Preview, Generate codes, Analyze, Remove.
    actionsLeft && onEdit && { label: 'Edit product', icon: <EditIcon fontSize="small" />, onClick: onEdit, primary: true },
    onPreview && { label: 'Preview product', icon: <PhoneIphoneIcon fontSize="small" />, onClick: onPreview },
    onCodes && { label: codesLabel, icon: <QrCodeIcon fontSize="small" />, onClick: onCodes },
    // Opens Product analysis: where its items went and what was done with
    // them (client 2026-12-11: named after the page it opens).
    onAnalyze && { label: 'Product analysis', icon: <TravelExploreIcon fontSize="small" />, onClick: onAnalyze },
    onSustainability && { label: 'Sustainability', icon: <EnergySavingsLeafIcon fontSize="small" />, onClick: onSustainability },
    onRemove && { label: 'Remove', icon: <DeleteOutlineIcon fontSize="small" />, onClick: onRemove, danger: true },
  ].filter(Boolean);
  // Small laptops: Preview sits beside Edit, under the text.
  // Edit and Preview under the text, the rest under the photos (client
  // 2026-12-09), each set on one line.
  const leftButtons = allUnderPhotos ? [] : [
    onEdit && { label: 'Edit product', icon: <EditIcon fontSize="small" />, onClick: onEdit },
    onPreview && { label: 'Preview product', icon: <PhoneIphoneIcon fontSize="small" />, onClick: onPreview },
  ].filter(Boolean);
  // A free place beside Preview (no Edit, e.g. a working employee): the next
  // button moves there, the same width (client 2026-12-11).
  const besidePreview = buttons.find((b) => b.label === 'Product analysis' || b.label === 'Sustainability');
  if (!allUnderPhotos && !actionsLeft && leftButtons.length === 1 && besidePreview) leftButtons.push(besidePreview);
  const underPhotos = buttons.filter((b) => !leftButtons.some((l) => l.label === b.label));
  // No buttons under the photos: the photos fill the card's whole height,
  // down to the foot of the buttons on the left (client 2026-12-11).
  const leftRowRef = useRef(null);
  const [leftRowH, setLeftRowH] = useState(0);
  useLayoutEffect(() => {
    const el = leftRowRef.current;
    if (!el) return undefined;
    const update = () => { const h = Math.round(el.getBoundingClientRect().height); setLeftRowH((o) => (Math.abs(o - h) > 2 ? h : o)); };
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  });
  const photosH = infoH ? infoH + (!actionsLeft && !underPhotos.length ? leftRowH : 0) : 0;

  // Ownership history
  const [rows, setRows] = useState(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [q, setQ] = useState('');
  const load = async () => {
    if (!SHOW_TRANSFERS || !product?._id) return;
    setRows(null);
    const res = await getProductTransfers(product._id);
    setRows(res?.data || []);
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [product?._id]);
  const filtered = (rows || []).filter((r) => {
    const t = new Date(r.createdAt).getTime();
    if (from && t < new Date(`${from}T00:00:00`).getTime()) return false;
    if (to && t > new Date(`${to}T23:59:59`).getTime()) return false;
    if (status && r.status !== status) return false;
    if (method && r.method !== method) return false;
    const text = `${r.from_owner?.name || ''} ${r.to_owner?.name || ''} ${product?.name || ''}`.toLowerCase();
    return !q.trim() || text.includes(q.trim().toLowerCase());
  });
  const methods = [...new Set((rows || []).map((r) => r.method).filter(Boolean))];

  return (
    <Box>
      <Paper sx={{ p: 2.5, mb: 2, borderRadius: '20px' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 2fr)' }, gap: 2.5, alignItems: 'stretch' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column' }}>
            {/* The text block: the photos beside it are as tall as it is
                (client 2026-12-09). */}
            <Box ref={infoRef}>
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2 }}>
              {brand.logoUrl && <Box component="img" src={getSizedFileUrl(brand.logoUrl, 48)} alt="" sx={{ width: 40, height: 40, objectFit: 'contain' }} />}
              <Box>
                <Typography sx={{ fontWeight: 300, letterSpacing: 2, fontSize: 15, color: 'primary.main' }}>{String(brand.name || '').toUpperCase()}</Typography>
                {!!brand.tagline && <Typography sx={{ fontSize: 10.5, letterSpacing: 1.5, color: 'primary.main' }}>{String(brand.tagline).toUpperCase()}</Typography>}
              </Box>
            </Stack>
            {/* One line, as large as fits (client 2026-12-09). */}
            <FitLine text={String(product?.name || '').toUpperCase()} max={26} min={15} sx={{ fontWeight: 300, lineHeight: 1.15, color: '#0f2a4a' }} />
            <Typography sx={{ fontSize: 17, color: 'primary.main', mt: 0.5, pb: 1.5, mb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>{product?.model || product?.productType || ''}</Typography>
            <Stack spacing={1.1}>
              {FACTS.filter(([k]) => facts[k]).map(([k, Icon, label]) => (
                <Stack key={k} direction="row" spacing={1.25} alignItems="center">
                  <Icon sx={{ color: 'primary.main', fontSize: 21 }} />
                  <Typography sx={{ fontSize: 14.5 }}>{label}: {facts[k]}</Typography>
                </Stack>
              ))}
              <Stack direction="row" spacing={1.25} alignItems="center">
                <QrCodeIcon sx={{ color: 'primary.main', fontSize: 21 }} />
                <Typography sx={{ fontSize: 14.5 }}>Traceable product identity</Typography>
              </Stack>
            </Stack>
            </Box>
            {actionsLeft && buttons.length > 0 && (
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.25, mt: 2.5 }}>
                {buttons.map((b) => (
                  <ButtonBase key={b.label} onClick={b.onClick}
                    sx={{ height: BTN_H, borderRadius: `${BTN_H / 2}px`, gap: 0.6, fontSize: 14.5, '& .MuiSvgIcon-root': { fontSize: 18 }, border: '1px solid', borderColor: 'primary.main', color: 'primary.main', '&:hover': { bgcolor: '#eef5fd' } }}>
                    {b.icon}{b.label}
                  </ButtonBase>
                ))}
              </Box>
            )}
            {onChange && <Button variant="contained" fullWidth startIcon={<SwapHorizIcon />} onClick={onChange} sx={{ mt: 2.5, maxWidth: 300 }}>Change product</Button>}
            {/* Edit Product at the foot of the left column, level with the
                buttons under the photos. */}
            {(onEdit || onPreview) && (
              // The same 12 px gap as the buttons under the photos, so both
              // rows line up at every window size (client 2026-12-10).
              <Box ref={leftRowRef} sx={{ mt: 'auto', pt: 1.5, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.5 }}>
                {leftButtons.map((b) => (
                  <ButtonBase key={b.label} onClick={b.onClick}
                    sx={{ width: '100%', height: BTN_H, borderRadius: `${BTN_H / 2}px`, gap: 0.6, fontSize: 14.5, '& .MuiSvgIcon-root': { fontSize: 18 }, border: '1px solid', borderColor: 'primary.main', color: 'primary.main', bgcolor: 'transparent', '&:hover': { bgcolor: '#eef5fd' } }}>
                    {b.icon}{b.label}
                  </ButtonBase>
                ))}
              </Box>
            )}
            {false && !actionsLeft && !small && onEdit && (
              // Outlined like the buttons under the photos (client 2026-12-04).
              <ButtonBase onClick={onEdit}
                sx={{ mt: 'auto', width: '100%', height: BTN_H, borderRadius: `${BTN_H / 2}px`, gap: 0.6, fontSize: 14.5, '& .MuiSvgIcon-root': { fontSize: 18 }, border: '1px solid', borderColor: 'primary.main', color: 'primary.main', bgcolor: 'transparent', '&:hover': { bgcolor: '#eef5fd' } }}>
                <EditIcon fontSize="small" />Edit product
              </ButtonBase>
            )}
          </Box>

          {/* Four photos; < > move along one at a time (round the end). Each
              button sits under its photo. */}
          <Box sx={{ position: 'relative', ...(small ? { display: 'flex', flexDirection: 'column' } : {}) }}>
            {/* Small laptops: the photos fill the height the text gives them. */}
            <Box sx={small ? { flex: 1, minHeight: 140, position: 'relative' } : { position: 'relative' }} style={!small && photosH ? { height: photosH } : undefined}>
            <Box sx={small
              ? { position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.5 }
              : { display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 1.5, ...(infoH ? { position: 'absolute', inset: 0 } : {}) }}>
              {shown.map((img, k) => (
                <Box key={`${start}-${k}`} sx={small || infoH ? { minHeight: 0 } : undefined}>
                  <Box
                    component={img ? 'button' : 'div'}
                    type={img ? 'button' : undefined}
                    onClick={img ? () => setViewAt((start + k) % images.length) : undefined}
                    aria-label={img ? `Show ${img.kind === 'video' ? 'video' : 'photo'} ${((start + k) % images.length) + 1} full screen` : undefined}
                    sx={{ position: 'relative', width: '100%', p: 0, font: 'inherit', cursor: img ? 'zoom-in' : 'default', ...(small || infoH ? { height: '100%' } : { aspectRatio: '3 / 4.4' }), borderRadius: 2, overflow: 'hidden', border: '1px solid', borderColor: 'divider', bgcolor: '#eef1f4', display: 'block' }}>
                    {img && img.src && <Box component="img" src={img.src} alt={`${product?.name || ''} ${k + 1}`} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                    {img && !img.src && img.file && <Box component="video" src={img.file} muted preload="metadata" playsInline sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', bgcolor: '#000' }} />}
                    {/* Only videos carry a badge (client 2026-12-03): a photo needs none. */}
                    {img && img.kind === 'video' && (
                      <Box aria-label="Video" title="Video"
                        sx={{ position: 'absolute', right: 8, bottom: 8, width: 30, height: 30, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.15)' }}>
                        <PlayArrowIcon sx={{ fontSize: 20, color: '#1c1c1e' }} />
                      </Box>
                    )}
                  </Box>
                </Box>
              ))}
            </Box>
            </Box>
            {/* The buttons in their own row under the photos (client
                2026-11-30: with fewer than four photos some disappeared). */}
            {!actionsLeft && underPhotos.length > 0 && (
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: `repeat(${underPhotos.length}, minmax(0, 1fr))` }, gap: 1.5, mt: 1.5 }}>
                {underPhotos.map((b) => (b.primary ? (
                  // The New product button's gradient.
                  <Button key={b.label} variant="contained" fullWidth startIcon={b.icon} onClick={b.onClick} sx={{ height: BTN_H }}>{b.label}</Button>
                ) : (
                  <ButtonBase
                    key={b.label}
                    onClick={b.onClick}
                    sx={{
                      width: '100%', height: BTN_H, borderRadius: `${BTN_H / 2}px`, gap: 0.6, fontSize: 14.5, '& .MuiSvgIcon-root': { fontSize: 18 },
                      // Remove in the same dark blue as every remove control (client 2026-12-10).
                      border: '1px solid', borderColor: 'primary.main', color: 'primary.main', bgcolor: 'transparent', '&:hover': { bgcolor: '#eef5fd' },
                    }}
                  >
                    {b.icon}{b.label}
                  </ButtonBase>
                )))}
              </Box>
            )}
            {images.length > PER_ROW && (
              <>
                <IconButton aria-label="Previous photo" onClick={() => step(-1)} sx={{ position: 'absolute', left: -14, top: small ? '42%' : '38%', bgcolor: '#fff', boxShadow: 2, '&:hover': { bgcolor: '#fff' } }}><ChevronLeftIcon /></IconButton>
                <IconButton aria-label="Next photo" onClick={() => step(1)} sx={{ position: 'absolute', right: -14, top: small ? '42%' : '38%', bgcolor: '#fff', boxShadow: 2, '&:hover': { bgcolor: '#fff' } }}><ChevronRightIcon /></IconButton>
              </>
            )}
          </Box>
        </Box>
      </Paper>

      <MediaLightbox open={viewAt >= 0} slides={slides} index={Math.max(0, viewAt)} onClose={() => setViewAt(-1)} />

      {SHOW_TRANSFERS && (<>
      {/* The filters on one line. */}
      <Paper sx={{ p: 1.5, mb: 2, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: { xs: 'wrap', lg: 'nowrap' } }}>
        <TextField size="small" type="date" label="From" InputLabelProps={{ shrink: true }} value={from} onChange={(e) => setFrom(e.target.value)} sx={{ width: 160, flexShrink: 0 }} />
        <TextField size="small" type="date" label="To" InputLabelProps={{ shrink: true }} value={to} onChange={(e) => setTo(e.target.value)} sx={{ width: 160, flexShrink: 0 }} />
        <TextField size="small" select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ width: 150, flexShrink: 0 }}>
          <MenuItem value="">All</MenuItem>
          {['pending', 'confirmed', 'rejected', 'cancelled'].map((x) => <MenuItem key={x} value={x}><StatusChip status={x} /></MenuItem>)}
        </TextField>
        <TextField size="small" select label="Method" value={method} onChange={(e) => setMethod(e.target.value)} sx={{ width: 150, flexShrink: 0 }}>
          <MenuItem value="">All</MenuItem>
          {methods.map((m) => <MenuItem key={m} value={m}>{METHOD_LABELS[m] || m}</MenuItem>)}
        </TextField>
        <TextField size="small" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} sx={{ flex: 1, minWidth: 180 }} />
        <IconButton aria-label="Reload" onClick={load} color="primary"><RefreshIcon /></IconButton>
      </Paper>

      <Paper sx={{ p: 0, overflow: 'hidden' }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Time</TableCell>
              <TableCell>Product</TableCell>
              <TableCell>From (owner)</TableCell>
              <TableCell>To (buyer)</TableCell>
              <TableCell>Method</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows == null ? (
              <TableRow><TableCell colSpan={6}><Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>Loading…</Typography></TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6}><Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>{rows.length ? 'No transfers match the filters.' : 'No ownership changes for this product yet.'}</Typography></TableCell></TableRow>
            ) : filtered.map((r) => (
              <TableRow key={r._id} hover>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{ymd(r.createdAt)}&nbsp;&nbsp;&nbsp;{hm(r.createdAt)}</TableCell>
                <TableCell>{String(product?.name || '').toUpperCase()}</TableCell>
                <TableCell>{r.from_owner?.name || '—'}</TableCell>
                <TableCell>{r.to_owner?.name || '—'}</TableCell>
                <TableCell>{METHOD_LABELS[r.method] || r.method || '—'}</TableCell>
                <TableCell><StatusChip status={r.status} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
      </>)}
    </Box>
  );
}
