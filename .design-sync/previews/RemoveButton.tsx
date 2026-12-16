import React from 'react';
import { RemoveButton, Box, Typography } from '@yometel/dpp-admin';

// Every remove icon: one icon, dark blue, and it always asks first with the
// standard popup ("Remove this photo?").
export const InARow = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 520 }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#fff', borderRadius: '24px', px: 3, py: 1.5 }}>
      <Typography sx={{ flex: 1 }}>Material 2 · Cashmere 30%</Typography>
      <RemoveButton what="material 2" onRemove={() => {}} />
    </Box>
  </Box>
);

// Larger, with its own label.
export const Large = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 520 }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#fff', borderRadius: '24px', px: 3, py: 1.5 }}>
      <Typography sx={{ flex: 1 }}>Warranty video</Typography>
      <RemoveButton what="this video" label="Remove video" size="medium" iconSize={26} onRemove={() => {}} />
    </Box>
  </Box>
);
