import React, { useState } from 'react';
import { BrandPickerGrid, Box } from '@yometel/dpp-admin';

const F = 'https://api.innosynch.com/files/';
const brand = (name, tagline, logo) => ({ name, tagline, logoUrl: F + logo });
const options = [
  { id: 'a', name: 'Maison Aurèle', companyType: 'apparelTextiles', brand: brand('Maison Aurèle', 'Couture · Paris', 'brand-aurele-logo.png'), info: '12 products · Brand profile complete', row: { productCount: 12 } },
  { id: 'v', name: 'Vellacorte', companyType: 'apparelTextiles', brand: brand('Vellacorte', 'Pelletteria · Milano', 'brand-vellacorte-logo.png'), info: '9 products · Brand profile complete', row: { productCount: 9 } },
  { id: 'l', name: 'Linde & Vey', companyType: 'apparelTextiles', brand: brand('Linde & Vey', 'Atelier · København', 'brand-linde-logo.png'), info: '8 products · Brand profile 90% complete', row: { productCount: 8 } },
  { id: 'n', name: 'Nerovanta', companyType: 'apparelTextiles', brand: brand('Nerovanta', 'Atelier · Firenze', 'brand-nerovanta-logo.png'), info: '10 products · Brand profile complete', row: { productCount: 10 } },
];

// Companies as cards (logo in a circle, name, tagline, industry, figures);
// click one. The chosen card has a dark-blue border. The same cards serve the
// Companies, Employees and every company choice.
export const ChooseCompany = () => {
  const [sel, setSel] = useState('a');
  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', height: 680 }}>
      <BrandPickerGrid options={options} selectedId={sel} onPick={setSel} aiPage="companies" appBrandsOnly={false} />
    </Box>
  );
};
