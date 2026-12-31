import useLive from '../../utils/useLive';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Typography, useMediaQuery } from '@mui/material';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import HandymanOutlinedIcon from '@mui/icons-material/HandymanOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import ScheduleIcon from '@mui/icons-material/Schedule';
import EventRepeatIcon from '@mui/icons-material/EventRepeat';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import EnergySavingsLeafOutlinedIcon from '@mui/icons-material/EnergySavingsLeafOutlined';
import QueryStatsIcon from '@mui/icons-material/QueryStats';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import GppMaybeOutlinedIcon from '@mui/icons-material/GppMaybeOutlined';
import RouteOutlinedIcon from '@mui/icons-material/RouteOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import NfcIcon from '@mui/icons-material/Nfc';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import PageHeader from '../../components/PageHeader';
import HomeArt from './HomeArt';
import AskField from '../../components/AskField';
import FitLine from '../../components/FitLine';
import { useRoomHeight } from '../../hooks/useFitRows';
import { fmtDayMonth } from '../../utils/euDate';
import { getAllCompanies, getAnalytics, getCaptureStats, getServiceRequests, listBrands } from '../../helper';
import { startRequestsAt } from '../secondlife/requestKinds';
import { openScansToReview } from '../capture-history/CaptureHistoryPage';
import { useSuspects } from '../security/SecurityPage';
import { useAuth } from '../auth/AuthContext';
import { rentalApi, openRentalItem } from '../rental/rentalApi';
import { secondLifeApi } from '../secondlife/secondLifeApi';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import RecyclingIcon from '@mui/icons-material/Recycling';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AllInboxOutlinedIcon from '@mui/icons-material/AllInboxOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import DryCleaningOutlinedIcon from '@mui/icons-material/DryCleaningOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import MoveToInboxOutlinedIcon from '@mui/icons-material/MoveToInboxOutlined';

// The first page after signing in (client 2026-12-16, mockup "Yometel admin
// Home page by role"): a welcome, the few figures that matter to this role
// (each opens its page), and the tasks this role does, in the menu's groups.
// The whole page fits the window at every size: no scroll bar, no empty band
// at the right or the bottom.

