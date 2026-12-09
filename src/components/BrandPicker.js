import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Box, Button, ButtonBase, InputAdornment, MenuItem, Pagination, TextField, Typography, useMediaQuery } from '@mui/material';
import useFitRows from '../hooks/useFitRows';
import AskField from './AskField';
import SearchIcon from '@mui/icons-material/Search';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { BrandMark, profilePercent } from '../features/admin/CompanyManagementSection';
import { companyTypeLabel as typeLabel } from '../constants/companyTypes';
import useSmallLaptop from '../hooks/useSmallLaptop';
import { getFileUrl } from '../helper';

// The industry's name, or nothing when it is not set.
const companyTypeLabel = (key) => {
  const label = key ? typeLabel(key) : '';
  return label && label !== '—' ? label : '';
};

// Choosing a company works like choosing a product: a search box and the
// companies as cards (logo, name, industry); click one. Once chosen, the
// page shows that company with "Change company" (BrandBar). The same cards
// are the Companies page, the Employees page and every company choice.
//
// options: [{ id, name, brand, companyType, info? }] -- build them with
// companyOptionsFrom so every page shows the same details.
// One company card's height (client 2026-12-09: the cards fit the window).
const CARD_H = 112;
const isPlatformAdmin = (c) => c.role === 'super' || c.role === 'admin' || c.name === 'admin';
export const companyInfo = (count, brand) => {
  const pct = profilePercent(brand);
  return `${count} ${count === 1 ? 'product' : 'products'} · ${pct >= 100 ? 'Brand profile complete' : `Brand profile ${pct}% complete`}`;
};
export function companyOptionsFrom(companies = [], brands = []) {
  const byCompany = new Map();
  brands.forEach((b) => { if (!byCompany.has(String(b.company_id))) byCompany.set(String(b.company_id), b); });
  return companies
    .filter((c) => !isPlatformAdmin(c))
    .map((c) => {
      const brand = byCompany.get(String(c._id)) || null;
      return { id: String(c._id), name: brand?.name || c.name, brand, companyType: c.companyType, info: companyInfo(c.productCount || 0, brand), row: c };
    })
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
}
// actions: buttons at the right of the header (e.g. Add company).
// industryFilter: show the Industry filter next to the search.
// appBrandsOnly (client 2026-12-09): only the companies whose brand the
// consumer app shows (a brand not hidden, with products on show); the
// Companies page itself lists them all.
export const shownInApp = (o) => !!o.brand && !o.brand.hidden && Number(o.row?.productCount || 0) > 0;
export function BrandPickerGrid({ options: allOptions = [], selectedId, onPick, title = 'Choose a company', actions = null, industryFilter = false, emptyText, appBrandsOnly = true, aiPage }) {
  const options = useMemo(() => (appBrandsOnly ? allOptions.filter(shownInApp) : allOptions), [allOptions, appBrandsOnly]);
  const [query, setQuery] = useState('');
  const [industry, setIndustry] = useState('');
  const industries = useMemo(() => [...new Set(options.map((o) => o.companyType).filter((k) => companyTypeLabel(k)))]
    .sort((a, b) => companyTypeLabel(a).localeCompare(companyTypeLabel(b))), [options]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...options]
      .filter((o) => !industry || o.companyType === industry)
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    return q ? list.filter((o) => [o.name, o.brand?.name, o.brand?.tagline, companyTypeLabel(o.companyType)].some((v) => String(v || '').toLowerCase().includes(q))) : list;
  }, [options, query, industry]);
  // As many cards as this laptop shows whole, in pages (client 2026-12-09:
  // no scroll bar, no empty space under the cards).
  const twoCols = useMediaQuery('(min-width:900px)');
  const threeCols = useMediaQuery('(min-width:1800px)');
  const cols = threeCols ? 3 : twoCols ? 2 : 1;
  const [gridRef, rows, stretchedH] = useFitRows(CARD_H, 16, 34);
  // The cards share the height left, up to a little taller than usual.
  const cardH = stretchedH;
  const perPage = Math.max(cols, rows * cols);
  const pages = Math.max(1, Math.ceil(shown.length / perPage));
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [query, industry]);
  useEffect(() => { if (page > pages) setPage(pages); }, [page, pages]);
  const visible = shown.slice((page - 1) * perPage, page * perPage);

  // In the top bar, left of the bell (client 2026-12-09): the page's button
  // (e.g. Add company) and then the search. Narrow windows keep them here.
  const wide = useMediaQuery('(min-width:1200px)');
  const [slotEl, setSlotEl] = useState(null);
  useEffect(() => {
    const find = () => setSlotEl(document.getElementById('toolbar-actions'));
    find();
    const t = setTimeout(find, 60);
    return () => clearTimeout(t);
  }, []);
  const barItems = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      {actions}
      <AskField
        page={aiPage}
        canNavigate={!!aiPage}
        hint="companies by name"
        placeholder="Search by company name"
        ariaLabel="Search companies"
        value={query}
        onChange={setQuery}
        size="small"
        sx={{ width: wide && slotEl ? 290 : '100%', maxWidth: 560, '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
      />
    </Box>
  );

  return (
    <Box>
      {wide && slotEl ? createPortal(barItems, slotEl) : <Box sx={{ mb: 1.5 }}>{barItems}</Box>}
      {/* Top right: how many, and the page numbers when there are more. */}
      <Typography component="h2" sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{title}</Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1.5, minHeight: 40, mb: 1 }}>
        <Typography variant="body2" color="text.secondary">{shown.length} {shown.length === 1 ? 'company' : 'companies'}</Typography>
        {pages > 1 && (
          <Pagination count={pages} page={page} onChange={(e, p) => setPage(p)} color="primary" shape="rounded" size="small" siblingCount={1} boundaryCount={1} />
        )}
      </Box>
      {shown.length === 0 ? (
        <Box sx={{ bgcolor: '#fff', borderRadius: '24px', border: '1px dashed', borderColor: 'divider', p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">{options.length ? 'No company matches your search.' : (emptyText || 'No companies yet. Add one on the Companies page.')}</Typography>
        </Box>
      ) : (
        // Two companies a row (client 2026-11-30); each card leads with the
        // brand's logo, large, then name, tagline, industry and figures.
        <Box ref={gridRef} sx={{ display: 'grid', gap: 2, gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: `${cardH}px` }}>
          {visible.map((o) => {
            const on = o.id === selectedId;
            const logo = o.brand?.logoUrl;
            const industryLabel = o.companyType ? companyTypeLabel(o.companyType) : '';
            return (
              <ButtonBase
                key={o.id}
                onClick={() => onPick(o.id)}
                aria-pressed={on}
                aria-label={`${o.name}${industryLabel ? `, ${industryLabel}` : ''}`}
                sx={{
                  display: 'flex', alignItems: 'stretch', justifyContent: 'flex-start', gap: 2, p: 1.5, textAlign: 'left', width: '100%', height: cardH, overflow: 'hidden',
                  bgcolor: '#fff', border: '2px solid', borderColor: on ? '#1b4f72' : '#e3e8ef', borderRadius: '24px',
                  boxShadow: '0 6px 18px rgba(31,51,97,0.07)', transition: 'box-shadow .15s, border-color .15s',
                  '&:hover': { borderColor: '#1b4f72', boxShadow: '0 10px 26px rgba(31,51,97,0.12)' },
                }}
              >
                {/* The logo in a circle (client 2026-12-09). */}
                <Box sx={{ width: Math.max(64, cardH - 24), height: Math.max(64, cardH - 24), alignSelf: 'center', flex: 'none', borderRadius: '50%', overflow: 'hidden', bgcolor: '#f6f8fb', border: '1px solid #e6ebf1', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 1.5, boxSizing: 'border-box' }}>
                  {logo
                    ? <Box component="img" alt="" src={getFileUrl(logo)} sx={{ maxWidth: '100%', maxHeight: 60, objectFit: 'contain', display: 'block' }} />
                    : <Typography aria-hidden sx={{ fontFamily: 'Georgia, serif', fontSize: 40, color: '#16324a' }}>{String(o.brand?.name || o.name || '?').trim().charAt(0).toUpperCase()}</Typography>}
                </Box>
                <Box sx={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 0.5 }}>
                  <Typography noWrap sx={{ fontWeight: 300, fontSize: 19, color: '#16324a' }}>{o.name}</Typography>
                  {!!o.brand?.tagline && <Typography noWrap sx={{ fontSize: 15, color: '#5b6b7c' }}>{o.brand.tagline}</Typography>}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'nowrap', mt: 0.5, minWidth: 0 }}>
                    {!!industryLabel && (
                      <Box component="span" sx={{ px: 1.25, py: 0.25, borderRadius: 999, bgcolor: '#e8f1fb', color: '#1b4f72', fontSize: 13, whiteSpace: 'nowrap', flex: 'none' }}>{industryLabel}</Box>
                    )}
                    {o.info && <Typography component="span" variant="body2" noWrap sx={{ color: '#5b6b7c', minWidth: 0 }}>{o.info}</Typography>}
                  </Box>
                </Box>
              </ButtonBase>
            );
          })}
        </Box>
      )}
    </Box>
  );
}

