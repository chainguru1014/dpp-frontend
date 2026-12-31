import React, { useEffect, useState } from 'react';
import LinkIcon from '@mui/icons-material/Link';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import { Box, Dialog, DialogContent, IconButton, Tooltip, Typography } from '@mui/material';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useFitGrid } from '../../hooks/useFitRows';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DownloadIcon from '@mui/icons-material/Download';
import qrcode from 'qrcode';
import { notifySuccess } from '../../utils/feedbackBus';
import { downloadQrImage } from './CodeList';
import RemoveButton from '../../components/RemoveButton';

// The code pictures on the cards (client 2026-12-09: 8 cards a row).
const THUMB = 64;
// A QR picture for a code card.
export const QrThumb = ({ data, size = THUMB }) => {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let alive = true;
    qrcode.toDataURL(String(data || ''), { margin: 1, width: 160 }).then((url) => { if (alive) setSrc(url); }).catch(() => {});
    return () => { alive = false; };
  }, [data]);
  return src
    ? <Box component="img" src={src} alt="" sx={{ width: size, height: size, flex: 'none', border: '1px solid #e3e8ef', borderRadius: '8px', bgcolor: '#fff', display: 'block' }} />
    : <Box sx={{ width: size, height: size, flex: 'none', borderRadius: '8px', bgcolor: '#f2f5f9' }} />;
};

// A picture (barcode image) or an icon (RFID / NFC) in the same 44 px box.
export const ImageThumb = ({ src, icon: Icon, wide = false, size = THUMB }) => (
  <Box sx={{ width: wide ? Math.round(size * 1.6) : size, height: size, flex: 'none', border: '1px solid #e3e8ef', borderRadius: '8px', bgcolor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
    {src ? <Box component="img" src={src} alt="" sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      : Icon ? <Icon sx={{ color: '#1b4f72', fontSize: 30 }} /> : null}
  </Box>
);

// Codes as a table, one row each, the same for every code type on Generate
// Code (QR, Security QR, GS1 Digital Link, RFID, NFC, Barcode): the code with
// its picture, its number, whether it is printed, and Copy / Download /
// Remove.
//   rows: [{ key, thumb, code, sub, number, printed, onDelete, downloadUrl, downloadName, downloadQr }]
//   downloadQr: the QR's content; Download makes its picture on click.
// The big picture of a code (QR or barcode), with its text and Copy.
function CodePreview({ open, onClose, qr, src, title, onCopy }) {
  const [qrSrc, setQrSrc] = useState('');
  useEffect(() => {
    if (!open || !qr) return;
    qrcode.toDataURL(String(qr), { margin: 2, width: 420 }).then(setQrSrc).catch(() => {});
  }, [open, qr]);
  const img = qr ? qrSrc : src;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '20px' } }}>
      <IconButton aria-label="Close" onClick={onClose} sx={{ position: 'absolute', top: 8, right: 8 }}><CloseIcon /></IconButton>
      <DialogContent sx={{ pt: 5, textAlign: 'center' }}>
        {img && <Box component="img" src={img} alt="" sx={{ width: '100%', maxWidth: qr ? 320 : 360, height: 'auto', imageRendering: 'pixelated', bgcolor: '#fff' }} />}
        <Box sx={{ mt: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
          <Typography sx={{ fontFamily: 'Consolas, monospace', fontSize: 13.5, wordBreak: 'break-all' }}>{title}</Typography>
          <IconButton size="small" aria-label="Copy" onClick={onCopy}><ContentCopyIcon fontSize="small" /></IconButton>
        </Box>
      </DialogContent>
    </Dialog>
  );
}

// A small copy button after a value.
const CopyBtn = ({ text, label, onCopy, icon: Icon = ContentCopyIcon }) => (
  <Tooltip title={`Copy ${label}`}>
    <IconButton size="small" aria-label={`Copy ${label}`} onClick={(e) => { e.stopPropagation(); onCopy(text); }} sx={{ p: 0.5, flex: 'none', color: '#1b4f72' }}>
      <Icon sx={{ fontSize: 18 }} />
    </IconButton>
  </Tooltip>
);

// What a code tab shows before it has any codes (client 2026-12-04): the
// type's icon in a soft blue circle, a short title and what to do next, in
// a light dashed box where the table will be.
export function CodeEmptyState({ icon: Icon, title, text }) {
  return (
    <Box sx={{ border: '1px dashed #cfd8e3', borderRadius: '24px', bgcolor: '#fafbfd', px: 3, py: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 1 }}>
      {Icon && (
        <Box sx={{ width: 56, height: 56, borderRadius: '50%', bgcolor: '#eaf2fb', color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 0.5 }}>
          <Icon sx={{ fontSize: 28 }} />
        </Box>
      )}
      <Typography sx={{ fontSize: 17, fontWeight: 300, color: '#16324a' }}>{title}</Typography>
      {text && <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 460 }}>{text}</Typography>}
    </Box>
  );
}

// Codes per page on Generate codes: 8 cards a row (client 2026-12-09), and
// as many rows as fit the window under them (measured from the first card).
export const CODES_PER_PAGE = 16;
export function useCodesPerPage() {
  // Each card one size, about as tall as wide (client 2026-12-09); the
  // window decides how many columns and rows fit.
  // Low windows (1280 x 720): a little lower, so two rows show under the tabs.
  const low = useMediaQuery('(max-height:800px)');
  const fit = useFitGrid({ itemW: 164, itemH: low ? 148 : 164, gap: 8, below: 18 + 28, maxGrow: 24 });
  return [fit.ref, Math.max(1, fit.perPage), fit];
}

