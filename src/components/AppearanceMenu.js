import React, { useEffect, useRef, useState } from 'react';
import { Box, ButtonBase, ListItemIcon, MenuItem } from '@mui/material';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import CheckIcon from '@mui/icons-material/Check';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { THEME_CHOICES, swatchOf, useColorTheme } from '../themes/colorThemes';

// "Appearance" in the account menu, the same as in the app's Account
// (client 2026-12-30): the colour now, and the four colours in a row that
// open right under it. The page changes at once; the menu stays open.
export default function AppearanceMenu() {
  const [theme, setTheme] = useColorTheme();
  const [open, setOpen] = useState(false);
  const row = useRef(null);
  // Opened: the chosen colour takes the focus, ← and → move along the row.
  useEffect(() => { if (open) row.current?.querySelector('[aria-checked="true"]')?.focus(); }, [open]);
  const onKeyDown = (e) => {
    if (e.key === 'Escape' || e.key === 'Tab') return;
    e.stopPropagation();
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...row.current.querySelectorAll('[role="radio"]')];
    const next = all.indexOf(document.activeElement) + step;
    if (next < 0) row.current.previousElementSibling?.focus();
    else if (next >= all.length) row.current.nextElementSibling?.focus();
    else all[next].focus();
  };
  return (
    <>
      <MenuItem onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <ListItemIcon><PaletteOutlinedIcon fontSize="small" /></ListItemIcon>
        <Box component="span" sx={{ flex: 1 }}>Appearance</Box>
        <Box component="span" sx={{ fontSize: 15, color: '#5f6b78', ml: 2, mr: 1 }}>{THEME_CHOICES.find((c) => c.key === theme)?.label}</Box>
        <Box component="span" aria-hidden style={{ backgroundImage: swatchOf(theme) }} sx={{ width: 20, height: 20, borderRadius: '50%', flexShrink: 0 }} />
        {open ? <ExpandLessIcon fontSize="small" sx={{ ml: 1 }} /> : <ExpandMoreIcon fontSize="small" sx={{ ml: 1 }} />}
      </MenuItem>
      {open && (
        <Box component="li" ref={row} role="radiogroup" aria-label="Appearance" onKeyDown={onKeyDown}
          sx={{ display: 'flex', px: 1.5, py: 1.25, bgcolor: '#f7f8fa' }}>
          {THEME_CHOICES.map(({ key, label }) => {
            const on = key === theme;
            return (
              <ButtonBase key={key} role="radio" aria-checked={on} onClick={() => setTheme(key)}
                sx={{ flex: 1, flexDirection: 'column', gap: 0.5, py: 0.5, borderRadius: '14px', fontFamily: 'inherit', fontSize: 13.5, fontWeight: on ? 400 : 300, color: '#5f6b78', '&:hover': { bgcolor: '#eef1f5' }, '&:focus-visible': { outline: '2px solid #1b4f72', outlineOffset: -2 } }}>
                <Box style={{ borderColor: on ? undefined : 'transparent' }} sx={{ p: '3px', borderRadius: '50%', border: '2px solid #1b4f72' }}>
                  <Box aria-hidden style={{ backgroundImage: swatchOf(key) }} sx={{ width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>{on && <CheckIcon sx={{ fontSize: 19 }} />}</Box>
                </Box>
                {label}
              </ButtonBase>
            );
          })}
        </Box>
      )}
    </>
  );
}
