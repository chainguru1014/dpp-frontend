import React from 'react';
import { EmptyState, Box, Icons } from '@yometel/dpp-admin';

// An empty page or list: a picture, a title, one sentence, and the button
// only for roles that can use it.
export const WithAction = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 720 }}>
    <EmptyState icon={Icons.Inventory2} title="No products yet"
      text="Add your first product to create its digital passport and codes."
      action={{ label: 'New product', icon: Icons.Add, onClick: () => {} }} />
  </Box>
);

// For a role that cannot add: `note` says who can.
export const WithNote = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 720 }}>
    <EmptyState icon={Icons.People} title="No employees yet"
      text="Employees record work steps with the Yometel app."
      note="Your Supervisor adds them." />
  </Box>
);

// Compact, inside a card or dialog.
export const Compact = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 520 }}>
    <EmptyState compact icon={Icons.History} title="No scans this week" text="Scans by consumers will show here." />
  </Box>
);
