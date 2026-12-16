import React from 'react';
import { PageHeader, Button, Box, Icons } from '@yometel/dpp-admin';

// The button row of an admin page. The page title itself is shown in the
// shell's top bar (the dark-blue bar with Back), not here; on screens 1024px
// and wider these buttons also move up into that bar. One main button
// (`actions`), the rest behind "⋯" (`moreActions`).
export const MainAction = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 660 }}>
    <PageHeader
      title="Products"
      actions={<Button variant="contained" startIcon={<Icons.Add />}>New product</Button>}
      moreActions={[
        { label: 'Import from CSV', onClick: () => {} },
        { label: 'Export list', onClick: () => {} },
      ]}
    />
  </Box>
);

// Two buttons: the secondary one outlined, the main one contained.
export const TwoActions = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 660 }}>
    <PageHeader
      title="Generate codes"
      actions={
        <>
          <Button variant="outlined" startIcon={<Icons.Print />}>Print sheet</Button>
          <Button variant="contained" startIcon={<Icons.QrCode2 />}>Generate</Button>
        </>
      }
    />
  </Box>
);

// One extra action with an icon shows as that round icon button.
export const IconAction = () => (
  <Box sx={{ p: 3, bgcolor: 'background.default', width: 660 }}>
    <PageHeader
      title="Service requests"
      actions={<Button variant="contained" startIcon={<Icons.Add />}>New request</Button>}
      moreActions={[{ label: 'Download list', icon: Icons.Download, onClick: () => {} }]}
    />
  </Box>
);
