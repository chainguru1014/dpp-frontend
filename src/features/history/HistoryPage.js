import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Collapse,
  Grid,
  Paper,
  Typography,
  TextField,
  MenuItem,
  Stack,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';
import PageHeader from '../../components/PageHeader';
import ScanFilterBar from './ScanFilterBar';
import { useAuth } from '../auth/AuthContext';
import { ScanFigures } from '../security/SecurityPage';
import RefreshIcon from '@mui/icons-material/Refresh';
import { DataGrid } from '@mui/x-data-grid';
import TopPager from '../../components/TopPager';
import { TABLE_CARD_SX, GRID_HEAD_H } from '../../components/tableStyle';
import useFitRows from '../../hooks/useFitRows';
import AskField from '../../components/AskField';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import useSmallLaptop from '../../hooks/useSmallLaptop';
import { getScanHistory, getProductsByUser, getOwnedProducts } from '../../helper';
import { fmtDateTime } from '../../utils/euDate';

// One scan row's height (two lines).
const SCAN_ROW_H = 72;

const fmtShort = (d) => {
  try {
    return fmtDateTime(d);
  } catch (e) {
    return '';
  }
};

const SCAN_TYPE_LABEL = {
  qr: 'QR',
  barcode: 'Barcode',
  gs1dl: 'GS1 Digital Link',
  nfc: 'NFC',
  rfid: 'RFID',
};


// What a figure on another page asks this list to show when it opens, e.g.
// { source: 'scan', from: '2026-12-02' }; used once.
let startWith = null;
export const openScansWith = (filters) => { startWith = filters; };

