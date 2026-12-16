import React, { useState } from 'react';
import { TopPager, Box } from '@yometel/dpp-admin';

// The pager of every table, at the top right above it: "Showing 1–10 of 40"
// and the page numbers. `page` counts from 1.
export const ManyPages = () => {
  const [p, setP] = useState(1);
  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', width: 720 }}>
      <TopPager page={p} pageSize={10} total={128} onChange={setP} noun="scans" />
    </Box>
  );
};

// Everything fits on one page: the count alone.
export const OnePage = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 720 }}>
    <TopPager page={1} pageSize={10} total={6} onChange={() => {}} noun="workflows" />
  </Box>
);
