import React, { useMemo, useState } from 'react';
import { Box, Button, ButtonBase, InputAdornment, MenuItem, TextField, Typography } from '@mui/material';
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
export function BrandPickerGrid({ options = [], selectedId, onPick, title = 'Choose a company', actions = null, industryFilter = true, emptyText }) {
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

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 2 }}>
        <Typography sx={{ fontSize: 18, fontWeight: 300, color: '#16324a' }}>{title}</Typography>
        <TextField
          placeholder="Search by name or industry"
          inputProps={{ 'aria-label': 'Search companies' }}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          sx={{ flex: 1, minWidth: 220, maxWidth: 520, bgcolor: 'background.paper', borderRadius: 2 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
        />
        {industryFilter && industries.length > 1 && (
          <TextField select label="Industry" value={industry} onChange={(e) => setIndustry(e.target.value)} sx={{ minWidth: 190, bgcolor: 'background.paper', borderRadius: 2 }}>
            <MenuItem value="">All industries</MenuItem>
            {industries.map((k) => <MenuItem key={k} value={k}>{companyTypeLabel(k)}</MenuItem>)}
          </TextField>
        )}
        <Typography variant="body2" color="text.secondary">{shown.length} {shown.length === 1 ? 'company' : 'companies'}</Typography>
        {actions && <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>{actions}</Box>}
      </Box>
      {shown.length === 0 ? (
        <Box sx={{ bgcolor: '#fff', borderRadius: 3, border: '1px dashed', borderColor: 'divider', p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">{options.length ? 'No company matches your search.' : (emptyText || 'No companies yet. Add one on the Companies page.')}</Typography>
        </Box>
      ) : (
        // Two companies a row (client 2026-11-30); each card leads with the
        // brand's logo, large, then name, tagline, industry and figures.
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
          {shown.map((o) => {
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
                  display: 'flex', alignItems: 'stretch', justifyContent: 'flex-start', gap: 2.25, p: 2, textAlign: 'left', width: '100%',
                  bgcolor: on ? '#eef5fd' : '#fff', border: '1.5px solid', borderColor: on ? '#1b4f72' : '#e3e8ef', borderRadius: 4,
                  boxShadow: '0 6px 18px rgba(31,51,97,0.07)', transition: 'box-shadow .15s, border-color .15s',
                  '&:hover': { borderColor: '#1b4f72', boxShadow: '0 10px 26px rgba(31,51,97,0.12)' },
                }}
              >
                <Box sx={{ width: { xs: 120, sm: 168 }, minHeight: 104, flex: 'none', borderRadius: 3, bgcolor: '#f6f8fb', border: '1px solid #e6ebf1', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 1.5, boxSizing: 'border-box' }}>
                  {logo
                    ? <Box component="img" alt="" src={getFileUrl(logo)} sx={{ maxWidth: '100%', maxHeight: 72, objectFit: 'contain', display: 'block' }} />
                    : <Typography aria-hidden sx={{ fontFamily: 'Georgia, serif', fontSize: 40, color: '#16324a' }}>{String(o.brand?.name || o.name || '?').trim().charAt(0).toUpperCase()}</Typography>}
                </Box>
                <Box sx={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 0.5 }}>
                  <Typography noWrap sx={{ fontWeight: 300, fontSize: 19, color: '#16324a' }}>{o.name}</Typography>
                  {!!o.brand?.tagline && <Typography noWrap sx={{ fontSize: 15, color: '#5b6b7c' }}>{o.brand.tagline}</Typography>}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
                    {!!industryLabel && (
                      <Box component="span" sx={{ px: 1.25, py: 0.25, borderRadius: 999, bgcolor: '#e8f1fb', color: '#1b4f72', fontSize: 13, whiteSpace: 'nowrap' }}>{industryLabel}</Box>
                    )}
                    {o.info && <Typography component="span" variant="body2" sx={{ color: '#5b6b7c' }}>{o.info}</Typography>}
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
      ...(half && !small ? { width: { lg: '50%' } } : {}), ...(small ? { width: full ? '100%' : '66.67%' } : {}), bgcolor: '#fff', border: '1px solid #dfe5ec', borderRadius: 4, boxShadow: '0 8px 24px rgba(31,51,97,0.08)',
      // The button sizes here (a nested && selector did not apply, 2026-12-06):
      // with the page's own buttons a little bigger; Change company alone bigger still.
      ...(small ? { '& .MuiButton-root': { px: right ? 1.75 : 2.5, height: right ? 38 : 42, minHeight: right ? 38 : 42, fontSize: right ? 15 : 15.5, whiteSpace: 'nowrap', flexShrink: 0, justifyContent: 'flex-start', '& .MuiButton-startIcon': { mr: 0.75 } } } : {}),
    }}
    >
      <BrandMark brand={option.brand} name={option.name} size={small ? 44 : 52} />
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
            {onChange && <Button variant="outlined" startIcon={<SwapHorizIcon />} onClick={onChange}>Change company</Button>}
          </Box>
        )
      ) : (
        <>
          {right && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', flexShrink: 0 }}>{right}</Box>}
          {onChange && <Button variant="outlined" startIcon={<SwapHorizIcon />} onClick={onChange}>Change company</Button>}
        </>
      )}
    </Box>
  );
}