const NAVY = '#1b4f72';
const FIGURE_LOOK = [
  { bg: 'linear-gradient(135deg, var(--y-tint) 0%, var(--y-track) 100%)', frame: 'var(--y-light)' },
  { bg: 'linear-gradient(135deg, var(--y-track) 0%, var(--y-art-a) 130%)', frame: 'var(--y-mid)' },
  { bg: 'linear-gradient(135deg, var(--y-tint) 0%, var(--y-track) 100%)', frame: 'var(--y-light)' },
  { bg: 'linear-gradient(135deg, var(--y-track) 0%, var(--y-art-a) 130%)', frame: 'var(--y-mid)' },
];
const ANALYSIS = [
  ['itemSearch', 'Traceability', RouteOutlinedIcon, 'Each product’s journey, activity and suspected copies'],
  ['lca', 'Sustainability', EnergySavingsLeafOutlinedIcon, 'Life cycle and ESG figures'],
];
const SOFT = '0 8px 24px rgba(31,51,97,0.08)';
const fmt = (n) => (n == null ? '–' : Number(n).toLocaleString('en-GB'));
const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function HomePage({
  isAdmin = false, isSupervisor = false, isWorkingEmployee = false, isCompanyAccount = false,
  company, products = [],
  canSee = () => true, onOpen = () => {}, onOpenScans, onNewProduct, onOpenProduct, onOpenCompany,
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
  const [requests, setRequests] = useState(null);
  // The Requests tab that has something open (Repair first).
  const [requestKind, setRequestKind] = useState('');
  // Rental work waiting (approve, late, not back, returns to decide).
  const [rentalTodo, setRentalTodo] = useState(null);
  const [rental, setRental] = useState(null);
  // Second life services waiting (second-life design A02, 2026-12-21).
  const [slTodo, setSlTodo] = useState(null);
  // Live (2026-12-21): a rental or second-life change reloads the figures
  // and what is waiting.
  const [liveTick, setLiveTick] = useState(0);
  useLive(() => setLiveTick((n) => n + 1));
  useEffect(() => {
    let live = true;
    getAnalytics(isAdmin ? null : 'Company', isAdmin ? null : ownerId).then((d) => { if (live) setTotals(d?.totals || {}); });
    getCaptureStats(token, { mine: isWorkingEmployee }).then((d) => { if (live) setStaff(d || {}); });
    // Not for the super admin: no "Waiting at the companies" (client 2026-12-22).
    if (leads && !isAdmin) {
      // Rentals have their own pages: Service requests counts the others.
      getServiceRequests(token, { status: 'open' }).then((r) => { 
        if (!live) return;
        const open = r?.ok ? r.data.filter((x) => x.kind !== 'rent') : null;
        setRequests(open ? open.length : null);
        setRequestKind(['repair', 'resell', 'recycle'].find((k) => (open || []).some((x) => x.kind === k)) || '');
      });
    }
    if (leads && !isAdmin) {
      // To do today (design A02_Home): approve a rental, a piece not back,
      // a late return, a return to decide on.
      Promise.all([rentalApi.summary(token), rentalApi.rentals(token, { tab: 'requests', limit: 1, order: 'work' }), rentalApi.rentals(token, { tab: 'due', limit: 40, order: 'work' })]).then(([sum, req, due]) => {
        if (!live || !sum.ok) return;
        setRental(sum.data);
        const list = [];
        const first = req.ok ? req.data.items[0] : null;
        const one = (r) => (r?.items?.length > 1 ? `${r.items.length} pieces` : [r?.items?.[0]?.productName?.split(' ').slice(-1)[0]?.toLowerCase(), r?.items?.[0]?.size ? `size ${r.items[0].size}` : ''].filter(Boolean).join(', '));
        const items = due.ok ? due.data.items : [];
        const late = items.find((r) => r.overdue);
        if (late) list.push({ key: 'rn-late', title: sum.data.rentals.overdue > 1 ? `${sum.data.rentals.overdue} returns are late` : 'A return is late', sub: `${late.ref}, ${late.daysLate} ${late.daysLate === 1 ? 'day' : 'days'} late`, Icon: ScheduleIcon, page: 'rentals', before: () => (sum.data.rentals.overdue > 1 ? openRentalItem('rentalsList', ['due', 'overdue', 'Overdue']) : openRentalItem('rentals', late.ref)) });
        if (first) list.push({ key: 'rn-req', title: (sum.data.rentals.requests + sum.data.rentals.extensionAsked) > 1 ? (isAdmin ? `${sum.data.rentals.requests + sum.data.rentals.extensionAsked} rentals to approve` : `Approve ${sum.data.rentals.requests + sum.data.rentals.extensionAsked} rentals`) : (isAdmin ? 'A rental to approve' : 'Approve a rental'), sub: `Oldest: ${first.ref}, ${one(first)}`, Icon: EventNoteOutlinedIcon, page: 'rentals', before: () => openRentalItem('rentals', first.ref) });
        const nb = (sum.data.batches.open || []).find((b) => b.status === 'sent' && b.back < b.total && b.backBy && new Date(b.backBy) <= new Date());
        if (nb) list.push({ key: 'rn-nb', title: `${nb.total - nb.back > 1 ? `${nb.total - nb.back} pieces` : 'A piece'} not back from ${nb.kind === 'repair' ? 'repair' : 'cleaning'}`, sub: `${nb.ref}, due back ${fmtDayMonth(nb.backBy)}`, Icon: ErrorOutlineIcon, page: 'rentalCleaning', before: () => openRentalItem('cleaning', nb.ref) });
        const dec = items.find((r) => r.status === 'inspection');
        if (dec) list.push({ key: 'rn-dec', title: isAdmin ? 'A returned rental to check' : 'Check a returned rental', sub: `${dec.ref}, ${dec.items.length} ${dec.items.length === 1 ? 'piece' : 'pieces'} back in the boutique`, Icon: MoveToInboxOutlinedIcon, page: 'rentals', before: () => openRentalItem('rentals', dec.ref) });
        setRentalTodo(list);
      });
      secondLifeApi.summary(token).then((sl) => {
        if (!live || !sl.ok) return;
        const d = sl.data;
        const list = [];
        const plural = (n, one, many) => (n === 1 ? one : many.replace('{n}', fmt(n)));
        if (d.toQuote + d.toSend > 0) list.push({ key: 'sl-quote', title: isAdmin ? plural(d.toQuote + d.toSend, 'A repair quote to send', '{n} repair quotes to send') : plural(d.toQuote + d.toSend, 'Send a repair quote', 'Send {n} repair quotes'), sub: 'Pieces handed in for repair', Icon: ReceiptLongOutlinedIcon, page: 'serviceRequests' });
        if (d.toCheck + d.toGiveBack > 0) list.push({ key: 'sl-offer', title: isAdmin ? plural(d.toCheck, 'A final offer to make', '{n} final offers to make') : plural(d.toCheck, 'Make a final offer', 'Make {n} final offers'), sub: plural(d.toCheck, 'A piece handed in to sell back', '{n} pieces handed in to sell back'), Icon: SellOutlinedIcon, page: 'serviceRequests' });
        if (d.preOwned?.toList > 0) list.push({ key: 'sl-list', title: isAdmin ? plural(d.preOwned.toList, 'A piece to list for resale', '{n} pieces to list for resale') : plural(d.preOwned.toList, 'List a piece for resale', 'List {n} pieces for resale'), sub: 'Bought back and checked', Icon: SellOutlinedIcon, page: 'preOwned' });
        if (d.bag && d.bag.pieces >= d.bag.capacity) list.push({ key: 'sl-bag', title: isAdmin ? 'A recycling bag is full' : 'Send the recycling bag', sub: `${d.bag.ref}, ${d.bag.pieces} pieces`, Icon: RecyclingIcon, page: 'recycling' });
        setSlTodo(list);
      });
    }
    return () => { live = false; };
  }, [token, isAdmin, ownerId, isWorkingEmployee, leads, liveTick]);


  // A code that looks copied, for the brand to check first.
  const { suspects } = useSuspects(token, leads && !isAdmin);
  const copies = (suspects || []).filter((r) => r.level === 'high' && !r.blocked);

  const days = staff?.capturesByDay || [];
  const today = localDay(new Date());
  const staffToday = staff ? (days.find((d) => d.date === today)?.count || 0) : null;
  const staffWeek = staff ? days.slice(-7).reduce((n, d) => n + (d.count || 0), 0) : null;
  const toReview = staff?.toReview || 0;
  const productCount = totals?.products ?? (products.length || null);
  // Consumer scans of the last 30 days, compared with the 30 days before
  // (client 2026-12-31; it was the growth of the all-time total).
  const monthAgo = new Date();
  monthAgo.setDate(monthAgo.getDate() - 29);
  const scans30 = totals?.scansLast30;
  const scanDelta = totals?.scansPrev30 ? Math.round((100 * (scans30 - totals.scansPrev30)) / totals.scansPrev30) : null;
  const scansFigure = {
    label: 'Consumer scans', value: scans30, sub: `Last 30 days${scanDelta != null ? `, ${scanDelta > 0 ? '+' : ''}${scanDelta}%` : ''}`,
    hint: scanDelta != null ? 'Compared with the 30 days before' : '',
    Icon: QrCodeScannerIcon, page: 'history', open: onOpenScans ? () => onOpenScans(localDay(monthAgo)) : undefined,
  };
  const rentalAsks = (rental?.rentals?.requests || 0) + (rental?.rentals?.extensionAsked || 0);
  const requestsFigure = {
    label: 'Open requests', value: rental?.units?.total ? rentalAsks + (requests || 0) : requests,
    sub: rental?.units?.total ? `${fmt(rentalAsks)} ${rentalAsks === 1 ? 'rental' : 'rentals'}, ${fmt(requests || 0)} ${requests === 1 ? 'service request' : 'service requests'}` : 'Repair, buy-back, recycling',
    Icon: HandymanOutlinedIcon,
    // Opens on a tab that has something open.
    ...(requestKind || !rentalAsks ? { page: 'serviceRequests', after: () => startRequestsAt(requestKind || 'repair') } : { page: 'rentals' }),
  };
  // Codes made for the products (client 2026-12-16): all, and the new ones.
  const codesFigure = {
    label: 'Codes created', value: totals?.codes,
    sub: totals?.codesLast30 ? `+${fmt(totals.codesLast30)} in 30 days` : (isAdmin ? 'All products' : 'Your products'),
    // The super admin has no Generate codes page (2026-12-21): Products.
    Icon: QrCode2Icon, page: canSee('generateCode') ? 'generateCode' : 'products',
  };

  // Four figures, a quick summary (client 2026-12-17); every figure in detail
  // is on the Analytics Dashboard. Each role its own work (client 2026-12-31).
  const figures = (isWorkingEmployee ? [
    { label: 'My scans today', value: staffToday, sub: 'Recorded in the app', Icon: ScheduleIcon, page: 'captureHistory' },
    { label: 'My scans this week', value: staffWeek, sub: 'Last 7 days', Icon: EventRepeatIcon, page: 'captureHistory' },
    { label: 'To review', value: staff ? toReview : null, sub: 'Flagged scans', Icon: FlagOutlinedIcon, page: 'captureHistory', before: toReview ? openScansToReview : undefined },
    { label: 'All my scans', value: staff?.total, sub: 'Since you started', Icon: FactCheckOutlinedIcon, page: 'captureHistory' },
  ] : isAdmin ? [
    { label: 'Companies', value: totals?.companies, sub: 'On the platform', Icon: ApartmentOutlinedIcon, page: 'companies' },
    { label: 'Products', value: productCount, sub: 'All companies', Icon: Inventory2OutlinedIcon, page: 'products' },
    codesFigure,
    scansFigure,
  ] : rental?.units?.total ? [
    // A house that rents: what waits for an answer, what is late, what is out.
    requestsFigure,
    { label: 'Late returns', value: rental.rentals.overdue || 0, sub: rental.rentals.oldestOverdue ? `Oldest due ${fmtDayMonth(rental.rentals.oldestOverdue)}` : 'Every piece on time', Icon: ScheduleIcon, page: 'rentals', before: rental.rentals.overdue ? () => openRentalItem('rentalsList', ['due', 'overdue', 'Overdue']) : undefined },
    { label: 'On rent', value: rental.rentals.onRent || 0, sub: `${fmt(rental.units.available || 0)} pieces ready to rent`, Icon: EventNoteOutlinedIcon, page: 'rentals', before: rental.rentals.onRent ? () => openRentalItem('rentalsList', ['active', 'out', 'With consumers now']) : undefined },
    scansFigure,
  ] : [
    requestsFigure,
    { label: 'Products', value: productCount, sub: 'Your company', Icon: Inventory2OutlinedIcon, page: 'products' },
    codesFigure,
    scansFigure,
  ]).filter((f) => canSee(f.page));

  // ----- To do today (client 2026-12-20: on top of Quick actions) -----
  // What is waiting now, each opening its page; nothing waiting, one line.
  // As the design (A02_Home): up to four cards, each a round icon, what to
  // do, one line of detail and ›.
  const todo = [
    // An employee's own flagged scans (client 2026-12-31).
    isWorkingEmployee && toReview ? { key: 'review', title: toReview === 1 ? 'Review a scan' : `Review ${fmt(toReview)} scans`, sub: 'Flagged when it was recorded', Icon: FlagOutlinedIcon, page: 'captureHistory', before: openScansToReview } : null,
    ...(rentalTodo || []).slice(0, 2),
    copies.length ? { key: 'copy', title: copies.length === 1 ? 'Check a likely copy' : `Check ${fmt(copies.length)} likely copies`, sub: `${copies[0].productName}, code #${copies[0].qrcodeId}`, Icon: GppMaybeOutlinedIcon, page: 'security' } : null,
    ...(slTodo || []),
    ...(rentalTodo || []).slice(2),
    requests && !(slTodo || []).length && (rentalTodo || []).length < 4 ? { key: 'req', title: isAdmin ? (requests === 1 ? 'A service request to answer' : `${fmt(requests)} service requests to answer`) : requests === 1 ? 'Answer a service request' : `Answer ${fmt(requests)} service requests`, sub: 'Repair, resale and recycling', Icon: HandymanOutlinedIcon, page: 'serviceRequests' } : null,
    staffToday ? { key: 'scans', title: `${fmt(staffToday)} scans recorded today`, sub: isWorkingEmployee ? 'My scans' : 'Staff scans', Icon: FactCheckOutlinedIcon, page: 'captureHistory' } : null,
  ].filter((x) => x && canSee(x.page)).slice(0, 4);

  // ----- Tasks, in the menu's groups (client 2026-12-16 "Quick actions"
  // mockup): each card's first task is its main button, the others are rows
  // under it. [page, menu label, Icon, what it is for (search), card label]
  const groups = (isWorkingEmployee ? [
    // One card for each task (client 2026-12-31).
    { title: 'Products', line: 'See your company’s products and their details.', Icon: Inventory2OutlinedIcon, Art: 'parcel', items: [
      ['products', 'Products', Inventory2OutlinedIcon, 'Your company’s product list', 'View products'],
    ] },
    { title: 'Rental inventory', line: 'See each rental piece, its place and when it is due back.', Icon: AllInboxOutlinedIcon, Art: 'people', items: [
      ['rentalInventory', 'Rental inventory', AllInboxOutlinedIcon, 'Every piece for rent, its place and its consumer', 'View inventory'],
    ] },
    { title: 'My scans', line: 'See every scan you recorded, by date.', Icon: FactCheckOutlinedIcon, Art: 'checklist', items: [
      ['captureHistory', 'My scans', FactCheckOutlinedIcon, 'All scans you recorded, by date', 'View my scans'],
    ] },
    { title: 'RFID scanning', line: 'Read RFID tags with a connected reader.', Icon: NfcIcon, Art: 'codes', items: [
      ['rfidScan', 'RFID scanning', NfcIcon, 'Read RFID tags with a connected reader', 'Start scanning'],
    ] },
  ] : [
    // A Supervisor's Traceability and Sustainability sit with the products
    // (client 2026-12-31); the super admin has a card for Product analysis.
    { title: 'Products', line: isAdmin ? 'View every company’s products and codes. Each Supervisor edits their own.' : 'Add products, create their codes, and follow each product and its impact.', Icon: Inventory2OutlinedIcon, Art: 'parcel', items: [
      ['products', 'Products', Inventory2OutlinedIcon, isAdmin ? 'Every company’s products' : 'Add, edit and review your products', isAdmin ? 'View products' : 'Manage products'],
      ['generateCode', 'Product codes', QrCode2Icon, isAdmin ? 'View the codes each company created' : 'QR, GS1, RFID, NFC and barcodes'],
      ...(isAdmin ? [] : ANALYSIS),
    ] },
    isAdmin && { title: 'Product analysis', line: 'Follow products, scans and suspected copies across all companies.', Icon: QueryStatsIcon, Art: 'codes', items: [
      ...ANALYSIS,
      ['history', 'Scans', QrCodeScannerIcon, 'Consumer scans and staff scans'],
      ['recommendations', 'AI recommendations', AutoAwesomeOutlinedIcon, 'Products the AI suggests to each consumer'],
    ] },
    { title: 'Second life services', line: isAdmin ? 'Follow repair, buy-back, recycling and rental at every company.' : 'Answer consumers’ requests and care for pieces.', Icon: RecyclingIcon, Art: 'people', items: [
      ['serviceRequests', 'Requests', HandymanOutlinedIcon, 'Consumers’ repair, buy-back, recycling and rental requests', isAdmin ? 'View requests' : 'Answer requests'],
      ['preOwned', 'Resale inventory', SellOutlinedIcon, 'Pieces bought back, to list in the boutique'],
      ['rentalInventory', 'Rental inventory', AllInboxOutlinedIcon, 'Every piece for rent, its place and its consumer'],
      ['rentalCleaning', 'Rental care', DryCleaningOutlinedIcon, 'Cleaning and repair of rental pieces, at the cleaner or the atelier'],
    ] },
    !isAdmin && { title: 'Daily work', line: 'Follow your staff’s scans and read RFID tags.', Icon: WorkOutlineIcon, Art: 'checklist', items: [
      ['captureHistory', 'Staff scans', FactCheckOutlinedIcon, 'Scans recorded by staff in the app'],
      ['rfidScan', 'RFID scanning', NfcIcon, 'Read RFID tags with a connected reader'],
    ] },
    isAdmin
      ? { title: 'Administration', line: 'Manage companies, employees and consumers, and send announcements.', Icon: BusinessOutlinedIcon, Art: 'buildings', items: [
        ['companies', 'Companies', ApartmentOutlinedIcon, 'Brand companies on the platform', 'Manage companies'],
        ['employeeAuditLog', 'Employees', GroupsOutlinedIcon, 'Staff accounts of each company'],
        ['users', 'Consumers', PersonOutlineIcon, 'Consumer app accounts'],
        ['notifications', 'Announcements', CampaignOutlinedIcon, 'Messages to every app user'],
      ] }
      : { title: 'My organisation', line: 'Manage your team and your brand.', Icon: BusinessOutlinedIcon, Art: 'buildings', items: [
        ['employeeAuditLog', 'Employees', GroupsOutlinedIcon, 'Staff accounts and passwords', 'Manage employees'],
        ['brand', 'Company brand', StorefrontOutlinedIcon, 'What consumers see of your brand'],
      ] },
  ]).filter(Boolean).map((g) => ({ ...g, items: g.items.filter(([page]) => canSee(page)) })).filter((g) => g.items.length);
  const rows = Math.max(1, ...groups.map((g) => g.items.length));

  // ----- Search: pages and functions -----
  const fns = useMemo(() => {
    const list = [['dashboard', 'Analytics dashboard', 'figures charts analytics dashboard trends countries reports statistics']];
    groups.forEach((g) => g.items.forEach(([page, label, , what]) => list.push([page, label, `${g.title} ${what}`])));
    if (onNewProduct) list.push(['newProduct', 'Add a product', 'new product create']);
    // Pages in the menu that no card shows.
    if (canSee('itemSearch')) list.push(['itemSearch', 'Traceability', 'product analysis journey activity origin']);
    if (!isWorkingEmployee && canSee('history')) list.push(['history', 'Consumer scans', 'scans history places']);
    if (!isWorkingEmployee && canSee('captureHistory')) list.push(['captureHistory', 'Staff scans', 'scan records employees work']);
    if (canSee('recommendations')) list.push(['recommendations', 'AI recommendations', 'products the ai suggests consumer preview']);
    if (canSee('rentals')) list.push(['rentals', 'Rental requests', 'rent rentals due back']);
    if (canSee('rentalSettings')) list.push(['rentalSettings', 'Rental settings', 'prices deposits cleaning partners fees']);
    if (canSee('secondLifeSettings')) list.push(['secondLifeSettings', 'Second life settings', 'repair resale prices recycling vouchers']);
    if (canSee('security')) list.push(['security', 'Suspected copies', 'counterfeit fake security copy']);
    if (canSee('esg')) list.push(['esg', 'ESG', 'environment social governance sustainability']);
    if (canSee('allNotifications')) list.push(['allNotifications', 'Notifications', 'messages inbox bell']);
    if (canSee('profile')) list.push(['profile', 'My profile', 'account settings']);
    if (canSee('editProfile')) list.push(['editProfile', 'Edit profile', 'my account user name profile picture cover image password']);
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
      .map((c) => ({ key: `c:${c._id}`, label: c.displayName || c.name || 'Company', sub: ['Company', c.name && c.name !== c.displayName ? c.name : ''].filter(Boolean).join(' · '), run: () => onOpenCompany(c) })),
    ...(!isAdmin && canSee('brand') && companyName && hit(companyName)
      ? [{ key: 'c:own', label: companyName, sub: 'Company brand', run: () => onOpen('brand') }] : []),
  ];
  const open = (m) => {
    setQ('');
    m.run();
  };
  const searchRef = useRef(null);
  // The whole hint at every size (client 2026-12-16): its words get a
  // little smaller when the box is too narrow for them.
  const [hintSize, setHintSize] = useState(null);
  const hintWatch = useRef({ input: null, ro: null });
  // The box may be drawn in the top bar after this page, so look each time
  // and watch the box once it is there.
  useLayoutEffect(() => {
    const input = searchRef.current?.querySelector('input');
    if (!input || hintWatch.current.input === input || typeof ResizeObserver === 'undefined') return;
    hintWatch.current.ro?.disconnect();
    const fit = () => {
      const cs = window.getComputedStyle(input);
      const room = input.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0) - 2;
      const ctx = document.createElement('canvas').getContext('2d');
      const base = parseFloat(cs.fontSize) || 16;
      ctx.font = `${cs.fontWeight} ${base}px ${cs.fontFamily}`;
      const w = ctx.measureText(input.placeholder || '').width;
      setHintSize(w > room && room > 0 ? Math.max(9, Math.floor((base * room / w) * 2) / 2) : null);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(input);
    hintWatch.current = { input, ro };
  });
  useEffect(() => () => hintWatch.current.ro?.disconnect(), []);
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
        placeholder="Page, product or company"
        ariaLabel="Find a page, product or company"
        size="small"
        sx={{ width: '100%', '&&&': { minWidth: 0 }, '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 }, ...(hintSize ? { '& input::placeholder': { fontSize: `${hintSize}px` } } : {}) }}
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
  // Not side by side: two columns, or three for five cards (two rows, not three).
  const cols = side ? groups.length : groups.length > 4 ? 3 : 2;
  // A card's main button width, for the Dashboard button.
  const [mainBtnW, setMainBtnW] = useState(0);
  // Space from the cards' right edge to the last card's main button, so the
  // Dashboard button lines up with it (client 2026-12-16).
  const [dashInset, setDashInset] = useState(0);
  // Small windows (client 2026-12-16): a button's words a little smaller
  // rather than cut; the icon goes only if even that is not enough.
  useLayoutEffect(() => {
    const root = tasksRef.current;
    if (!root) return;
    root.querySelectorAll('.MuiButton-root').forEach((b) => {
      b.style.fontSize = '';
      const icon = b.querySelector('.MuiButton-startIcon');
      if (icon) icon.style.display = '';
      const arrow = b.querySelector('.MuiButton-endIcon');
      if (arrow) arrow.style.display = '';
      const over = () => b.scrollWidth > b.clientWidth + 1;
      // The arrow goes first, then the words get smaller.
      if (over() && arrow) arrow.style.display = 'none';
      let size = parseFloat(window.getComputedStyle(b).fontSize) || 15;
      while (over() && size > 11.5) {
        size -= 0.5;
        b.style.fontSize = `${size}px`;
      }
      if (over() && icon) icon.style.display = 'none';
    });
    // Row names and card titles: a little smaller rather than cut or on two lines.
    root.querySelectorAll('.qa-row-label, .qa-card-title').forEach((t) => {
      t.style.fontSize = '';
      let size = parseFloat(window.getComputedStyle(t).fontSize) || 15;
      while (t.scrollWidth > t.clientWidth + 1 && size > 10.5) {
        size -= 0.5;
        t.style.fontSize = `${size}px`;
      }
    });
    // Cards too tall: their explaining lines get smaller, then go, then the
    // small icon above each title, so every button stays (client
    // 2026-12-23); only then one row fewer.
    if (fit && root.scrollHeight > root.clientHeight + 1) {
      if (tight < 3) setTight(tight + 1);
      else if (Math.min(rows, rowCap) > 1) setRowCap(Math.min(rows, rowCap) - 1);
    }
    const first = root.querySelector('.MuiButton-root');
    const w = first ? Math.round(first.getBoundingClientRect().width) : 0;
    if (w && w !== mainBtnW) setMainBtnW(w);
    const all = root.querySelectorAll('.MuiButton-root');
    // The right-most button (with five cards in two columns the last card is on the left).
    const right = Math.max(0, ...[...all].map((x) => x.getBoundingClientRect().right));
    const inset = all.length ? Math.max(0, Math.round(root.getBoundingClientRect().right - right)) : 0;
    if (inset !== dashInset) setDashInset(inset);
  });
  // Card rows: icon, title, line, main button, then the other tasks. Rows
  // that do not fit the window are left out (they stay in the menu), so no
  // row is cut and the page does not scroll (user, 2026-12-21).
  const [rowCap, setRowCap] = useState(99);
  const [tight, setTight] = useState(0);
  useEffect(() => { setRowCap(99); setTight(0); }, [room, tasksW, rows]);
  const cardRows = 3 + Math.max(1, Math.min(rows, rowCap));
  // Narrow cards: the menu's short names and no chevrons, so nothing is cut.
  const narrowCards = !!tasksW && tasksW / cols < 250;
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
          gridTemplateRows: 'auto auto auto minmax(0, 1fr)',
          gap: 'clamp(10px, 2.2vh, 24px)',
          minWidth: 0,
        }}
      >
        {/* The figures; each opens its page. */}
        <Box component="section" aria-label="Your figures" sx={{
          mt: '10px', // 10px under the page title (client 2026-12-16)
          display: 'grid', gap: 'clamp(10px, 1.6vw, 20px)',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: `repeat(${figures.length}, minmax(0, 1fr))` },
        }}>
          {figures.map(({ label, value, sub, hint, Icon, page, before, open: openIt, after }, i) => (
            <ButtonBase key={label} title={hint || undefined} onClick={() => { if (openIt) { openIt(); return; } before?.(); onOpen(page); after?.(); }} aria-label={`${label}: ${fmt(value)}${sub ? `, ${sub}` : ''}`}
              sx={{
                containerType: 'inline-size', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 'clamp(8px, 1vw, 16px)', textAlign: 'left',
                // Lower with Waiting for you under them (client 2026-12-23).
                height: isAdmin ? 'clamp(74px, 13vh, 150px)' : 'clamp(62px, 9.5vh, 112px)', px: 'clamp(12px, 1.4vw, 28px)', borderRadius: '24px', minWidth: 0, boxSizing: 'border-box',
                // A coloured box in a coloured frame, one step deeper from
                // card to card (client 2026-12-30).
                backgroundImage: FIGURE_LOOK[i % 4].bg, border: `2px solid ${FIGURE_LOOK[i % 4].frame}`, boxShadow: '0 6px 18px rgba(27,79,114,0.14)',
                transition: 'box-shadow 140ms, transform 140ms',
                '&:hover': { boxShadow: '0 10px 24px rgba(27,79,114,0.24)', transform: 'translateY(-1px)' }, '&:focus-visible': { outline: `2px solid ${NAVY}`, outlineOffset: 2 },
              }}>
              {/* Light, not bold (client 2026-12-23): a small icon in a pale round, as the waiting cards. */}
              <Box sx={{ width: 'clamp(38px, 5.4vh, 48px)', height: 'clamp(38px, 5.4vh, 48px)', flex: 'none', borderRadius: '50%', backgroundImage: 'linear-gradient(135deg,#2a78bd,#1b4f72)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', '@container (max-width: 150px)': { display: 'none' } }}><Icon sx={{ fontSize: 'clamp(19px, 2.6vh, 24px)' }} /></Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 'clamp(13px, 1.7vh, 18px)', fontWeight: 400, color: '#3a4757', lineHeight: 1.25, whiteSpace: 'nowrap' }}>{label}</Typography>
                <Typography sx={{ fontSize: 'clamp(22px, 3.4vh, 34px)', fontWeight: 300, color: '#1c1c1e', lineHeight: 1.2 }}>{fmt(value)}</Typography>
                <Typography sx={{ fontSize: 'clamp(12px, 1.5vh, 16px)', fontWeight: 300, color: NAVY, lineHeight: 1.25, whiteSpace: 'nowrap' }}>{sub}</Typography>
              </Box>
            </ButtonBase>
          ))}
        </Box>

        {/* To do today, on top of Quick actions (client 2026-12-20); hidden for
            the super admin (client 2026-12-22). */}
        {!isAdmin && <Box component="section" aria-label={isAdmin ? 'Waiting at the companies' : 'Waiting for you'} sx={{ minWidth: 0, mt: 'clamp(4px, 1.2vh, 14px)' }}>
          <Typography component="h2" sx={{ fontSize: 'clamp(18px, 2.4vh, 22px)', fontWeight: 300, color: '#1c1c1e', lineHeight: 1.2, mb: 'clamp(8px, 1.4vh, 14px)' }}>{isAdmin ? 'Waiting at the companies' : 'Waiting for you'}</Typography>
          {todo.length ? (
            <Box sx={{ display: 'grid', gap: 'clamp(10px, 1.6vw, 20px)', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
              {todo.map(({ key, title, sub, Icon, page, before }) => (
                <ButtonBase key={key} onClick={() => { before?.(); onOpen(page); }} aria-label={`${title}. ${sub}`}
                  sx={{ containerType: 'inline-size', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 1.5, textAlign: 'left', minWidth: 0, px: 2, py: 1.5, borderRadius: '20px', bgcolor: '#fff', boxShadow: SOFT, '&:hover': { bgcolor: '#f6f9fd' }, '&:focus-visible': { outline: `2px solid ${NAVY}`, outlineOffset: 2 } }}>
                  <Box sx={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', bgcolor: '#e8f1fb', color: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center', '@container (max-width: 250px)': { display: 'none' } }}><Icon sx={{ fontSize: 22 }} /></Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    {/* One line each at any window size, light type (client 2026-12-23). */}
                    <FitLine max={16.5} min={10} sx={{ color: '#1c1c1e', lineHeight: 1.3 }}>{title}</FitLine>
                    <FitLine max={14} min={9} sx={{ color: '#5f6b7a', lineHeight: 1.3 }}>{sub}</FitLine>
                  </Box>
                  <ChevronRightIcon sx={{ color: NAVY, fontSize: 20, flex: 'none' }} />
                </ButtonBase>
              ))}
            </Box>
          ) : (
            <Typography sx={{ fontSize: 15, fontWeight: 300, color: '#5f6b7a' }}>Nothing is waiting for you.</Typography>
          )}
        </Box>}

        {/* "Quick actions" and what it is for (client 2026-12-16 mockup). */}
        {/* Dashboard at the right of this heading (client 2026-12-16). */}
        <Box sx={{ minWidth: 0, mt: 'clamp(6px, 1.8vh, 22px)', '@media (min-height:700px)': { mb: '10px' } /* 10px more above the cards (client 2026-12-17); short windows unchanged */, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
          <Box sx={{ minWidth: 0, width: { xs: '100%', sm: 'auto' } }}>
          {/* The same size as "Waiting for you" above (client 2026-12-21). */}
          <Typography component="h2" sx={{ fontSize: 'clamp(18px, 2.4vh, 22px)', fontWeight: 300, color: '#1c1c1e', lineHeight: 1.2 }}>Quick actions</Typography>
          <Typography sx={{ fontSize: 'clamp(13px, 1.8vh, 18px)', fontWeight: 300, color: '#5f6b7a', lineHeight: 1.3, mt: '2px' }}>What would you like to do?</Typography>
          </Box>
          {/* As wide and tall as a card's main button, with its arrow (client 2026-12-16). */}
          <Button variant="contained" startIcon={<AnalyticsIcon />} endIcon={<ArrowForwardIcon />} onClick={() => onOpen('dashboard')}
            sx={{
              flexShrink: 0, width: { xs: '100%', sm: mainBtnW || 'auto' }, mr: { xs: 0, sm: `${dashInset}px` }, '&&': { height: 'clamp(38px, 5.4vh, 56px)', minHeight: 38, fontWeight: 300 },
              justifyContent: 'flex-start', pl: 'clamp(14px, 1.3vw, 24px)', pr: 'clamp(12px, 1.1vw, 20px)', whiteSpace: 'nowrap',
              fontSize: 'clamp(13px, 1.8vh, 17px)', '& .MuiButton-endIcon': { ml: 'auto', pl: 1 },
            }}>View analytics</Button>
        </Box>

        {/* The tasks: one card per group, its main task as a button and the
            others as rows under it. One grid for all the cards (each card a
            subgrid of it), so titles, buttons and rows line up across the
            cards whatever the length of the words. */}
        <Box component="section" ref={tasksRef} aria-label="Quick actions" sx={{
          display: 'grid', columnGap: 'clamp(10px, 1.6vw, 22px)', rowGap: 'clamp(8px, 1.3vh, 16px)', minHeight: 0,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: `repeat(${cols}, minmax(0, 1fr))` },
          alignContent: 'start',
          ...(fit ? { gridTemplateRows: Array(Math.ceil(groups.length / cols)).fill(`repeat(${cardRows}, auto)`).join(' ') } : {}),
        }}>
          {/* The gradients the card pictures are painted with. */}
          <Box component="svg" aria-hidden sx={{ position: 'absolute', width: 0, height: 0 }}>
            <defs>
              <radialGradient id="homeWave" cx="1" cy="0" r="0.8">
                <stop offset="0" stopColor="var(--y-tint, #d9e8f8)" />
                <stop offset="0.55" stopColor="var(--y-tint-light, #e9f2fb)" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </radialGradient>
            </defs>
          </Box>
          {groups.map((g) => {
            const [main, ...rest] = g.items;
            const [mainPage, mainLabel, MainIcon, , mainCta] = main;
            return (
              <Box key={g.title} sx={{
                // No container query on the card itself: containment would turn the subgrid off.
                position: 'relative', bgcolor: '#fff', borderRadius: '24px', boxShadow: '0 10px 30px rgba(31,51,97,0.08)',
                minWidth: 0, minHeight: 0, overflow: 'hidden',
                p: 'clamp(14px, 2.2vh, 28px) clamp(14px, 1.4vw, 26px) clamp(12px, 1.8vh, 22px)',
                display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', rowGap: 0,
                ...(fit ? { gridRow: `span ${cardRows}`, gridTemplateRows: 'subgrid' } : { gridTemplateRows: `repeat(${cardRows}, auto)` }),
              }}>
                {/* A large soft picture of the card's subject on a pale wave,
                    top right (client mockup 2026-12-16). */}
                <Box aria-hidden sx={{
                  position: 'absolute', top: 0, right: 0, width: 'clamp(150px, 12vw, 240px)', height: 'clamp(110px, 15vh, 180px)', pointerEvents: 'none',
                  // Five narrow cards (client 2026-12-23: Rental management and Second life
                  // as two groups): no picture, so it does not run under the title.
                  display: side && !narrowCards ? 'block' : 'none', '@media (max-height:560px)': { display: 'none' },
                }}>
                  <Box component="svg" viewBox="0 0 240 180" preserveAspectRatio="none" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                    <path d="M70 0 C95 40 120 62 170 78 C205 90 225 120 240 150 L240 0 Z" fill="url(#homeWave)" />
                  </Box>
                  <Box component={HomeArt} kind={g.Art} sx={{ position: 'absolute', right: '8%', top: '8%', width: 'auto', height: '74%' }} />
                </Box>
                <Box aria-hidden sx={{ position: 'relative', width: 'clamp(38px, 5.4vh, 54px)', height: 'clamp(38px, 5.4vh, 54px)', borderRadius: '14px', bgcolor: '#e8f1fb', color: NAVY, display: side && tight < 3 ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center',
                  // Narrow cards: the title starts under the picture (client 2026-12-16).
                  // Tighter under the icon when the cards are short of room, so the
                  // line above the button keeps its space.
                  mb: tight ? '8px' : 'clamp(8px, 1.8vh, 22px)',
                  '@media (max-height:560px)': { display: 'none' } }}>
                  <g.Icon sx={{ fontSize: 'clamp(22px, 3vh, 30px)' }} />
                </Box>
                <Typography component="h3" className="qa-card-title" sx={{ position: 'relative', fontSize: 'clamp(18px, 2.6vh, 26px)', fontWeight: 300, color: '#0f1b2d', lineHeight: 1.2, whiteSpace: 'nowrap', minWidth: 0, /* no overflow: hidden, or the grid row folds to 0 */ mb: 'clamp(4px, 0.8vh, 10px)' }}>{g.title}</Typography>
                <Typography sx={{ position: 'relative', fontSize: tight ? 'clamp(12px, 1.5vh, 14px)' : 'clamp(13px, 1.7vh, 16px)', fontWeight: 300, color: '#4a5563', lineHeight: tight ? 1.35 : 1.45, mb: tight ? 'clamp(12px, 1.4vh, 16px)' /* room above the button (client 2026-12-23) */ : 'clamp(10px, 2.4vh, 30px)', display: side && tight < 2 ? 'block' : 'none', '@media (max-height:600px)': { display: 'none' } }}>{g.line}</Typography>
                <Box sx={{ minWidth: 0, mb: 'clamp(4px, 1vh, 12px)' }}>
                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={<MainIcon />}
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => onOpen(mainPage)}
                    sx={{
                      // The same pill as the Dashboard button (client 2026-12-16); light type on Home (client 2026-12-23).
                      '&&': { height: 'clamp(38px, 5.4vh, 56px)', minHeight: 38, fontWeight: 300 },
                      justifyContent: 'flex-start', pl: 'clamp(14px, 1.3vw, 24px)', pr: 'clamp(12px, 1.1vw, 20px)', whiteSpace: 'nowrap', overflow: 'hidden',
                      fontSize: 'clamp(13px, 1.8vh, 17px)',
                      '& .MuiButton-endIcon': { ml: 'auto', pl: 1 },
                    }}
                  >
                    {(!narrowCards && mainCta) || mainLabel}
                  </Button>
                </Box>
                {Array.from({ length: cardRows - 4 }, (_, i) => {
                  const item = rest[i];
                  if (!item) return <Box key={`empty-${i}`} aria-hidden />;
                  const [page, label, Icon, , cta] = item;
                  return (
                    <ButtonBase key={page} onClick={() => onOpen(page)}
                      sx={{
                        // Icon, words and arrow in line with the main button's (client 2026-12-16):
                        // its padding less the 4px its icons stand out, and its 8px icon gap.
                        display: 'flex', alignItems: 'center', gap: '8px', width: '100%', minWidth: 0, textAlign: 'left',
                        // A line between the rows only (mockup).
                        minHeight: 'clamp(36px, 5.2vh, 54px)', pl: 'calc(clamp(14px, 1.3vw, 24px) - 4px)', pr: 'calc(clamp(12px, 1.1vw, 20px) - 4px)', borderBottom: i < rest.length - 1 ? '1px solid #e8eef5' : 'none', borderRadius: 0,
                        '&:hover': { bgcolor: '#f3f7fc' }, '&:focus-visible': { outline: `2px solid ${NAVY}`, outlineOffset: -2 },
                      }}>
                      <Icon sx={{ color: '#3d4a5c', fontSize: 20, flex: 'none' }} />
                      <Typography className="qa-row-label" sx={{ flex: 1, minWidth: 0, fontSize: 'clamp(13px, 1.8vh, 17px)', fontWeight: 300, color: '#1c2430', whiteSpace: 'nowrap', overflow: 'hidden' }}>{(!narrowCards && cta) || label}</Typography>
                      {!narrowCards && <ArrowForwardIcon sx={{ color: '#3d4a5c', fontSize: 20, flex: 'none' }} />}
                    </ButtonBase>
                  );
                })}
              </Box>
            );
          })}
        </Box>
      </Box>
    </>
  );
}

