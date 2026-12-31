import React, { useEffect, useState } from 'react';
import { Box, MenuItem, Select, Typography } from '@mui/material';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import { getAdminUserData, listBrands } from '../../helper';
import { companyOptionsFrom, shownInApp } from '../../components/BrandPicker';
import { fmtDate } from '../../utils/euDate';

// The super admin's Scans page (client 2026-12-31): one company and one
// period for Consumer scans and Staff scans alike.
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return isoDay(d); };
const PERIODS = [['all', 'All dates', null], ['0', 'Today', 0], ['6', 'Last 7 days', 6], ['29', 'Last 30 days', 29], ['364', 'Last 12 months', 364]];

let companiesOnce = null;
export function useCompanyChoices(token, enabled) {
  const [list, setList] = useState(companiesOnce || []);
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    Promise.all([listBrands(token), getAdminUserData()]).then(([res, admin]) => {
      companiesOnce = companyOptionsFrom(admin?.companies || [], res?.brands || []).filter(shownInApp);
      if (alive) setList(companiesOnce);
    }).catch(() => {});
    return () => { alive = false; };
  }, [token, enabled]);
  return list;
}

function PillSelect({ Icon, label, value, onChange, options }) {
  return (
    <Select
      value={value}
      displayEmpty
      onChange={(e) => onChange(e.target.value)}
      inputProps={{ 'aria-label': label }}
      startAdornment={<Icon sx={{ fontSize: 20, mr: 1, color: '#1b4f72' }} />}
      MenuProps={{ PaperProps: { sx: { maxHeight: 420, borderRadius: '18px' } } }}
      sx={{ height: 44, borderRadius: '22px', bgcolor: '#fff', color: '#1b4f72', fontSize: 15.5, '& .MuiSelect-select': { py: 0 }, '& .MuiSelect-icon': { color: '#1b4f72' }, '& .MuiOutlinedInput-notchedOutline': { borderColor: '#1b4f72' } }}
    >
      {options.map(([v, text]) => <MenuItem key={v} value={v}>{text}</MenuItem>)}
    </Select>
  );
}

export default function ScanFilterBar({ token, filter, onChange, note }) {
  const companies = useCompanyChoices(token, true);
  const preset = !filter.from && !filter.to ? 'all'
    : (PERIODS.find(([, , n]) => n != null && filter.from === daysAgo(n) && (!filter.to || filter.to === isoDay(new Date()))) || ['own'])[0];
  const own = [filter.from && fmtDate(filter.from), filter.to && fmtDate(filter.to)];
  const ownLabel = own[0] && own[1] ? `${own[0]} – ${own[1]}` : own[0] ? `From ${own[0]}` : `Until ${own[1]}`;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 2 }}>
      <PillSelect Icon={StorefrontOutlinedIcon} label="Company" value={companies.some((c) => c.id === filter.companyId) ? filter.companyId : ''}
        onChange={(companyId) => onChange({ ...filter, companyId })}
        options={[['', 'All companies'], ...companies.map((c) => [c.id, c.name])]} />
      <PillSelect Icon={EventOutlinedIcon} label="Period" value={preset}
        onChange={(v) => { const n = (PERIODS.find(([k]) => k === v) || [])[2]; if (v !== 'own') onChange({ ...filter, from: n == null ? '' : daysAgo(n), to: '' }); }}
        options={[...PERIODS.map(([k, text]) => [k, text]), ...(preset === 'own' ? [['own', ownLabel]] : [])]} />
      {!!note && <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto' }}>{note}</Typography>}
    </Box>
  );
}
