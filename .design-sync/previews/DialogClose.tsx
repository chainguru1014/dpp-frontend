import React from 'react';
import { DialogClose, Box, Typography } from '@yometel/dpp-admin';

// The × at the right of every dialog's title: a grey circle.
export const InTitleRow = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 520 }}>
    <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: '#fff', borderRadius: '24px', px: 3, py: 2 }}>
      <Typography sx={{ fontSize: 20 }}>Edit employee</Typography>
      <DialogClose onClick={() => {}} />
    </Box>
  </Box>
);

export const Disabled = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 520 }}>
    <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: '#fff', borderRadius: '24px', px: 3, py: 2 }}>
      <Typography sx={{ fontSize: 20 }}>Saving…</Typography>
      <DialogClose onClick={() => {}} disabled />
    </Box>
  </Box>
);
