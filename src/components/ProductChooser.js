import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Box, Typography, useMediaQuery } from '@mui/material';
import AskField from './AskField';
import ProductsTable from '../features/products/ProductsTable';
import useSmallLaptop from '../hooks/useSmallLaptop';
import { useAuth } from '../features/auth/AuthContext';

// Choosing a product works the same on every page (Products, Generate Code,
// Product Journey, Sustainability): "Choose a product", a search box, and
// the products as cards grouped by company, each company with its own
// pages. Once one is chosen, the page shows it in a ProductBar with
// "Change product".
//
// query / onQueryChange: a page that searches by itself (e.g. Product
// Journey also looks a code up) passes its own; otherwise the box filters
// by product, model, style number or company.
// onSubmit + actions: a form (Enter / an extra button such as Find code).
export const matchesProduct = (p, q) => [p?.name, p?.model, p?.skuStyleNumber, p?.brandInfo?.name, p?.company_id?.name]
  .some((v) => String(v || '').toLowerCase().includes(q));

// What each page's chooser is for, in one polite line (client 2026-12-09).
const PRODUCT_NOTES = {
  products: 'Please choose a product to see its details or edit it.',
  generateCode: 'Please choose a product to create codes for it.',
  lca: 'Please choose a product to see its environmental impact.',
  itemSearch: 'Please choose a product to see where and how it was scanned.',
};

export default function ProductChooser({
  products = [],
  loading = false,
  selectedId,
  onSelect,
  showOwner = false,
  isAppUser = false,
  query,
  onQueryChange,
  placeholder,
  searchId,
  onSubmit,
  actions = null,
  // The page this chooser is on (for the AI: it may open another page).
  aiPage,
  extraBelow = 0,
  emptyText = 'No products yet.',
  title = 'Choose a product',
  // The line above the cards; by page when not given.
  note,
  // Lines under each product's name, for the page (see ProductsTable).
  cardInfo,
}) {
  // Supervisors and staff see only their own company's products: no company
  // headings and no "company" in the search hint (client 2026-11-28).
  // Small laptops: three products a page per company (client 2026-12-05).
  const small = useSmallLaptop();
  // Only a company's Supervisor edits products: others see them (EU audit 2026-12-24).
  const auth = useAuth();
  const viewer = !!auth?.isAdmin || auth?.company?.employeeType === 'working_employee';
  // One wording on every product chooser (client 2026-12-09).
  const hint = 'e.g. "wool coat"';
  const [ownQuery, setOwnQuery] = useState('');
  const controlled = query !== undefined;
  const q = controlled ? query : ownQuery;
  const shown = useMemo(() => {
    if (controlled) return products;
    const t = ownQuery.trim().toLowerCase();
    return t ? products.filter((p) => matchesProduct(p, t)) : products;
  }, [products, ownQuery, controlled]);

  // The search box in the top bar (client 2026-12-09): beside New product
  // last, left of the bell, on every page. Narrow
  // windows keep it here.
  const wide = useMediaQuery('(min-width:1024px)');
  const [slotEl, setSlotEl] = useState(null);
  useEffect(() => {
    // The page's own slot may appear a moment later (its header portals in).
    // Straight into the shell's top bar (it never re-mounts), last before
    // the bell (client 2026-12-11: a slot inside the page's buttons could be
    // re-made under the search, which then vanished).
    const find = () => setSlotEl(document.getElementById('toolbar-actions'));
    find();
    const t1 = setTimeout(find, 60);
    const t2 = setTimeout(find, 400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  const box = (
    <AskField
      id={searchId}
      page={aiPage}
      canNavigate={!!aiPage}
      hint="products: names, models, brands, companies"
      placeholder={hint}
      ariaLabel={hint}
      value={q}
      onChange={(v) => (controlled ? onQueryChange?.(v) : setOwnQuery(v))}
      onSubmit={onSubmit ? (v) => onSubmit(v) : undefined}
      size="small"
      fitPlaceholder={!!(wide && slotEl)}
      sx={{ width: '100%', maxWidth: 560, flexShrink: 0, '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
    />
  );

  return (
    <Box sx={{ mb: 2 }}>
      {wide && slotEl ? createPortal(box, slotEl) : <Box sx={{ mb: 1.5 }}>{box}</Box>}
      {/* Top right: how many, and the page numbers (client 2026-12-09). */}
      <Typography component="h2" sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{title}</Typography>
      {/* A short polite line on the left saying what to do here (client
          2026-12-09); the count and pages on the right. */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, minHeight: 40, mb: 1 }}>
        <Typography variant="body2" color="text.secondary" noWrap sx={{ minWidth: 0 }}>{note || (viewer && aiPage === 'products' ? 'Please choose a product to see its details.' : PRODUCT_NOTES[aiPage]) || 'Please choose a product.'}</Typography>
        <Box id={`${searchId || 'chooser'}-pager`} sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }} />
      </Box>
      <ProductsTable
        extraBelow={extraBelow}
        pagerSlot={`${searchId || 'chooser'}-pager`}
        products={shown}
        loading={loading}
        selectedId={selectedId}
        isAppUser={isAppUser}
        // No "Owner:" line on the cards: the company heading above each row
        // already names it (client 2026-12-06).
        showOwner={false}
        columns={4}
        dense
        // One list, four to a row, no company groups (client 2026-12-09).
        groupByBrand={false}
        emptyText={q.trim() ? 'No products match your search.' : emptyText}
        onSelectProduct={onSelect}
        cardInfo={cardInfo}
      />
    </Box>
  );
}
