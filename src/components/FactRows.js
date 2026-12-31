import React from 'react';
import { Box } from '@mui/material';

// Details that are shown but cannot be changed here (client 2026-12-31: plain
// lines, not greyed input boxes). rows: [[Icon, label, value]]; a row with no
// value is left out.
export default function FactRows({ rows }) {
  return (
    <Box component="dl" sx={{ m: 0 }}>
      {rows.filter(([, , value]) => value).map(([Icon, label, value], i) => (
        <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1, borderTop: i ? '1px solid #e3e8ee' : 0 }}>
          <Icon sx={{ fontSize: 20, color: '#1b4f72', flex: 'none' }} />
          <Box component="dt" sx={{ width: 104, flex: 'none', fontSize: 14.5, fontWeight: 300, color: '#5f6b7a' }}>{label}</Box>
          <Box component="dd" sx={{ m: 0, minWidth: 0, fontSize: 15.5, fontWeight: 300, color: '#1c1c1e', overflowWrap: 'anywhere' }}>{value}</Box>
        </Box>
      ))}
    </Box>
  );
}
