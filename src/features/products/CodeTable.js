import React, { useEffect, useState } from 'react';
import { Box, Chip, Dialog, DialogContent, IconButton, Tooltip, Typography, useMediaQuery } from '@mui/material';
import useFitRows from '../../hooks/useFitRows';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DownloadIcon from '@mui/icons-material/Download';
import qrcode from 'qrcode';
import { notifySuccess } from '../../utils/feedbackBus';
import { downloadQrImage } from './CodeList';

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
const CopyBtn = ({ text, label, onCopy }) => (
  <Tooltip title={`Copy ${label}`}>
    <IconButton size="small" aria-label={`Copy ${label}`} onClick={(e) => { e.stopPropagation(); onCopy(text); }} sx={{ ml: 0.25, p: 0.25, flex: 'none' }}>
      <ContentCopyIcon sx={{ fontSize: 14 }} />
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
  const four = useMediaQuery('(min-width:600px)');
  const eight = useMediaQuery('(min-width:900px)');
  const perRow = eight ? 8 : four ? 4 : 2;
  const [listRef, rows, cardH] = useFitRows(167, 10, 18 + 28, 1, true);
  return [listRef, perRow * rows, cardH];
}

// Codes as cards, 8 to a row, the same for every code type on Generate codes
// (QR, Security QR, GS1 Digital Link, RFID, NFC, Barcode; client
// 2026-12-09, as the original pictures): the code's picture (click: large),
// the code with Copy, its number, printed or not, Download and Remove.
export default function CodeTable({ rows = [], copyNoun = 'code', listRef, cardH }) {
  const [preview, setPreview] = useState(null);
  if (!rows.length) return null;
  const copy = (text) => {
    try {
      navigator.clipboard.writeText(text);
      notifySuccess('Copied.');
    } catch (e) { /* clipboard blocked */ }
  };
  return (
    <Box ref={listRef} sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))', md: 'repeat(8, minmax(0, 1fr))' }, gap: 1.25 }}>
      {rows.map((row) => (
        // About as tall as wide on every tab (client 2026-12-09): no stretching to the window.
        <Box key={row.key} sx={{ minWidth: 0, aspectRatio: '1 / 1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.5, p: 1, pt: 1.25, bgcolor: '#fff', border: '1px solid #e3e8ef', borderRadius: '16px' }}>
          {(row.previewQr || row.previewSrc) ? (
            <Box component="button" type="button" onClick={() => setPreview(row)} aria-label={`Show the code for ${row.code}`} sx={{ p: 0, border: 0, bgcolor: 'transparent', cursor: 'zoom-in', borderRadius: '8px', '&:hover': { boxShadow: '0 0 0 2px #2f80c8' } }}>
              {row.thumb}
            </Box>
          ) : row.thumb}
          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', minWidth: 0, justifyContent: 'center' }}>
            <Typography noWrap sx={{ fontFamily: 'Consolas, monospace', fontSize: 12, minWidth: 0 }} title={row.code}>{row.code}</Typography>
            <CopyBtn text={row.code} label={`the ${copyNoun}`} onCopy={copy} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', minWidth: 0, justifyContent: 'center', mt: -0.5 }}>
            <Typography variant="body2" color="text.secondary" noWrap sx={{ fontSize: 12, minWidth: 0 }} title={row.number}>{row.number}</Typography>
            {!!row.pmc && <CopyBtn text={row.pmc} label="the Passport ID" onCopy={copy} />}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0, width: '100%', minWidth: 0 }}>
            {row.printed != null && (
              <Chip size="small" label={row.printed ? 'Printed' : 'Not printed'} sx={{ bgcolor: '#eef3f9', color: '#1b4f72', fontWeight: 400, fontSize: 11, height: 22, minWidth: 0, '& .MuiChip-label': { px: 0.75 } }} />
            )}
            {row.downloadUrl && (
              <Tooltip title="Download the picture">
                <IconButton size="small" component="a" href={row.downloadUrl} download={row.downloadName || 'code.png'} aria-label={`Download the picture of ${row.code}`} sx={{ p: 0.5 }}><DownloadIcon sx={{ fontSize: 19 }} /></IconButton>
              </Tooltip>
            )}
            {!row.downloadUrl && row.downloadQr && (
              <Tooltip title="Download the picture">
                <IconButton size="small" onClick={() => downloadQrImage(row.downloadQr, row.downloadName || 'qr-code.png')} aria-label={`Download the picture of ${row.code}`} sx={{ p: 0.5 }}><DownloadIcon sx={{ fontSize: 19 }} /></IconButton>
              </Tooltip>
            )}
            {row.onDelete && (
              <Tooltip title="Remove this code">
                <IconButton size="small" aria-label={`Remove ${row.code}`} onClick={row.onDelete} sx={{ p: 0.5, color: '#5f6b78' }}><DeleteIcon sx={{ fontSize: 19 }} /></IconButton>
              </Tooltip>
            )}
          </Box>
        </Box>
      ))}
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
