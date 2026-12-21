import React from 'react';
import { Box, Button } from '@mui/material';
import { KeyboardArrowDown } from '@mui/icons-material';

// "Show more" under every list (client 2026-12-20, in place of page numbers;
// 32 high with 4 above since 2026-12-21: less space around it):
// centred, plain grey words with ⌄, as the app's Cart (MoreLink); no
// "7 of 96" count. `page` is how many screenfuls are shown (from 1); the
// list shows the first page × pageSize rows. All shown: nothing.
export default function TopPager({ page, pageSize, total, onChange, sx }) {
  if (!total) return null;
  const shown = Math.min(Math.max(1, page) * pageSize, total);
  if (shown >= total) return null;
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 0.5, ...sx }}>
      <ShowMoreButton onClick={() => onChange(Math.max(1, page) + 1)} />
    </Box>
  );
}

/** The plain "⌄ Show more" button on its own (the app's MoreLink look). */
export function ShowMoreButton({ onClick, label = 'Show more', sx }) {
  return (
    <Button
      variant="text"
      onClick={onClick}
      startIcon={<KeyboardArrowDown />}
      sx={{
        '&&': { height: 32, minHeight: 32, background: 'none', boxShadow: 'none' },
        px: 2, color: '#5f6b78', fontSize: 15, fontWeight: 400, textTransform: 'none', whiteSpace: 'nowrap',
        '&:hover': { bgcolor: 'rgba(27,79,114,0.06)' },
        ...sx,
      }}
    >
      {label}
    </Button>
  );
}

/** Show more under a list that counts itself; nothing once all are shown. */
export function ShowMore({ shown, total, onMore, sx }) {
  if (!total || shown >= total) return null;
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 0.5, ...sx }}>
      <ShowMoreButton onClick={onMore} />
    </Box>
  );
}
