import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Typography, useMediaQuery } from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import HandymanOutlinedIcon from '@mui/icons-material/HandymanOutlined';
import ScheduleIcon from '@mui/icons-material/Schedule';
import EventRepeatIcon from '@mui/icons-material/EventRepeat';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import EnergySavingsLeafOutlinedIcon from '@mui/icons-material/EnergySavingsLeafOutlined';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import GppMaybeOutlinedIcon from '@mui/icons-material/GppMaybeOutlined';
import RouteOutlinedIcon from '@mui/icons-material/RouteOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import NfcIcon from '@mui/icons-material/Nfc';
import PageHeader from '../../components/PageHeader';
import AskField from '../../components/AskField';
import { useRoomHeight } from '../../hooks/useFitRows';
import { getAllCompanies, getAnalytics, getCaptureStats, getServiceRequests, listBrands, listEmployees } from '../../helper';
import { useAuth } from '../auth/AuthContext';

// The first page after signing in (client 2026-12-16, mockup "Yometel admin
// Home page by role"): a welcome, the few figures that matter to this role
// (each opens its page), and the tasks this role does, in the menu's groups.
// The whole page fits the window at every size: no scroll bar, no empty band
// at the right or the bottom.

const NAVY = '#1b4f72';
const SOFT = '0 8px 24px rgba(31,51,97,0.08)';
const fmt = (n) => (n == null ? '–' : Number(n).toLocaleString('en-US'));
const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function HomePage({
  isAdmin = false, isSupervisor = false, isWorkingEmployee = false, isCompanyAccount = false,
  company, products = [],
  canSee = () => true, onOpen = () => {}, onNewProduct, onOpenProduct, onOpenCompany,
}) {
  const { token } = useAuth();
  const ownerId = company?._id || company?.id;
  const name = String(company?.displayName || company?.name || '').trim();
  // Staff sessions keep their company's name in `name` (AuthContext).
  const companyName = isSupervisor || isWorkingEmployee ? String(company?.name || '').trim() : '';
  const leads = isSupervisor || isCompanyAccount;

  // ----- Figures -----
  const [totals, setTotals] = useState(null);
  const [staff, setStaff] = useState(null);
  const [employees, setEmployees] = useState(null);
  const [requests, setRequests] = useState(null);
  useEffect(() => {
    let live = true;
    getAnalytics(isAdmin ? null : 'Company', isAdmin ? null : ownerId).then((d) => { if (live) setTotals(d?.totals || {}); });
    getCaptureStats(token, { mine: isWorkingEmployee }).then((d) => { if (live) setStaff(d || {}); });
    if (leads) {
      listEmployees(token).then((list) => { if (live) setEmployees(Array.isArray(list) ? list.length : 0); });
      getServiceRequests(token, { status: 'open' }).then((r) => { if (live) setRequests(r?.ok ? r.data.length : null); });
    }
    return () => { live = false; };
  }, [token, isAdmin, ownerId, isWorkingEmployee, leads]);

  const days = staff?.capturesByDay || [];
  const today = localDay(new Date());
  const staffToday = staff ? (days.find((d) => d.date === today)?.count || 0) : null;
  const staffWeek = staff ? days.slice(-7).reduce((n, d) => n + (d.count || 0), 0) : null;
  const productCount = totals?.products ?? (products.length || null);
  const scanDelta = totals?.deltas?.scans;
  // Codes made for the products (client 2026-12-16): all, and the new ones.
  const codesFigure = {
    label: 'Codes created', value: totals?.codes,
    sub: totals?.codesLast30 ? `+${fmt(totals.codesLast30)} in 30 days` : (isAdmin ? 'All products' : 'Your products'),
    Icon: QrCode2Icon, page: 'generateCode',
  };

  const figures = (isWorkingEmployee ? [
    { label: 'Today', value: staffToday, sub: 'My scan records', Icon: ScheduleIcon, page: 'captureHistory' },
    { label: 'This week', value: staffWeek, sub: 'My scan records', Icon: EventRepeatIcon, page: 'captureHistory' },
    { label: 'All my records', value: staff?.total, sub: 'Since you started', Icon: FactCheckOutlinedIcon, page: 'captureHistory' },
    { label: 'Products', value: productCount, sub: 'Your company', Icon: Inventory2OutlinedIcon, page: 'products' },
  ] : isAdmin ? [
    { label: 'Products', value: productCount, sub: 'All companies', Icon: Inventory2OutlinedIcon, page: 'products' },
    codesFigure,
    { label: 'Consumers', value: totals?.users, sub: 'App accounts', Icon: PersonOutlineIcon, page: 'users' },
    { label: 'Consumer scans', value: totals?.scans, sub: scanDelta != null ? `${scanDelta > 0 ? '+' : ''}${Math.round(scanDelta)}% in 30 days` : 'All time', Icon: QrCodeScannerIcon, page: 'history' },
    { label: 'Companies', value: totals?.companies, sub: 'On the platform', Icon: ApartmentOutlinedIcon, page: 'companies' },
    { label: 'Staff scans', value: staff?.total, sub: staffWeek != null ? `${fmt(staffWeek)} this week` : 'Staff scan records', Icon: FactCheckOutlinedIcon, page: 'captureHistory' },
  ] : [
    { label: 'Products', value: productCount, sub: 'Your company', Icon: Inventory2OutlinedIcon, page: 'products' },
    codesFigure,
    { label: 'Consumer scans', value: totals?.scans, sub: scanDelta != null ? `${scanDelta > 0 ? '+' : ''}${Math.round(scanDelta)}% in 30 days` : 'Your products', Icon: QrCodeScannerIcon, page: 'history' },
    { label: 'Employees', value: employees, sub: 'Staff accounts', Icon: GroupsOutlinedIcon, page: 'employeeAuditLog' },
    { label: 'Staff scans', value: staff?.total, sub: staffWeek != null ? `${fmt(staffWeek)} this week` : 'Staff scan records', Icon: FactCheckOutlinedIcon, page: 'captureHistory' },
    { label: 'Requests to do', value: requests, sub: 'Service requests', Icon: HandymanOutlinedIcon, page: 'serviceRequests' },
  ]).filter((f) => canSee(f.page));

  // ----- Tasks, in the menu's groups. [page, label, Icon, what it is for] -----
  const groups = (isWorkingEmployee ? [
    { title: 'My work', line: 'Review the scans you have recorded in the app', Icon: FactCheckOutlinedIcon, items: [
      ['captureHistory', 'My scan records', FactCheckOutlinedIcon, 'All scans you recorded, by date'],
      ['rfidScan', 'RFID scanning', NfcIcon, 'Read RFID tags with a connected reader'],
    ] },
    { title: 'Products', line: 'Look up your company’s products and their journey', Icon: Inventory2OutlinedIcon, items: [
      ['products', 'Products', Inventory2OutlinedIcon, 'Your company’s product list'],
      ['itemSearch', 'Product analysis', TravelExploreIcon, 'See where each of your products was scanned, when, and by whom'],
    ] },
  ] : [
    { title: 'Products', line: 'Manage products, create their codes and record their impact', Icon: Inventory2OutlinedIcon, items: [
      ['products', 'Products', Inventory2OutlinedIcon, 'Add, edit and review your products'],
      ['generateCode', 'Generate codes', QrCode2Icon, 'QR, GS1, RFID, NFC and barcodes'],
      ['lca', 'Sustainability', EnergySavingsLeafOutlinedIcon, 'Life cycle and ESG figures'],
    ] },
    { title: 'Traceability', line: 'Follow each product’s journey and check every consumer and staff scan', Icon: RouteOutlinedIcon, items: [
      ['itemSearch', 'Product analysis', TravelExploreIcon, 'Each product’s journey and activity'],
      ['history', 'Scans and security', GppMaybeOutlinedIcon, 'Consumer scans and suspected copies'],
      ['captureHistory', 'Staff scan records', FactCheckOutlinedIcon, 'Scans recorded by staff in the app'],
    ] },
    { title: 'Consumers', line: isAdmin ? 'Review AI product suggestions, answer second-life requests and send announcements' : 'Review AI product suggestions and answer second-life requests', Icon: PeopleOutlineIcon, items: [
      ['recommendations', 'AI recommendations', AutoAwesomeOutlinedIcon, 'Products the AI suggests to each consumer'],
      ['serviceRequests', 'Service requests', HandymanOutlinedIcon, 'Second-life requests from consumers'],
      ...(isAdmin ? [['notifications', 'Announcements', CampaignOutlinedIcon, 'Messages to every app user']] : []),
    ] },
    isAdmin
      ? { title: 'Administration', line: 'Manage companies, staff and consumer accounts', Icon: BusinessOutlinedIcon, items: [
        ['companies', 'Companies', ApartmentOutlinedIcon, 'Brand companies on the platform'],
        ['employeeAuditLog', 'Employees', GroupsOutlinedIcon, 'Staff accounts of each company'],
        ['users', 'Consumers', PersonOutlineIcon, 'Consumer app accounts'],
      ] }
      : { title: 'Your organization', line: 'Manage your company profile, staff and workflows', Icon: BusinessOutlinedIcon, items: [
        ['brand', 'Company profile', StorefrontOutlinedIcon, 'What consumers see of your brand'],
        ['employeeAuditLog', 'Employees', GroupsOutlinedIcon, 'Staff accounts and passwords'],
        ['brand:workflows', 'Workflows', AccountTreeOutlinedIcon, 'The workflows your staff record'],
      ] },
  ]).map((g) => ({ ...g, items: g.items.filter(([page]) => canSee(page)) })).filter((g) => g.items.length);
  const rows = Math.max(1, ...groups.map((g) => g.items.length));

  // ----- Search: pages and functions -----
  const fns = useMemo(() => {
    const list = [['dashboard', 'Dashboard', 'figures charts analytics overview statistics']];
    groups.forEach((g) => g.items.forEach(([page, label, , what]) => list.push([page, label, `${g.title} ${what}`])));
    if (onNewProduct) list.push(['newProduct', 'Add a product', 'new product create']);
    if (canSee('security')) list.push(['security', 'Suspected copies', 'counterfeit fake security copy']);
    if (canSee('esg')) list.push(['esg', 'ESG', 'environment social governance sustainability']);
    if (canSee('allNotifications')) list.push(['allNotifications', 'Notifications', 'messages inbox bell']);
    if (canSee('profile')) list.push(['profile', 'My profile', 'account settings']);
    const seen = new Set();
    return list.filter(([page]) => (seen.has(page) ? false : seen.add(page)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, isWorkingEmployee, leads, onNewProduct]);
  const [q, setQ] = useState('');
  const [pick, setPick] = useState(0);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (text) => { const hay = String(text || '').toLowerCase(); return words.every((w) => hay.includes(w)); };
  // Companies for the search (super admin: all of them), loaded on the first
  // search.
  const [companyList, setCompanyList] = useState(null);
  useEffect(() => {
    if (!isAdmin || !words.length || companyList) return;
    let live = true;
    // Only companies with a brand: those have a profile page to open.
    Promise.all([listBrands(token), getAllCompanies()]).then(([res, all]) => {
      if (!live) return;
      const names = new Map((Array.isArray(all) ? all : []).map((c) => [String(c._id), c.name || '']));
      const seen = new Set();
      setCompanyList((res?.brands || []).filter((b) => b.company_id && !seen.has(String(b.company_id)) && seen.add(String(b.company_id)))
        .map((b) => ({ _id: String(b.company_id), displayName: b.name, name: names.get(String(b.company_id)) || '' })));
    });
    return () => { live = false; };
  }, [isAdmin, words.length, companyList, token]);
  // What the search finds (client 2026-12-16): pages and tasks, products,
  // and companies; choosing one opens it.
  const matches = !words.length ? [] : [
    ...fns.filter(([, label, keys]) => hit(`${label} ${keys}`)).slice(0, 4)
      .map(([page, label]) => ({ key: `p:${page}`, label, sub: groups.find((g) => g.items.some(([pg]) => pg === page))?.title || (page === 'newProduct' ? 'Products' : 'Page'), run: () => (page === 'newProduct' ? onNewProduct?.() : onOpen(page)) })),
    ...(canSee('products') && onOpenProduct ? (products || []) : [])
      .filter((pr) => hit(`${pr?.name || pr?.product_name || ''} ${pr?.skuStyleNumber || ''} ${pr?.brand_name || ''}`)).slice(0, 4)
      .map((pr) => ({ key: `r:${pr._id}`, label: pr.name || pr.product_name || 'Product', sub: ['Product', pr.brand_name || pr.skuStyleNumber].filter(Boolean).join(' · '), run: () => onOpenProduct(pr) })),
    ...(isAdmin && onOpenCompany ? (companyList || []) : [])
      .filter((c) => hit(`${c?.name || ''} ${c?.displayName || ''}`)).slice(0, 3)
      .map((c) => ({ key: `c:${c._id}`, label: c.displayName || c.name || 'Company', sub: ['Company profile', c.name && c.name !== c.displayName ? c.name : ''].filter(Boolean).join(' · '), run: () => onOpenCompany(c) })),
    ...(!isAdmin && canSee('brand') && companyName && hit(companyName)
      ? [{ key: 'c:own', label: companyName, sub: 'Company profile', run: () => onOpen('brand') }] : []),
  ];
  const open = (m) => {
    setQ('');
    m.run();
  };
  const searchRef = useRef(null);
  // Small laptops: the box is narrower, so a shorter hint that fits whole.
  const narrowSearch = useMediaQuery('(max-width:1279px)');
  const search = (
    <Box ref={searchRef} key="search" className="ask-field-wrap" sx={{ position: 'relative', flex: '1 1 220px', minWidth: 150, '@media (min-width:1024px)': { flex: '0 1 auto', width: 300 }, '@media (min-width:1024px) and (max-width:1279px)': { minWidth: 150 }, '@media (min-width:1536px)': { width: 340 } }}
      onKeyDownCapture={(e) => {
        if (!matches.length) return;
        if (e.key === 'ArrowDown') { e.preventDefault(); setPick((p) => (p + 1) % matches.length); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setPick((p) => (p - 1 + matches.length) % matches.length); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); open(matches[Math.min(pick, matches.length - 1)]); }
        else if (e.key === 'Escape') { setQ(''); }
      }}
    >
      <AskField
        value={q}
        onChange={(v) => { setQ(v); setPick(0); }}
        onSubmit={() => { if (matches.length) open(matches[Math.min(pick, matches.length - 1)]); }}
        page="home"
        hint="find a page, a task, a product or a company in the admin and open it"
        placeholder={narrowSearch ? 'Search' : 'Page, product or company'}
        ariaLabel="Find a page, product or company"
        size="small"
        sx={{ width: '100%', '&&&': { minWidth: 0 }, '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
      />
      {matches.length > 0 && (
        <Box role="listbox" aria-label="Search results" sx={{ position: 'absolute', zIndex: 30, left: 0, right: 0, top: 'calc(100% + 6px)', py: 0.75, borderRadius: '18px', bgcolor: '#fff', border: '1px solid #d4dde7', boxShadow: '0 10px 28px rgba(31,51,97,0.18)' }}>
          {matches.map((m, i) => (
            <ButtonBase key={m.key} role="option" aria-selected={i === pick} onMouseEnter={() => setPick(i)} onClick={() => open(m)}
              sx={{ display: 'flex', width: '100%', justifyContent: 'flex-start', textAlign: 'left', px: 2, py: 0.9, gap: 1, bgcolor: i === pick ? 'rgba(27,79,114,0.08)' : 'transparent' }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: 15, fontWeight: 400, color: '#1c1c1e', lineHeight: 1.3 }}>{m.label}</Typography>
                <Typography noWrap sx={{ fontSize: 12.5, fontWeight: 300, color: '#5f6b7a', lineHeight: 1.3 }}>{m.sub}</Typography>
              </Box>
              <ChevronRightIcon sx={{ ml: 'auto', color: NAVY, fontSize: 20 }} />
            </ButtonBase>
          ))}
        </Box>
      )}
    </Box>
  );
  const actions = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%', minWidth: 0, '@media (min-width:1024px)': { width: 'auto' } }}>
      <Button variant="contained" startIcon={<DashboardIcon />} onClick={() => onOpen('dashboard')}
                // The icon at every size (client 2026-12-16); smaller laptops: a little narrower.
        sx={{ flexShrink: 0, '@media (min-width:1024px) and (max-width:1279px)': { px: 1.75, '& .MuiButton-startIcon': { mr: 0.75 } } }}>Dashboard</Button>
      {search}
    </Box>
  );

  // ----- Fit the window -----
  const [roomRef, room] = useRoomHeight(22);
  // Four cards side by side when each has room for its buttons; else two
  // rows of cards, with their buttons two to a row.
  const tasksRef = useRef(null);
  const [tasksW, setTasksW] = useState(0);
  useEffect(() => {
    const el = tasksRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setTasksW(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const side = groups.length < 4 || !tasksW || tasksW >= 740;
  // Small windows (client 2026-12-16): a button's words a little smaller
  // rather than cut; the icon goes only if even that is not enough.
  useLayoutEffect(() => {
    const root = tasksRef.current;
    if (!root) return;
    root.querySelectorAll('.MuiButton-root').forEach((b) => {
      b.style.fontSize = '';
      const icon = b.querySelector('.MuiButton-startIcon');
      if (icon) icon.style.display = '';
      const over = () => b.scrollWidth > b.clientWidth + 1;
      let size = parseFloat(window.getComputedStyle(b).fontSize) || 15;
      while (over() && size > 11.5) {
        size -= 0.5;
        b.style.fontSize = `${size}px`;
      }
      if (over() && icon) icon.style.display = 'none';
    });
  });
  const pairCols = side ? 1 : 2;
  const taskRows = Math.ceil(rows / pairCols);
  // Phones: the page scrolls like any other.
  const fit = useMediaQuery('(min-width:600px)');

  return (
    <>
      <PageHeader title={name ? `Welcome, ${name}` : 'Home'} actions={actions} />
      <Box
        ref={roomRef}
        sx={{
          height: fit && room ? `${Math.max(room, 360)}px` : 'auto',
          display: 'grid',
          gridTemplateRows: 'auto auto minmax(0, 1fr)',
          gap: 'clamp(10px, 2.2vh, 24px)',
          minWidth: 0,
        }}
      >
        {/* The figures; each opens its page. */}
        <Box component="section" aria-label="Your figures" sx={{
          display: 'grid', gap: 'clamp(10px, 1.6vw, 20px)',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: `repeat(${figures.length}, minmax(0, 1fr))` },
        }}>
          {figures.map(({ label, value, sub, Icon, page }) => (
            <ButtonBase key={label} onClick={() => onOpen(page)} aria-label={`${label}: ${fmt(value)}. Opens ${page}`}
              sx={{
                containerType: 'inline-size', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 'clamp(8px, 1vw, 16px)', textAlign: 'left',
                height: 'clamp(74px, 13vh, 150px)', px: 'clamp(12px, 1.4vw, 28px)', borderRadius: '24px', bgcolor: '#fff', boxShadow: SOFT, minWidth: 0, // no outline on the figures (client 2026-12-16)
                '&:hover': { bgcolor: '#f6f9fd' }, '&:focus-visible': { outline: `2px solid ${NAVY}`, outlineOffset: 2 },
              }}>
              <Icon sx={{ color: NAVY, fontSize: 'clamp(26px, 3.6vh, 44px)', flexShrink: 0, '@container (max-width: 125px)': { display: 'none' } }} />
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 'clamp(13px, 1.7vh, 18px)', fontWeight: 300, color: '#5f6b7a', lineHeight: 1.25, whiteSpace: 'nowrap' }}>{label}</Typography>
                <Typography sx={{ fontSize: 'clamp(24px, 4.4vh, 46px)', fontWeight: 300, color: '#1c1c1e', lineHeight: 1.15 }}>{fmt(value)}</Typography>
                <Typography sx={{ fontSize: 'clamp(12px, 1.5vh, 16px)', fontWeight: 300, color: NAVY, lineHeight: 1.25, whiteSpace: 'nowrap' }}>{sub}</Typography>
              </Box>
            </ButtonBase>
          ))}
        </Box>

        {/* More room under the figures (client 2026-12-16). */}
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 2, flexWrap: 'wrap', minWidth: 0, mt: 'clamp(6px, 1.8vh, 22px)' }}>
          <Typography component="h2" sx={{ fontSize: 'clamp(18px, 2.4vh, 26px)', fontWeight: 300, color: '#1c1c1e', lineHeight: 1.2 }}>What would you like to do?</Typography>
        </Box>

        {/* The tasks. Every card has the same rows, so the buttons line up
            across the cards. */}
        {/* One grid for all the cards (each card a subgrid of it): every
            card's title block is as tall as the tallest, so the buttons line
            up across the cards whatever the length of the words. */}
        <Box component="section" ref={tasksRef} aria-label="Main tasks" sx={{
          display: 'grid', columnGap: 'clamp(10px, 1.6vw, 20px)', rowGap: 'clamp(8px, 1.3vh, 16px)', minHeight: 0,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: `repeat(${side ? groups.length : 2}, minmax(0, 1fr))` },
          // Cards end after the card with the most buttons (client 2026-12-16:
          // no empty space at the bottom of a card), so no stretching row.
          alignContent: 'start',
          ...(fit ? { gridTemplateRows: Array(side ? 1 : Math.ceil(groups.length / 2)).fill(`auto repeat(${taskRows}, auto)`).join(' ') } : {}),
        }}>
          {groups.map((g) => (
            <Box key={g.title} sx={{
              // No container query on the card itself: containment would turn the subgrid off.
              bgcolor: '#fff', borderRadius: '24px', boxShadow: SOFT, minWidth: 0, minHeight: 0, overflow: 'hidden',
              border: `1px solid ${NAVY}`, // dark blue outline (client 2026-12-16)
              // 10px more room above the title and below the last line; on
              // large screens 10px more again at the bottom (client 2026-12-16;
              // smaller screens stay as they are).
              p: 'calc(clamp(12px, 1.8vh, 26px) + 10px) clamp(12px, 1.3vw, 26px)',
              '@media (min-width:1536px)': { pb: 'calc(clamp(12px, 1.8vh, 26px) + 20px)' },
              display: 'grid', gridTemplateColumns: `repeat(${pairCols}, minmax(0, 1fr))`, columnGap: 1,
              ...(fit
                ? { gridRow: `span ${taskRows + 1}`, gridTemplateRows: 'subgrid' }
                : { gridTemplateRows: `auto repeat(${taskRows}, auto)`, rowGap: 1 }),
              // The task rows close together (client 2026-12-16: no big gaps
              // between the buttons on large screens).
              ...(fit ? { rowGap: 'calc(clamp(8px, 1.7vh, 20px) + 10px)' } : {}),
            }}>
              <Box sx={{ gridColumn: '1 / -1', alignSelf: 'start', display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0, mb: 'clamp(2px, 0.6vh, 8px)', '@media (min-width:1536px)': { mb: 'calc(clamp(2px, 0.6vh, 8px) - 10px)' } /* large screens: 10px less above the first button (client 2026-12-16) */ }}>
                <Box aria-hidden sx={{ width: 'clamp(34px, 4.6vh, 48px)', height: 'clamp(34px, 4.6vh, 48px)', borderRadius: '12px', bgcolor: '#e8f1fb', color: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  <g.Icon sx={{ fontSize: 'clamp(20px, 2.8vh, 28px)' }} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography component="h3" sx={{ fontSize: 'clamp(17px, 2.3vh, 24px)', fontWeight: 300, color: '#1c1c1e', lineHeight: 1.2, '@media (min-width:1536px)': { mb: '5px' } /* large screens: 5px under the title (client 2026-12-16) */ }}>{g.title}</Typography>
                  <Typography sx={{ fontSize: 'clamp(12.5px, 1.6vh, 16px)', fontWeight: 300, color: '#5f6b7a', lineHeight: 1.3, '@media (max-height:500px)': { display: 'none' } }}>{g.line}</Typography>
                </Box>
              </Box>
              {g.items.map(([page, label, Icon, what]) => (
                <Box key={page} sx={{ minHeight: 0, minWidth: 0 }}>
                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={<Icon />}
                    onClick={() => onOpen(page)}
                    sx={{
                      '&&': { height: 'clamp(34px, 5.2vh, 58px)', minHeight: 34 },
                      // A little more room on the left (client 2026-12-16).
                      justifyContent: 'flex-start', pl: 'clamp(14px, 1.5vw, 28px)', pr: 'clamp(10px, 1vw, 20px)', whiteSpace: 'nowrap', overflow: 'hidden',
                      fontSize: 'clamp(13px, 1.8vh, 18px)',
                    }}
                  >
                    {label}
                  </Button>
                  {/* What it is for, when the window has the room. */}
                  <Typography sx={{
                    display: pairCols > 1 ? 'none' : 'block', mt: 0.5, pl: 'clamp(14px, 1.5vw, 28px)', pr: 1, fontSize: 'clamp(12px, 1.5vh, 15px)', fontWeight: 300, color: '#5f6b7a', lineHeight: 1.3,
                    '@media (max-height:720px)': { display: 'none' },
                  }}>{what}</Typography>
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      </Box>
    </>
  );
}

