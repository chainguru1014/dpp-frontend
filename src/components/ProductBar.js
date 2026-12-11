import React from 'react';
import { Box, Button, Tooltip, Typography } from '@mui/material';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { getSizedFileUrl } from '../helper';
import { PassportScore, canCompletePassport, completePassport } from '../features/products/PassportReadinessPanel';
import { passportCompleteness } from '../utils/passportCompleteness';
import EditIcon from '@mui/icons-material/Edit';

// The product a page is working on, in one bar at the top, the same on every
// page (pair of ProductChooser): photo, name, model and company, its
// passport, the page's own buttons (`right`) and "Change product".
// `children`: extra lines under the name (e.g. Product journey's item chips).
// The photo is centred vertically on every page (client 2026-12-04).
export default function ProductBar({ product, onChange, right, children }) {
  if (!product) return null;
  const thumb = (Array.isArray(product.images) && product.images[0]) || product.image || null;
  const line = [product.model, product.brandInfo?.name || product.brandName].filter(Boolean).join(' · ');
  return (
    // Stays at the top while the page under it scrolls (client 2026-12-09);
    // the page colour behind it hides what scrolls past.
    <Box sx={{ position: 'sticky', top: 0, zIndex: 6, bgcolor: 'background.default', pb: 2.5 }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', p: 1.75, bgcolor: '#fff', border: '2px solid #1b4f72', borderRadius: '24px', boxShadow: '0 8px 24px rgba(31,51,97,0.08)' }}>
      <Box sx={{ width: 56, height: 56, flex: 'none', borderRadius: 2, bgcolor: '#f2f5f9', border: '1px solid #e3e8ef', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
        {thumb && <Box component="img" src={getSizedFileUrl(thumb, 120)} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
      </Box>
      <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 300, fontSize: 18, color: '#16324a' }}>{product.name || 'Untitled product'}</Typography>
        {line && <Typography noWrap color="text.secondary">{line}</Typography>}
        {children}
      </Box>
      {/* Not shown once complete (client 2026-12-10). */}
      {passportCompleteness(product).percent < 100 && (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="body2" color="text.secondary">Passport</Typography>
        <PassportScore product={product} width={110} />
      </Box>
      )}
      {right}
      {/* Not complete: Add missing information opens the editor on its
          Readiness part (client 2026-12-09). */}
      {canCompletePassport() && passportCompleteness(product).percent < 100 && (
        // Icon only inside the button (client 2026-12-09); the words as its tooltip.
        <Tooltip title="Add missing information">
          <Button variant="outlined" aria-label="Add missing information" onClick={() => completePassport(product)} sx={{ border: '1px solid #c9d1db', minWidth: 44, width: 44, px: 0 }}><EditIcon /></Button>
        </Tooltip>
      )}
      {/* The gradient button (client 2026-12-09); the chosen product's bar
          has a dark blue border. */}
      {onChange && <Button variant="contained" startIcon={<SwapHorizIcon />} onClick={onChange}>Change product</Button>}
    </Box>
    </Box>
  );
}