// scanFilter (super admin): the company and period shared with Staff scans.
export default function HistoryPage({ ownerKind: ownKind = null, ownerId: ownId = null, isAppUser = false, scanFilter, onScanFilter }) {
  const { token } = useAuth();
  const ownerKind = scanFilter?.companyId ? 'Company' : ownKind;
  const ownerId = scanFilter?.companyId || ownId;
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const small = useSmallLaptop();
  // As many scans a page as fit the window (client 2026-12-09): rows of one
  // height, no space under the table, no scroll bar.
  const [gridRef, fitRows, rowH, fitReady] = useFitRows(SCAN_ROW_H, 0, 40 + GRID_HEAD_H, 2);
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 4 });
  useEffect(() => {
    setPaginationModel((m) => (m.pageSize === fitRows ? m : { page: 0, pageSize: fitRows }));
  }, [fitRows]);
  const [asked] = useState(() => startWith || {});
  useEffect(() => { startWith = null; }, []);
  const [filters, setFilters] = useState({
    from: scanFilter?.from || asked.from || '',
    to: scanFilter?.to || '',
    source: asked.source || '',
    security: '',
    reaction: '',
    username: '',
    location: '',
    product_id: '',
  });
  // The shared period changed: this list too, from its first page.
  useEffect(() => {
    if (!scanFilter) return;
    setFilters((f) => (f.from === scanFilter.from && f.to === scanFilter.to ? f : { ...f, from: scanFilter.from, to: scanFilter.to }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanFilter?.from, scanFilter?.to]);
  useEffect(() => {
    setPaginationModel((m) => (m.page ? { ...m, page: 0 } : m));
  }, [scanFilter?.from, scanFilter?.to, scanFilter?.companyId]);
  const [usernameInput, setUsernameInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [productOptions, setProductOptions] = useState([]);

  // Debounce the free-text searches.
  useEffect(() => {
    // Unchanged text keeps the same filters (on opening, both boxes used to
    // reload the table a moment after the first load had started).
    const t = setTimeout(() => setFilters((f) => (f.username === usernameInput ? f : { ...f, username: usernameInput })), 400);
    return () => clearTimeout(t);
  }, [usernameInput]);
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.location === locationInput ? f : { ...f, location: locationInput })), 400);
    return () => clearTimeout(t);
  }, [locationInput]);

  // Product dropdown options: a company / Supervisor only lists the products
  // it owns — the same set the scan-history query is scoped to server-side.
  // A normal DPP user sees every scan they made (owned or not), and the super
  // admin sees everything, so both list all products.
  useEffect(() => {
    (async () => {
      const list = ownerKind === 'Company' && ownerId
        ? await getOwnedProducts(ownerKind, ownerId)
        : await getProductsByUser();
      setProductOptions(Array.isArray(list) ? list : []);
    })();
  }, [ownerKind, ownerId]);

  // Only the latest request's answer is shown (a page-size change can
  // overtake the first load).
  const fetchSeq = useRef(0);
  // What the rows on screen were loaded for. The rows that fit the window
  // are counted again once the figures above have drawn, which used to load
  // the table a second time, with the loader again (client 2026-12-11):
  // fewer rows now just show the first ones, more rows load without the loader.
  const loadedFor = useRef(null);
  // The same for a load still on its way: it covers fewer rows too.
  const loadingFor = useRef(null);
  const fetchData = async (force = false) => {
    const key = JSON.stringify([filters, ownerKind, ownerId]);
    const last = loadedFor.current;
    const sameView = !!last && last.key === key && last.page === 0 && paginationModel.page === 0;
    if (!force && sameView && paginationModel.pageSize <= last.limit) return;
    const pending = loadingFor.current;
    if (!force && pending && pending.key === key && pending.page === paginationModel.page && paginationModel.pageSize <= pending.limit) return;
    const seq = ++fetchSeq.current;
    if (force || !sameView) setLoading(true);
    const params = { page: paginationModel.page + 1, limit: paginationModel.pageSize, tz: new Date().getTimezoneOffset() };
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    if (ownerKind && ownerId) {
      params.owner_kind = ownerKind;
      params.owner_id = ownerId;
    }
    loadingFor.current = { key, page: paginationModel.page, limit: params.limit };
    const res = await getScanHistory(params);
    if (seq !== fetchSeq.current) return;
    loadingFor.current = null;
    setRows((res.data || []).slice(0, params.limit).map((r) => ({ id: r._id, ...r })));
    setTotal(res.total || 0);
    loadedFor.current = { key, page: paginationModel.page, limit: params.limit };
    setLoading(false);
  };

  useEffect(() => {
    if (!fitReady || paginationModel.pageSize !== fitRows) return;
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginationModel, filters, fitReady, fitRows, ownerKind, ownerId]);

  const setF = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPaginationModel((p) => ({ ...p, page: 0 }));
  };

  // The AI box: its fields and what it found (client 2026-12-10).
  const [ask, setAsk] = useState('');
  const SOURCES = [['scan', 'Scanned with the camera'], ['visit', 'Opened from a link']];
  const SECURITY = [['verified', 'Security check passed'], ['failed', 'Security check failed'], ['na', 'Not a Security QR code']];
  const REACTIONS = [['like', 'Liked'], ['dislike', 'Disliked'], ['buy', 'Bought']];
  const scanFields = [
    { key: 'dates', label: 'When', type: 'daterange' },
    { key: 'product_id', label: 'Product', type: 'choice', options: productOptions.map((p) => ({ key: String(p._id), label: p.name || String(p._id) })) },
    ...(isAppUser ? [] : [{ key: 'username', label: 'Scanned by', type: 'text', hint: 'a consumer’s name' }]),
    { key: 'source', label: 'How it was opened', type: 'choice', options: SOURCES.map(([key, label]) => ({ key, label })) },
    { key: 'security', label: 'Security check', type: 'choice', options: SECURITY.map(([key, label]) => ({ key, label })) },
    { key: 'reaction', label: 'Reaction', type: 'choice', options: REACTIONS.map(([key, label]) => ({ key, label })) },
    { key: 'location', label: 'Place', type: 'text', hint: 'a country or city' },
  ];
  const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : '');
  const oneOf = (list, v) => (list.some(([k]) => k === v) ? v : '');
  const applyAsk = (r) => {
    setUsernameInput(String(r.username || '').trim());
    setLocationInput(String(r.location || '').trim());
    setFilters({
      from: day(r.from), to: day(r.to),
      product_id: productOptions.some((p) => String(p._id) === String(r.product_id)) ? String(r.product_id) : '',
      source: oneOf(SOURCES, r.source), security: oneOf(SECURITY, r.security), reaction: oneOf(REACTIONS, r.reaction),
      username: String(r.username || '').trim(), location: String(r.location || '').trim(),
    });
    if (scanFilter) onScanFilter({ ...scanFilter, from: day(r.from), to: day(r.to) });
    setPaginationModel((m) => ({ ...m, page: 0 }));
  };
  const clearAsk = () => {
    if (scanFilter) onScanFilter({ ...scanFilter, from: '', to: '' });
    setAsk(''); setUsernameInput(''); setLocationInput('');
    setFilters({ from: '', to: '', source: '', security: '', reaction: '', username: '', location: '', product_id: '' });
    setPaginationModel((m) => ({ ...m, page: 0 }));
  };
  const labelOf = (list, v) => (list.find(([k]) => k === v) || [])[1];

  // Small laptops: narrower columns so the table fits without a sideways
  // scroll bar (client 2026-12-06).
  const columns = useMemo(
    () => [
      {
        field: 'scanned_at',
        headerName: 'When',
        width: small ? 136 : 150,
        valueGetter: (p) => fmtShort(p.row.scanned_at),
        // Day on one line, time on the next: never cut on small laptops.
        renderCell: (p) => {
          const [d, t] = String(p.value || '').split(', ');
          return <Box sx={{ py: 0.75 }}><Typography variant="body1">{d}</Typography>{t && <Typography variant="body2" color="text.secondary">{t}</Typography>}</Box>;
        },
      },
      ...(isAppUser ? [] : [{
        field: 'user',
        headerName: 'Scanned by',
        flex: 1,
        minWidth: small ? 110 : 150,
        sortable: false,
        renderCell: (p) => (
          <Box sx={{ py: 0.75, minWidth: 0 }}>
            <Typography variant="body1">{p.row.user ? (p.row.user.name || 'Consumer') : 'Guest'}</Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {/* No email (GDPR, EU audit 2026-12-24): a private consumer ID,
                  the same for all of one consumer's scans. */}
              {p.row.user ? (p.row.user.ref ? `Consumer ID ${p.row.user.ref}` : '') : 'Not signed in'}
            </Typography>
          </Box>
        ),
      }]),
      {
        field: 'location',
        headerName: 'Where',
        flex: 0.8,
        minWidth: small ? 96 : 120,
        sortable: false,
        valueGetter: (p) => {
          const l = p.row.location || {};
          const place = [l.city, l.country].filter(Boolean).join(', ');
          // No IP address on screen (GDPR, EU audit 2026-12-24).
          return place || '—';
        },
        // City, then the country under it: never cut.
        renderCell: (p) => {
          const l = p.row.location || {};
          return l.city || l.country
            ? <Box sx={{ py: 0.75, minWidth: 0 }}><Typography variant="body1" sx={{ overflowWrap: 'anywhere' }}>{l.city || l.country}</Typography>{l.city && l.country && <Typography variant="body2" color="text.secondary">{l.country}</Typography>}</Box>
            : p.value;
        },
      },
      {
        field: 'product',
        headerName: 'Product',
        flex: 1,
        minWidth: small ? 120 : 150,
        sortable: false,
        renderCell: (p) => (
          <Box sx={{ py: 0.75, minWidth: 0 }}>
            <Typography variant="body1">{p.row.product?.name || '—'}</Typography>
            {/* The item's passport ID (the model line was long and cut off). */}
            {!!p.row.pmc_code && (
              <Typography variant="body2" color="text.secondary" noWrap>{p.row.pmc_code}</Typography>
            )}
          </Box>
        ),
      },
      {
        field: 'identifier_type',
        headerName: 'Code type',
        // Wide enough for the whole heading (client 2026-12-11).
        width: small ? 124 : 132,
        renderCell: (p) => (
          <Chip
            size="small"
            variant="outlined"
            label={`${SCAN_TYPE_LABEL[p.row.identifier_type] || p.row.identifier_type || 'QR'}${p.row.source === 'visit' ? ' (link)' : ''}`}
          />
        ),
      },
      // No Security column (client 2026-12-11); the search box still filters by it.
      // No Reaction column (client 2026-12-11).
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isAppUser, small]
  );

  // How many filters are on (shown on the Filters button).
  // The shared period shows in its own box, so it is not counted again.
  const dated = !scanFilter && (filters.from || filters.to);
  const activeFilterCount = Object.entries(filters).filter(([k, v]) => v && (!scanFilter || !['from', 'to'].includes(k))).length;
  const summary = [
    dated ? (filters.from && filters.to ? (filters.from === filters.to ? filters.from : `${filters.from} – ${filters.to}`) : filters.from ? `from ${filters.from}` : `until ${filters.to}`) : '',
    filters.product_id ? (productOptions.find((p) => String(p._id) === filters.product_id) || {}).name : '',
    filters.username ? `by “${filters.username}”` : '',
    labelOf(SOURCES, filters.source), labelOf(SECURITY, filters.security), labelOf(REACTIONS, filters.reaction),
    filters.location ? `in “${filters.location}”` : '',
  ].filter(Boolean).join(' · ');

  return (
    <Box>
      <PageHeader
        title={isAppUser ? 'My scans' : 'Consumer scans'}
        description={isAppUser
          ? 'Every product code you have scanned, newest first.'
          : 'Every time someone scanned one of your product codes, newest first.'}
        // The box to type or say what to show sits in the top bar (client
        // 2026-12-10), as the period box on Suspected copies.
        actions={(
          <AskField
            value={ask}
            onChange={setAsk}
            placeholder={isAppUser ? 'e.g. "coats last month"' : 'e.g. "failed checks in Germany"'}
            ariaLabel="Filter the scans"
            canNavigate={false}
            size="small"
            fitPlaceholder
            filterFields={scanFields}
            onFilters={applyAsk}
            sx={{ '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
          />
        )}
        moreActions={[{ label: 'Reload', icon: RefreshIcon, onClick: () => fetchData(true) }]}
      />
      {scanFilter && <ScanFilterBar token={token} filter={scanFilter} onChange={onScanFilter} />}
      {!isAppUser && <Box sx={{ mb: 2 }}><ScanFigures token={token} from={filters.from} to={filters.to} companyId={scanFilter?.companyId} source={filters.source} /></Box>}
      {/* What the box is showing, with Show all, only while it filters. */}
      {activeFilterCount > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
          <Typography variant="body2" color="text.secondary" noWrap sx={{ minWidth: 0, flexShrink: 1 }} title={summary}>{summary}</Typography>
          <Button size="small" startIcon={<RestartAltIcon />} onClick={clearAsk}>Show all</Button>
        </Box>
      )}

      <TopPager page={paginationModel.page + 1} pageSize={paginationModel.pageSize} total={total} onChange={(p) => setPaginationModel((m) => ({ ...m, page: p - 1 }))} noun="scans" />
      <Box sx={TABLE_CARD_SX} ref={gridRef}>
        <DataGrid
          autoHeight
          columnHeaderHeight={GRID_HEAD_H}
          // No rows until they have loaded (client 2026-12-10): only the
          // loader shows, and the page never grows a scroll bar meanwhile.
          rows={loading ? [] : rows.slice(0, paginationModel.pageSize)}
          columns={columns}
          loading={loading}
          rowCount={total}
          paginationMode="server"
          paginationModel={paginationModel}
          onPaginationModelChange={setPaginationModel}
          // Three a page, so the page needs no scrolling (client 2026-12-03).
          hideFooter
          disableRowSelectionOnClick
          disableColumnMenu
          getRowHeight={() => rowH}
          localeText={{ noRowsLabel: isAppUser ? 'You have not scanned any products yet.' : 'No scans found. Try removing some filters.' }}
          sx={{
            border: 0,
            minHeight: 160,
            '& .MuiDataGrid-cell': { py: 0.5, alignItems: 'center' },
          }}
        />
      </Box>
    </Box>
  );
}