// The chosen company in one bar, the same on every page: logo, name, the
// card's lines, the page's own buttons (`right`) and Change company.
// `half`: on wider screens the bar takes half the width; on small laptops
// every bar takes two thirds, `full` ones (super admin's Company page,
// six buttons) the whole width (client 2026-12-06).
export function BrandBar({ option, onChange, right, half = false, full = false }) {
  // Small laptops: everything on one line, the buttons a little smaller and
  // the name shortened with … if needed (client 2026-12-05).
  const small = useSmallLaptop();
  if (!option) return null;
  return (
    <Box sx={{
      display: 'flex', alignItems: 'center', gap: small ? 1.25 : 2, flexWrap: small ? 'nowrap' : 'wrap', p: 1.75, mb: 2.5,
      // The whole width on every page (client 2026-12-09).
      width: '100%', boxSizing: 'border-box', bgcolor: '#fff', border: '2px solid #1b4f72', borderRadius: '24px', boxShadow: '0 8px 24px rgba(31,51,97,0.08)',
      // The button sizes here (a nested && selector did not apply, 2026-12-06):
      // with the page's own buttons a little bigger; Change company alone bigger still.
      ...(small ? { '& .MuiButton-root': { px: right ? 1.75 : 2.5, flexShrink: 0, justifyContent: 'flex-start', '& .MuiButton-startIcon': { mr: 0.75 } } } : {}),
    }}
    >
      {/* The logo larger, so it reads (client 2026-12-09). */}
      <BrandMark brand={option.brand} name={option.name} size={small ? 64 : 76} />
      <Box sx={{ flex: small ? '1 1 0' : '1 1 220px', minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 300, fontSize: 18, color: '#16324a' }}>{option.name}</Typography>
        <Typography noWrap color="text.secondary">
          {[option.brand?.tagline, option.companyType ? companyTypeLabel(option.companyType) : ''].filter(Boolean).join(' · ') || 'Company'}
        </Typography>
        {option.info && <Typography noWrap variant="body2" sx={{ color: '#5b6b7c' }}>{option.info}</Typography>}
      </Box>
      {small ? (
        // Small laptops: the buttons in rows of three (client 2026-12-06).
        (right || onChange) && (
          // Only Change company: a little bigger, a little in from the edge.
          <Box sx={{ display: 'grid', gridTemplateColumns: full ? 'repeat(3, minmax(170px, auto))' : 'repeat(3, auto)', gap: 1, alignItems: 'center', flexShrink: 0, mr: 1 }}>
            {right}
            {onChange && <Button variant="contained" startIcon={<SwapHorizIcon />} onClick={onChange}>Change company</Button>}
          </Box>
        )
      ) : (
        <>
          {right && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', flexShrink: 0 }}>{right}</Box>}
          {onChange && <Button variant="contained" startIcon={<SwapHorizIcon />} onClick={onChange}>Change company</Button>}
        </>
      )}
    </Box>
  );
}
