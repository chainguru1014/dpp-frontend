import React, { useState } from 'react';
import { FilterBar, Box, TextField, MenuItem } from '@yometel/dpp-admin';

// The filter row of a list: search, two or three drop-downs, the count on
// the right.
export const ScansList = () => {
  const [q, setQ] = useState('');
  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', width: 960 }}>
      <FilterBar search={{ value: q, onChange: setQ, placeholder: 'Search product or country' }} count="128 scans">
        <TextField select value="30" label="Period" sx={{ minWidth: 190, bgcolor: 'background.paper', borderRadius: 2 }}>
          <MenuItem value="7">Last 7 days</MenuItem>
          <MenuItem value="30">Last 30 days</MenuItem>
        </TextField>
        <TextField select value="all" label="Result" sx={{ minWidth: 190, bgcolor: 'background.paper', borderRadius: 2 }}>
          <MenuItem value="all">All results</MenuItem>
          <MenuItem value="ok">Genuine</MenuItem>
          <MenuItem value="copy">Suspected copy</MenuItem>
        </TextField>
      </FilterBar>
    </Box>
  );
};

// Search and count only.
export const SearchOnly = () => {
  const [q, setQ] = useState('');
  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', width: 960 }}>
      <FilterBar search={{ value: q, onChange: setQ, placeholder: 'Search employees' }} count="12 employees" />
    </Box>
  );
};
