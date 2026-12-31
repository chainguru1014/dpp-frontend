import React from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';

// The row of figures on top of Home and the Analytics dashboard (one style
// for both, client 2026-12-31). Each: { label, value, sub, hint, Icon, onClick };
// one without onClick is not a button.
const NAVY = '#1b4f72';
const LOOK = [
  { bg: 'linear-gradient(135deg, var(--y-tint) 0%, var(--y-track) 100%)', frame: 'var(--y-light)' },
  { bg: 'linear-gradient(135deg, var(--y-track) 0%, var(--y-art-a) 130%)', frame: 'var(--y-mid)' },
];
const show = (v) => (v == null ? '–' : typeof v === 'number' ? v.toLocaleString('en-GB') : v);

export default function FigureCards({ figures, label, tall = false, sx, ...rest }) {
  return (
    <Box component="section" aria-label={label} {...rest} sx={{
      display: 'grid', gap: 'clamp(10px, 1.6vw, 20px)',
      gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: `repeat(${figures.length}, minmax(0, 1fr))` },
      ...sx,
    }}>
      {figures.map(({ label: name, value, sub, hint, Icon, onClick }, i) => (
        <Box key={name} title={hint || undefined}
          {...(onClick ? { component: ButtonBase, onClick, 'aria-label': `${name}: ${show(value)}${sub ? `, ${sub}` : ''}` } : {})}
          sx={{
            containerType: 'inline-size', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 'clamp(8px, 1vw, 16px)', textAlign: 'left',
            // Lower with other cards under them (client 2026-12-23).
            height: tall ? 'clamp(74px, 13vh, 150px)' : 'clamp(62px, 9.5vh, 112px)', px: 'clamp(12px, 1.4vw, 28px)', borderRadius: '24px', minWidth: 0, boxSizing: 'border-box',
            // A coloured box in a coloured frame, one step deeper from
            // card to card (client 2026-12-30).
            backgroundImage: LOOK[i % 2].bg, border: `2px solid ${LOOK[i % 2].frame}`, boxShadow: '0 6px 18px rgba(27,79,114,0.14)',
            ...(onClick ? {
              transition: 'box-shadow 140ms, transform 140ms',
              '&:hover': { boxShadow: '0 10px 24px rgba(27,79,114,0.24)', transform: 'translateY(-1px)' }, '&:focus-visible': { outline: `2px solid ${NAVY}`, outlineOffset: 2 },
            } : {}),
          }}>
          {/* Light, not bold (client 2026-12-23): a small icon in a round. */}
          <Box sx={{ width: 'clamp(38px, 5.4vh, 48px)', height: 'clamp(38px, 5.4vh, 48px)', flex: 'none', borderRadius: '50%', backgroundImage: 'linear-gradient(135deg,#2a78bd,#1b4f72)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', '@container (max-width: 150px)': { display: 'none' } }}><Icon sx={{ fontSize: 'clamp(19px, 2.6vh, 24px)' }} /></Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: 'clamp(13px, 1.7vh, 18px)', fontWeight: 400, color: '#3a4757', lineHeight: 1.25, whiteSpace: 'nowrap' }}>{name}</Typography>
            <Typography sx={{ fontSize: 'clamp(22px, 3.4vh, 34px)', fontWeight: 300, color: '#1c1c1e', lineHeight: 1.2 }}>{show(value)}</Typography>
            <Typography sx={{ fontSize: 'clamp(12px, 1.5vh, 16px)', fontWeight: 300, color: NAVY, lineHeight: 1.25, whiteSpace: 'nowrap' }}>{sub}</Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
