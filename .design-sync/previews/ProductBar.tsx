import React from 'react';
import { ProductBar, Box, Button, Icons } from '@yometel/dpp-admin';

const coat = {
  _id: 'p1',
  name: 'Camel Wool-Cashmere Overcoat',
  model: 'Wool and cashmere · single-breasted, notch lapel',
  images: ['https://api.innosynch.com/files/bg-camel-overcoat-1.jpg'],
  brandInfo: { name: 'Maison Aurèle' },
};

// The product a page works on, in one bar at the top of the page: photo,
// name, model and brand, the page's own buttons and "Change product".
export const WithChange = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 1000 }}>
    <ProductBar product={coat} onChange={() => {}} />
  </Box>
);

// With the page's own buttons on the right.
export const WithButtons = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 1000 }}>
    <ProductBar product={coat} onChange={() => {}}
      right={<Button variant="outlined" startIcon={<Icons.Visibility />}>Preview</Button>} />
  </Box>
);
