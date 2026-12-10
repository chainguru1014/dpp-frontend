import React from 'react';
import { Box, LinearProgress, Link, Stack, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { passportCompleteness, passportColor } from '../../utils/passportCompleteness';
import { useRoomHeight } from '../../hooks/useFitRows';

// Small bar + percentage, used in the Products table and the product window.
export function PassportScore({ product, width = 90 }) {
  const { percent } = passportCompleteness(product);
  // Nothing to show once the passport is complete (client 2026-12-10).
  if (percent >= 100) return null;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }} title={`Passport ${percent}% complete`}>
      <LinearProgress
        variant="determinate"
        value={percent}
        color={passportColor(percent)}
        sx={{ width, height: 8, borderRadius: 4, bgcolor: '#e6eaf1' }}
      />
      <Typography variant="body2" sx={{ fontWeight: 300, minWidth: 38 }}>{percent}%</Typography>
    </Box>
  );
}

// "How ready is this passport?" — every section with what is filled in and
// what is still missing. A missing item is a link that opens the form step
// where that field lives.
export default function PassportReadinessPanel({ product, onGoToStep }) {
  const { percent, done, total, groups } = passportCompleteness(product);
  return (
    <Box>
      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Passport readiness</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {percent === 100
          ? 'Everything a Digital Product Passport is expected to show is filled in.'
          : `${done} of ${total} passport details are filled in. Click a missing one to add it.`}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <LinearProgress
          variant="determinate"
          value={percent}
          color={passportColor(percent)}
          sx={{ flex: 1, height: 10, borderRadius: 5, bgcolor: '#e6eaf1' }}
        />
        <Typography variant="h6" component="span">{percent}%</Typography>
      </Box>
      <Stack spacing={1.5}>
        {groups.map(({ group, done: groupDone, total: groupTotal, rows }) => (
          <Box key={group}>
            <Typography variant="subtitle2" sx={{ mb: 0.25 }}>
              {group} <Typography component="span" variant="body2" color="text.secondary">({groupDone}/{groupTotal})</Typography>
            </Typography>
            {rows.map((row) => (
              <Box key={row.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, py: 0.25 }}>
                {row.ok
                  ? <CheckCircleIcon color="success" sx={{ fontSize: 18 }} />
                  : <RadioButtonUncheckedIcon sx={{ fontSize: 18, color: 'text.disabled' }} />}
                {row.ok || !onGoToStep ? (
                  <Typography variant="body2" color={row.ok ? 'text.primary' : 'text.secondary'}>{row.label}</Typography>
                ) : (
                  <Link component="button" type="button" variant="body2" underline="hover" onClick={() => onGoToStep(row.step)} sx={{ textAlign: 'left' }}>
                    {row.label}
                  </Link>
                )}
              </Box>
            ))}
          </Box>
        ))}
      </Stack>
    </Box>
  );
}

// Who can open the product editor on its Readiness part (set by the admin
// shell for those who may edit products; client 2026-12-09: "Add missing
// information" on every product card whose passport is not complete).
let passportEditor = null;
export const setPassportEditor = (fn) => { passportEditor = fn; };
export const canCompletePassport = () => !!passportEditor;
export const completePassport = (product) => { if (passportEditor && product) passportEditor(product); };

// The editor's Readiness part (client 2026-12-09): the score on the left,
// every section as a small card in three columns; a missing item is a
// button that opens the part of the form where it is filled in.
export function PassportReadinessBoard({ product, onGoToStep, stepLabel = () => '' }) {
  const { percent, done, total, groups } = passportCompleteness(product);
  const [roomRef, roomH] = useRoomHeight(122);
  // Sections into three columns of about the same number of lines.
  const cols = [[], [], []];
  const size = (c) => c.reduce((n, g) => n + g.rows.length + 2, 0);
  groups.forEach((g) => { cols.reduce((best, c) => (size(c) < size(best) ? c : best), cols[0]).push(g); });
  return (
    <Box>
      {/* The score in one strip on top; the sections below use the whole
          width (no scrolling on a laptop). */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, px: 2, py: 1.25, bgcolor: '#f5f8fc', borderRadius: '24px' }}>
        <Box sx={{ position: 'relative', width: 64, height: 64, flex: 'none' }}>
          <Box sx={{ position: 'absolute', inset: 0, borderRadius: '50%', background: `conic-gradient(#1b4f72 ${percent * 3.6}deg, #dfe6ee 0deg)` }} />
          <Box sx={{ position: 'absolute', inset: 7, borderRadius: '50%', bgcolor: '#f5f8fc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Typography sx={{ fontSize: 17, fontWeight: 300, color: '#16324a' }}>{percent}%</Typography>
          </Box>
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 18, fontWeight: 300, color: '#16324a' }}>Passport readiness</Typography>
          <Typography variant="body2" color="text.secondary">
            {percent === 100 ? 'Everything is filled in.' : `${done} of ${total} filled in. Click a missing one to add it.`}
          </Typography>
        </Box>
      </Box>
      {/* Three columns, balanced by how many lines each section has; the
          cards share the window's height (client 2026-12-09: no empty band
          under them, no scrolling). */}
      <Box ref={roomRef} style={roomH ? { height: roomH } : undefined} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5 }}>
        {cols.map((col, ci) => (
          <Box key={ci} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minHeight: 0 }}>
            {col.map(({ group, done: gDone, total: gTotal, rows }) => (
              <Box key={group} sx={{ flex: '1 1 auto', px: 1.75, py: 1.5, borderRadius: '24px', border: '1px solid #e3e8ef', bgcolor: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.75 }}>
                  <Typography sx={{ fontSize: 16, fontWeight: 300, color: '#16324a', flex: 1 }}>{group}</Typography>
                  <Typography variant="body2" sx={{ color: gDone === gTotal ? '#1b4f72' : 'text.secondary' }}>{gDone}/{gTotal}</Typography>
                </Box>
                {rows.map((row) => (
                  <Box key={row.label} sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75, py: 0.35, '& .MuiTypography-root, & .MuiLink-root': { fontSize: 14, lineHeight: 1.4 } }}>
                    {row.ok
                      ? <CheckCircleIcon sx={{ fontSize: 18, color: '#1b4f72', mt: '1px' }} />
                      : <RadioButtonUncheckedIcon sx={{ fontSize: 18, color: '#9aa6b4', mt: '1px' }} />}
                    {row.ok || !onGoToStep ? (
                      <Typography variant="body2" sx={{ color: row.ok ? 'text.primary' : 'text.secondary' }}>{row.label}</Typography>
                    ) : (
                      <Link component="button" type="button" variant="body2" underline="hover" onClick={() => onGoToStep(row.step)} sx={{ textAlign: 'left' }}>
                        {row.label}{stepLabel(row.step) ? ` · ${stepLabel(row.step)}` : ''}
                      </Link>
                    )}
                  </Box>
                ))}
              </Box>
            ))}
          </Box>
        ))}
      </Box>
    </Box>
  );
}
