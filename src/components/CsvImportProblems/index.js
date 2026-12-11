import React from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import DialogClose from '../DialogClose';
import { downloadCsv } from '../../utils/csv';
import { CSV_KINDS } from '../../utils/identifierCsv';

// Why a CSV file of codes was not imported (client 2026-12-11): the file
// itself, or the rows that are not codes of this tab's kind, with the
// structure the file should have and a sample file to start from.
// problems: { fileName, message?, errors?: [{ line, message }] } or null.
export default function CsvImportProblems({ problems, kind, onClose }) {
  const spec = CSV_KINDS[kind];
  const errors = problems?.errors || [];
  const shown = errors.slice(0, 20);
  return (
    <Dialog open={!!problems} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>The file was not imported<DialogClose onClick={onClose} /></DialogTitle>
      <DialogContent dividers>
        {problems?.message && <Alert severity="error" sx={{ mb: 2 }}>{problems.message}</Alert>}
        {shown.length > 0 && (
          <>
            <Typography sx={{ mb: 1 }}>
              {errors.length === 1 ? 'One row' : `${errors.length} rows`} of “{problems.fileName}” {errors.length === 1 ? 'is' : 'are'} not right, so nothing was imported. Please correct {errors.length === 1 ? 'it' : 'them'} and import the file again.
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5, mb: 2, maxHeight: 260, overflowY: 'auto' }}>
              {shown.map((e, i) => (
                <Typography component="li" variant="body2" key={i} sx={{ mb: 0.5 }}>
                  {e.line ? <strong style={{ fontWeight: 400 }}>Row {e.line}: </strong> : null}{e.message}
                </Typography>
              ))}
              {errors.length > shown.length && (
                <Typography component="li" variant="body2" color="text.secondary">…and {errors.length - shown.length} more.</Typography>
              )}
            </Box>
          </>
        )}
        {spec && (
          <Box sx={{ p: 1.5, borderRadius: '16px', bgcolor: '#f5f8fc', border: '1px solid #e3e8ef' }}>
            <Typography variant="body2" sx={{ mb: 0.75 }}>
              The file should be a .csv file with one {spec.noun} per row, written as {spec.rule}. A header row and a note column are optional:
            </Typography>
            <Box component="pre" sx={{ m: 0, fontFamily: 'Consolas, monospace', fontSize: 13, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
              {`${spec.header}\n${spec.sample.join(',')}`}
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        {spec && (
          <Button startIcon={<DownloadIcon />} onClick={() => downloadCsv(`sample-${kind}.csv`, [spec.header.split(','), spec.sample])}>
            Download a sample file
          </Button>
        )}
        <Button variant="contained" onClick={onClose}>OK</Button>
      </DialogActions>
    </Dialog>
  );
}
