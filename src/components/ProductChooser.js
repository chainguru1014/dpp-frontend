import React, { useMemo, useState } from 'react';
import { Box, InputAdornment, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AskField from './AskField';
import ProductsTable from '../features/products/ProductsTable';
import useSmallLaptop from '../hooks/useSmallLaptop';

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
  // Lines under each product's name, for the page (see ProductsTable).
  cardInfo,
}) {
  // Supervisors and staff see only their own company's products: no company
  // headings and no "company" in the search hint (client 2026-11-28).
  // Small laptops: three products a page per company (client 2026-12-05).
  const small = useSmallLaptop();
  // One wording on every product chooser (client 2026-12-09).
  const hint = placeholder || 'Search by product or company name';
  const [ownQuery, setOwnQuery] = useState('');
  const controlled = query !== undefined;
  const q = controlled ? query : ownQuery;
  const shown = useMemo(() => {
    if (controlled) return products;
    const t = ownQuery.trim().toLowerCase();
    return t ? products.filter((p) => matchesProduct(p, t)) : products;
  }, [products, ownQuery, controlled]);

  return (
    <Box sx={{ mb: 3 }}>
      <Box
        component={onSubmit ? 'form' : 'div'}
        onSubmit={onSubmit ? (e) => { e.preventDefault(); onSubmit(); } : undefined}
        sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 2 }}
      >
        {/* No "Choose a product" title (client 2026-12-09): the box says it. */}
        <Typography component="h2" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{title}</Typography>
        {/* Type, or speak; Enter / Send lets the AI read it (client 2026-12-09). */}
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
          sx={{ flex: 1, minWidth: 260, maxWidth: 560 }}
        />
        {/* No extra buttons beside the box (client 2026-12-09: Enter / Send
            does it, e.g. Find code). */}
        {/* No product count; the companies' page numbers sit here, on the
            right of the search (client 2026-12-09). */}
        <Box id={`${searchId || 'chooser'}-pager`} sx={{ ml: 'auto', display: 'flex', alignItems: 'center' }} />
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
        columns={small ? 3 : 4}
        dense
        groupByBrand={showOwner}
        emptyText={q.trim() ? 'No products match your search.' : emptyText}
        onSelectProduct={onSelect}
        cardInfo={cardInfo}
      />
    </Box>
  );
}
