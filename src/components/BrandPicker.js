import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Box, Button, ButtonBase, InputAdornment, MenuItem, TextField, Typography, useMediaQuery } from '@mui/material';
import { useFitGrid } from '../hooks/useFitRows';
import AskField from './AskField';
import { ShowMore } from './TopPager';
import SearchIcon from '@mui/icons-material/Search';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { BrandMark, profilePercent } from '../features/admin/CompanyManagementSection';
import { companyTypeLabel as typeLabel } from '../constants/companyTypes';
import useSmallLaptop from '../hooks/useSmallLaptop';
import { getSizedFileUrl } from '../helper';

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
const CARD_W = 440;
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
// Yometel itself is always there, even with no products (client 2026-12-10).
const isYometel = (o) => /^yometel$/i.test(String(o.name || '').trim()) || /^yometel$/i.test(String(o.row?.name || '').trim());
export const shownInApp = (o) => isYometel(o) || (!!o.brand && !o.brand.hidden && Number(o.row?.productCount || 0) > 0);
// What each page's company chooser is for, in one polite line (client 2026-12-09).
const COMPANY_NOTES = {
  companies: 'Please choose a company to see or edit its profile.',
  brand: 'Please choose a company to edit its brand.',
  captureHistory: 'Please choose a company to see its scan records.',
  employeeAuditLog: 'Please choose a company to see its employees.',
  processSteps: 'Please choose a company to see its workflows.',
};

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
  // Cards keep one size; the window decides how many columns and rows fit
  // (client 2026-12-09).
  const fit = useFitGrid({ itemW: CARD_W, itemH: CARD_H, gap: 8, below: 90 });
  const gridRef = fit.ref;
  const cols = fit.cols;
  const cardH = CARD_H;
  const perPage = Math.max(1, fit.perPage);
  // "Show more" in place of page numbers (client 2026-12-20): one window of
  // cards first, then one more window each time. Once asked for more, the
  // count stays put, so the cards do not jump when the page starts to scroll.
  const [limit, setLimit] = useState(0);
  useEffect(() => { setLimit(0); }, [query, industry]);
  const count = limit || perPage;
  const visible = shown.slice(0, count);

  // In the top bar, left of the bell (client 2026-12-09): the page's button
  // (e.g. Add company) and then the search. Narrow windows keep them here.
  const wide = useMediaQuery('(min-width:1024px)');
  const [slotEl, setSlotEl] = useState(null);
  useEffect(() => {
    const find = () => setSlotEl(document.getElementById('toolbar-actions'));
    find();
    const t = setTimeout(find, 60);
    return () => clearTimeout(t);
  }, []);
  const barItems = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <AskField
        page={aiPage}
        canNavigate={!!aiPage}
        hint="companies by name"
        placeholder='e.g. "Vellacorte"'
        ariaLabel="Search companies"
        value={query}
        onChange={setQuery}
        size="small"
        fitPlaceholder={!!(wide && slotEl)}
        sx={{ width: '100%', maxWidth: 560, flexShrink: 0, '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
      />
      {/* The page's buttons on the right of the search (client 2026-12-20). */}
      {actions}
    </Box>
  );

  return (
    <Box>
      {wide && slotEl ? createPortal(barItems, slotEl) : <Box sx={{ mb: 1.5 }}>{barItems}</Box>}
      {/* Top right: how many, and the page numbers when there are more. */}
      <Typography component="h2" sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{title}</Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 40, mb: 1 }}>
        {/* A short polite line saying what to do here (client 2026-12-09). */}
        <Typography variant="body2" color="text.secondary" noWrap sx={{ flex: 1, minWidth: 0 }}>{COMPANY_NOTES[aiPage] || 'Please choose a company.'}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>{`${shown.length} ${shown.length === 1 ? 'company' : 'companies'}`}</Typography>
      </Box>
      {shown.length === 0 ? (
        <Box sx={{ bgcolor: '#fff', borderRadius: '24px', border: '1px dashed', borderColor: 'divider', p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">{options.length ? 'No company matches your search.' : (emptyText || 'No companies yet. Add one on the Companies page.')}</Typography>
        </Box>
      ) : (
        // Two companies a row (client 2026-11-30); each card leads with the
        // brand's logo, large, then name, tagline, industry and figures.
        <Box ref={gridRef} sx={fit.gridSx(visible.length)}>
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
                    ? <Box component="img" alt="" src={getSizedFileUrl(logo, 160)} sx={{ maxWidth: '100%', maxHeight: 60, objectFit: 'contain', display: 'block' }} />
                    : <Typography aria-hidden sx={{ fontFamily: 'Georgia, serif', fontSize: 40, color: '#16324a' }}>{String(o.brand?.name || o.name || '?').trim().charAt(0).toUpperCase()}</Typography>}
                </Box>
                <Box sx={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 0.5 }}>
                  <Typography noWrap sx={{ fontWeight: 300, fontSize: 19, color: '#16324a' }}>{o.name}</Typography>
                  {/* The tagline with the industry beside it, then the counts on
                      their own line (client 2026-12-10). */}
                  {(!!o.brand?.tagline || !!industryLabel) && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                      {!!o.brand?.tagline && <Typography noWrap sx={{ fontSize: 15, color: '#5b6b7c', minWidth: 0 }}>{o.brand.tagline}</Typography>}
                      {!!industryLabel && (
                        <Box component="span" sx={{ px: 1.25, py: 0.25, borderRadius: 999, bgcolor: '#e8f1fb', color: '#1b4f72', fontSize: 13, whiteSpace: 'nowrap', flex: 'none' }}>{industryLabel}</Box>
                      )}
                    </Box>
                  )}
                  {o.info && <Typography variant="body2" noWrap sx={{ color: '#5b6b7c', minWidth: 0 }}>{o.info}</Typography>}
                </Box>
              </ButtonBase>
            );
          })}
        </Box>
      )}
      {shown.length > count && <ShowMore shown={count} total={shown.length} noun="companies" onMore={() => setLimit(count + perPage)} />}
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
    // Stays at the top while the page under it scrolls (client 2026-12-09).
    <Box sx={{ position: 'sticky', top: 0, zIndex: 6, bgcolor: 'background.default', pb: 2.5 }}>
    <Box sx={{
      display: 'flex', alignItems: 'center', gap: small ? 1.25 : 2, flexWrap: 'nowrap', p: 1.75,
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
      {/* The buttons beside the logo and name, in rows of three (client
          2026-12-09: two lines rather than a row under the name). */}
      {(right || onChange) && (
        <Box sx={{ display: 'grid', gridTemplateColumns: full ? `repeat(3, minmax(${small ? 170 : 190}px, auto))` : 'repeat(3, auto)', gap: 1, alignItems: 'center', justifyContent: 'end', flexShrink: 0, mr: small ? 1 : 0.5 }}>
          {right}
          {onChange && <Button variant="contained" startIcon={<SwapHorizIcon />} onClick={onChange}>Change company</Button>}
        </Box>
      )}
    </Box>
    </Box>
  );
}
