import React, { useState } from 'react';
import { BarTabs, Box } from '@yometel/dpp-admin';

// A page's own segmented tabs. In the admin shell they sit in the top bar
// beside the page title; elsewhere they show in the page. The chosen tab gets
// the menu's blue gradient with white text. tabs: [[value, label]].
export const Sustainability = () => {
  const [v, setV] = useState('lca');
  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', width: 720 }}>
      <BarTabs value={v} onChange={setV} label="Sustainability" tabs={[['lca', 'Life cycle'], ['esg', 'ESG']]} />
    </Box>
  );
};

// More parts, as the product editor's tabs.
export const ProductEditor = () => {
  const [v, setV] = useState('basics');
  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', width: 900 }}>
      <BarTabs value={v} onChange={setV} label="Product editor" dense
        tabs={[['readiness', 'Readiness'], ['basics', 'Basics'], ['media', 'Media'], ['materials', 'Materials'], ['care', 'Care'], ['journey', 'Journey'], ['design', 'Page design']]} />
    </Box>
  );
};
