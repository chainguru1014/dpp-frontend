import React from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import DialogClose from '../DialogClose';
import { CSV_KINDS, examplesFor, downloadSampleCsv } from '../../utils/identifierCsv';
import { NAVY_OUTLINED } from '../../theme';

// Why a CSV file of codes could not be imported (client 2026-12-11): what
// needs correcting, then what a valid file for this kind of code looks like,
// with an example and a sample file to start from.
// problems: { fileName, message?, errors?: [{ line, message }] } or null.
export default function CsvImportProblems({ problems, kind, gtin14, onClose }) {
  const spec = CSV_KINDS[kind];
  const examples = examplesFor(kind, gtin14);
  const errors = problems?.errors || [];
  const shown = errors.slice(0, 20);
  const valueCol = spec ? spec.header.split(',')[0] : '';
  return (
    <Dialog open={!!problems} onClose={onClose} fullWidth maxWidth="md" aria-labelledby="csv-problems-title">
      <DialogTitle id="csv-problems-title">This file could not be imported<DialogClose onClick={onClose} /></DialogTitle>
      <DialogContent dividers>
        <Typography sx={{ mb: 1.5 }}>
          No codes were imported, so nothing has changed. Please correct the file as described below and import it again.
        </Typography>

        {problems?.message && <Alert severity="error" sx={{ mb: 2 }}>{problems.message}</Alert>}

        {shown.length > 0 && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 0.75 }}>
              {errors.length === 1 ? 'What needs correcting' : `What needs correcting (${errors.length} rows)`}
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5, maxHeight: 160, overflowY: 'auto' }}>
              {shown.map((e, i) => (
                <Typography component="li" variant="body2" key={i} sx={{ mb: 0.5 }}>
                  {e.line ? `Row ${e.line}: ` : ''}{e.message}
                </Typography>
              ))}
              {errors.length > shown.length && (
                <Typography component="li" variant="body2" color="text.secondary">
                  {errors.length - shown.length} more {errors.length - shown.length === 1 ? 'row needs' : 'rows need'} correcting in the same way.
                </Typography>
              )}
            </Box>
          </Box>
        )}

        {spec && (
          // The rules and the example side by side on wider screens, so the
          // dialog fits without scrolling (client 2026-12-11).
          <Box sx={{ p: 2, borderRadius: '16px', bgcolor: '#f5f8fc', border: '1px solid #e3e8ef' }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>A valid CSV file for {spec.title}</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.35fr) minmax(0, 1fr)' }, gap: 2, alignItems: 'start' }}>
            <Box component="ul" sx={{ m: 0, pl: 2.5, '& li': { mb: 0.5 } }}>
              <Typography component="li" variant="body2">A CSV file (.csv), saved as UTF-8, up to 2 MB and 5,000 rows. In Excel, choose File › Save As › “CSV UTF-8 (Comma delimited)”.</Typography>
              <Typography component="li" variant="body2">One {spec.noun} per row, each only once.</Typography>
              <Typography component="li" variant="body2"><strong style={{ fontWeight: 400 }}>First column, “{valueCol}”:</strong> {spec.rule}</Typography>
              <Typography component="li" variant="body2"><strong style={{ fontWeight: 400 }}>Second column, “note” (optional):</strong> a short note of up to 200 characters, for example the item number.</Typography>
              <Typography component="li" variant="body2">A heading row with these column names is optional. Columns are separated by commas (semicolons also work).</Typography>
              {kind === 'barcode' && (
                <Typography component="li" variant="body2">In Excel, format the barcode column as Text before entering numbers. Otherwise Excel shows them as 5.79E+12, drops leading zeros and saves them that way.</Typography>
              )}
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>Example</Typography>
              <Box component="pre" sx={{ m: 0, p: 1.25, bgcolor: '#fff', border: '1px solid #e3e8ef', borderRadius: '10px', fontFamily: 'Consolas, monospace', fontSize: 12.5, lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                {[spec.header, ...examples.map((r) => r.join(','))].join('\n')}
              </Box>
            </Box>
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        {spec && (
          <Button variant="outlined" sx={NAVY_OUTLINED} startIcon={<DownloadIcon />} onClick={() => downloadSampleCsv(kind, examples)}>
            Download a sample file
          </Button>
        )}
        <Button variant="contained" onClick={onClose}>OK</Button>
      </DialogActions>
    </Dialog>
  );
}
