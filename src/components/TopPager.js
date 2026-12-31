import React from 'react';
import { Box, Pagination, Typography } from '@mui/material';

// One pager for every table (client 2026-12-04): at the top right, right
// above the table, "Showing 1–10 of 40 …" just left of the page numbers;
// `compact`: beside a list's tabs. With only one page, "Showing …" alone at the right. `page` counts from 1.
export default function TopPager({ page, pageSize, total, onChange, noun = 'items', sx, compact = false }) {
  if (!total) return null;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (compact && pages === 1) return null; // the tab shows how many
  const current = Math.min(Math.max(1, page), pages);
  const first = (current - 1) * pageSize + 1;
  const last = Math.min(current * pageSize, total);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1.5, mb: 1.5, minHeight: 32, ...sx }}>
      <Typography variant="body2" color="text.secondary">
        {/* The count alone when it all fits on one page (client 2026-12-10). */}
        {pages > 1 ? (compact ? `${first}–${last} of ${total.toLocaleString('en-GB')}` : `Showing ${first}–${last} of ${total.toLocaleString('en-GB')} ${noun}`) : `${total.toLocaleString('en-GB')} ${total === 1 ? noun.replace(/s$/, '') : noun}`}
      </Typography>
      {pages > 1 && (
        <Pagination
          count={pages}
          page={current}
          onChange={(e, p) => onChange(p)}
          color="primary"
          shape="rounded"
          size="small"
          siblingCount={compact ? 0 : 1}
          boundaryCount={1}
        />
      )}
    </Box>
  );
}