// Codes as cards, 8 to a row, the same for every code type on Generate codes
// (QR, Security QR, GS1 Digital Link, RFID, NFC, Barcode; client
// 2026-12-09, as the original pictures): the code's picture (click: large),
// the code with Copy, its number, printed or not, Download and Remove.

export default function CodeTable({ rows = [], copyNoun = 'code', listRef, fit }) {
  const [preview, setPreview] = useState(null);
  if (!rows.length) return null;
  const copy = (text) => {
    try {
      navigator.clipboard.writeText(text);
      notifySuccess('Copied.');
    } catch (e) { /* clipboard blocked */ }
  };
  return (
    <Box ref={listRef} sx={fit ? fit.gridSx(rows.length) : { display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))', md: 'repeat(8, minmax(0, 1fr))' }, gap: 1.25 }}>
      {rows.map((row) => {
        // One clear card for every code type (client 2026-12-10): the item
        // number and whether it is printed on top, the code's picture, the
        // product master code, PMC (and the code itself for tags and barcodes), then the
        // actions under a fine line.
        const parts = String(row.number || '').split(' · ');
        const itemNo = parts[0] && parts[0].startsWith('#') ? parts[0] : '';
        const isLink = !!row.previewQr;
        return (
        <Box key={row.key} sx={{ minWidth: 0, overflow: 'hidden', ...(fit ? {} : { aspectRatio: '1 / 1' }), display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 0.4, p: 1, pb: 0.5, bgcolor: '#fff', border: '1px solid #e3e8ef', borderRadius: '16px', transition: 'box-shadow .15s', '&:hover': { boxShadow: '0 6px 18px rgba(31,51,97,0.10)' } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minHeight: 20 }}>
            <Typography sx={{ fontSize: 13, color: '#16324a', fontWeight: 400 }}>{itemNo || ' '}</Typography>
            {row.printed != null && (
              <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.5 }} title={row.printed ? 'This code has been printed' : 'Not printed yet'}>
                <Box sx={{ width: 7, height: 7, borderRadius: '50%', ...(row.printed ? { bgcolor: '#1b4f72' } : { border: '1.5px solid #9aa6b2' }) }} />
                <Typography sx={{ fontSize: 11.5, color: row.printed ? '#1b4f72' : '#7a8794' }}>{row.printed ? 'Printed' : 'Not printed'}</Typography>
              </Box>
            )}
          </Box>
          <Box sx={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {(row.previewQr || row.previewSrc) ? (
              <Box component="button" type="button" onClick={() => setPreview(row)} aria-label={`Show the code for ${row.code}`} sx={{ p: 0, border: 0, bgcolor: 'transparent', cursor: 'zoom-in', borderRadius: '8px', '&:hover': { boxShadow: '0 0 0 2px #2f80c8' } }}>
                {row.thumb}
              </Box>
            ) : row.thumb}
          </Box>
          {/* The code itself; a link shortened in the middle, its start and
              end kept (client 2026-12-10: "https://sss...sss"). More room
              above it, the product master code (PMC) close under it (client 2026-12-11). */}
          <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, mt: 0.75 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 0 }}>
            {/* Every code (link, tag number, barcode): its real start and end,
                "…" in the middle only when the card is too narrow
                (client 2026-12-10). */}
            <Box title={row.code} sx={{ display: 'flex', minWidth: 0, maxWidth: '100%', fontFamily: 'Consolas, monospace', fontSize: 11.5, color: '#1c2430', lineHeight: 1.3 }}>
              <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{String(row.code).length > 12 ? String(row.code).slice(0, -8) : String(row.code)}</Box>
              {String(row.code).length > 12 && <Box component="span" sx={{ flex: 'none', whiteSpace: 'nowrap' }}>{String(row.code).slice(-8)}</Box>}
            </Box>
          </Box>
          {!!row.pmc && (
            <Typography noWrap sx={{ fontFamily: 'Consolas, monospace', fontSize: 11.5, color: '#5f6b78', textAlign: 'center', minWidth: 0, lineHeight: 1.3 }} title={`Product master code (PMC): ${row.pmc}`}>{row.pmc}</Typography>
          )}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.25, borderTop: '1px solid #eef1f5', pt: 0.25, mt: 0.25 }}>
            <CopyBtn text={row.code} label={`the ${copyNoun}`} onCopy={copy} icon={isLink ? LinkIcon : ContentCopyIcon} />
            {!!row.pmc && <CopyBtn text={row.pmc} label="the product master code (PMC)" onCopy={copy} icon={BadgeOutlinedIcon} />}
            {row.downloadUrl && (
              <Tooltip title="Download the picture">
                <IconButton size="small" component="a" href={row.downloadUrl} download={row.downloadName || 'code.png'} aria-label={`Download the picture of ${row.code}`} sx={{ p: 0.5, color: '#1b4f72' }}><DownloadIcon sx={{ fontSize: 18 }} /></IconButton>
              </Tooltip>
            )}
            {!row.downloadUrl && row.downloadQr && (
              <Tooltip title="Download the picture">
                <IconButton size="small" onClick={() => downloadQrImage(row.downloadQr, row.downloadName || 'qr-code.png')} aria-label={`Download the picture of ${row.code}`} sx={{ p: 0.5, color: '#1b4f72' }}><DownloadIcon sx={{ fontSize: 18 }} /></IconButton>
              </Tooltip>
            )}
            {row.onDelete && (
              <RemoveButton what="this code" label="Remove this code" confirm={false} iconSize={18} sx={{ p: 0.5 }} onRemove={row.onDelete} />
            )}
          </Box>
        </Box>
        );
      })}
      <CodePreview
        open={!!preview}
        onClose={() => setPreview(null)}
        qr={preview?.previewQr}
        src={preview?.previewSrc}
        title={preview?.code || ''}
        onCopy={() => preview && copy(preview.code)}
      />
    </Box>
  );
}
