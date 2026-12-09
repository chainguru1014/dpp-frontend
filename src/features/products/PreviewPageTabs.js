import React from 'react';
import { Box, Tab, Tabs } from '@mui/material';

// The page tabs over / beside a preview phone (Product, Summary, Details),
// as the app lists them (see previewPages.js), in the admin's tab style
// (the gradient on the chosen one, client 2026-12-09). They follow the
// page on the phone (usePreviewFrame).
export default function PreviewPageTabs({ pages, view, onView, small, center }) {
  const value = pages.some((p) => p.key === view) ? view : false;
  return (
    <Box sx={{ display: 'flex', justifyContent: center ? 'center' : 'flex-start', maxWidth: '100%' }}>
      <Tabs value={value} onChange={(e, v) => onView(v)} aria-label="Page" variant="scrollable" scrollButtons={false}
        sx={small ? { '& .MuiTab-root': { minHeight: 36, px: 1.75, fontSize: '0.95rem' } } : undefined}>
        {pages.map((p) => <Tab key={p.key} value={p.key} label={p.label} />)}
      </Tabs>
    </Box>
  );
}

/** The note for what is shown (the tab's own note on Details). */
export const previewNote = (pages, view, section) => {
  const page = pages.find((p) => p.key === view);
  const sec = page?.sections?.find((s) => s.key === section) || page?.sections?.[0];
  return [page?.note, sec?.note].filter(Boolean).join(' ');
};
