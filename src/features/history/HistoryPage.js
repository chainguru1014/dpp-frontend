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
import { SecurityFiguresLive } from '../security/SecurityPage';
import RefreshIcon from '@mui/icons-material/Refresh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { DataGrid } from '@mui/x-data-grid';
import TopPager from '../../components/TopPager';
import { TABLE_CARD_SX, GRID_HEAD_H } from '../../components/tableStyle';
import useFitRows from '../../hooks/useFitRows';
import useSmallLaptop from '../../hooks/useSmallLaptop';
import { getScanHistory, getProductsByUser, getOwnedProducts } from '../../helper';

// One scan row's height (two lines).
const SCAN_ROW_H = 72;

const fmtShort = (d) => {
  try {
    return new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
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


export default function HistoryPage({ ownerKind = null, ownerId = null, isAppUser = false }) {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const small = useSmallLaptop();
  // As many scans a page as fit the window (client 2026-12-09): rows of one
  // height, no space under the table, no scroll bar.
  const [gridRef, fitRows, rowH, fitReady] = useFitRows(SCAN_ROW_H, 0, 28 + GRID_HEAD_H, 2);
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 4 });
  useEffect(() => {
    setPaginationModel((m) => (m.pageSize === fitRows ? m : { page: 0, pageSize: fitRows }));
  }, [fitRows]);
  const [filters, setFilters] = useState({
    from: '',
    to: '',
    source: '',
    security: '',
    reaction: '',
    username: '',
    location: '',
    product_id: '',
  });
  const [usernameInput, setUsernameInput] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [productOptions, setProductOptions] = useState([]);

  // Debounce the free-text searches.
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => ({ ...f, username: usernameInput })), 400);
    return () => clearTimeout(t);
  }, [usernameInput]);
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => ({ ...f, location: locationInput })), 400);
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
  const fetchData = async () => {
    const seq = ++fetchSeq.current;
    setLoading(true);
    const params = { page: paginationModel.page + 1, limit: paginationModel.pageSize };
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    if (ownerKind && ownerId) {
      params.owner_kind = ownerKind;
      params.owner_id = ownerId;
    }
    const res = await getScanHistory(params);
    if (seq !== fetchSeq.current) return;
    setRows((res.data || []).slice(0, params.limit).map((r) => ({ id: r._id, ...r })));
    setTotal(res.total || 0);
    setLoading(false);
  };

  useEffect(() => {
    if (!fitReady || paginationModel.pageSize !== fitRows) return;
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginationModel, filters, fitReady, fitRows]);

  const setF = (key) => (e) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPaginationModel((p) => ({ ...p, page: 0 }));
  };

  // userType is stored as 'client' (consumer) / 'agent' (business account).
  const ACCOUNT_TYPE_LABEL = { client: 'Consumer', agent: 'Business', user: 'Consumer', guest: 'Guest' };
  const moreFilterCount = ['source', 'security', 'reaction', 'location'].filter((k) => filters[k] || (k === 'location' && locationInput)).length;
  const [showMore, setShowMore] = useState(false);

  // Small laptops: narrower columns so the table fits without a sideways
  // scroll bar (client 2026-12-06).
  const columns = useMemo(
    () => [
      {
        field: 'scanned_at',
        headerName: 'When',
        width: small ? 112 : 150,
        valueGetter: (p) => fmtShort(p.row.scanned_at),
      },
      ...(isAppUser ? [] : [{
        field: 'user',
        headerName: 'Scanned by',
        flex: 1,
        minWidth: small ? 110 : 150,
        sortable: false,
        renderCell: (p) => (
          <Box sx={{ py: 0.75, minWidth: 0 }}>
            <Typography variant="body1">{p.row.user?.name || 'Guest'}</Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {p.row.user
                ? [ACCOUNT_TYPE_LABEL[p.row.user.userType || 'user'] || p.row.user.userType, p.row.user.email].filter(Boolean).join(' · ')
                : 'Not signed in'}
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
          return place || (isAppUser ? '—' : p.row.ip) || '—';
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
        headerName: 'Code',
        width: small ? 96 : 110,
        renderCell: (p) => (
          <Chip
            size="small"
            variant="outlined"
            label={`${SCAN_TYPE_LABEL[p.row.identifier_type] || p.row.identifier_type || 'QR'}${p.row.source === 'visit' ? ' (link)' : ''}`}
          />
        ),
      },
      {
        field: 'security_verified',
        headerName: small ? 'Security' : 'Security check',
        description: 'Only Security QR codes are checked for copies. Other codes show a dash.',
        width: small ? 84 : 140,
        renderCell: (p) => {
          const v = p.row.security_verified;
          if (v === true) return <Chip size="small" color="success" label="Passed" />;
          if (v === false) return <Chip size="small" color="error" label="Failed" />;
          return <Typography color="text.secondary" title="Not a Security QR code">—</Typography>;
        },
      },
      {
        field: 'reaction',
        headerName: 'Reaction',
        width: small ? 84 : 140,
        sortable: false,
        renderCell: (p) => {
          const marks = [p.row.like && 'Liked', p.row.dislike && 'Disliked', p.row.buy && 'Bought'].filter(Boolean);
          return marks.length
            ? <Stack direction="row" spacing={0.5}>{marks.map((m) => <Chip key={m} size="small" label={m} icon={<CheckCircleIcon />} />)}</Stack>
            : <Typography color="text.secondary">—</Typography>;
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isAppUser, small]
  );

  // How many filters are on (shown on the Filters button).
  const activeFilterCount = Object.values(filters).filter(Boolean).length + (usernameInput ? 1 : 0) + (locationInput ? 1 : 0);

  return (
    <Box>
      <PageHeader
        title={isAppUser ? 'My scans' : 'Scan history'}
        description={isAppUser
          ? 'Every product code you have scanned, newest first.'
          : 'Every time someone scanned one of your product codes, newest first.'}
        moreActions={[{ label: 'Reload', icon: RefreshIcon, onClick: fetchData }]}
        // Scans & Security: the same four figures as on Suspected copies.
        aboveTabs={!isAppUser ? <SecurityFiguresLive /> : null}
      />
      {/* One filter row above the list (design); the rarer filters under
          "More filters". */}
      <Collapse in>
      <Paper elevation={0} sx={{ p: 0, mb: 2, bgcolor: 'transparent' }} aria-label={`Filters${activeFilterCount ? ` (${activeFilterCount} on)` : ''}`}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={3} lg={2}>
            <TextField size="small" label="From date" type="date" fullWidth InputLabelProps={{ shrink: true }} value={filters.from} onChange={setF('from')} />
          </Grid>
          <Grid item xs={12} sm={6} md={3} lg={2}>
            <TextField size="small" label="To date" type="date" fullWidth InputLabelProps={{ shrink: true }} value={filters.to} onChange={setF('to')} />
          </Grid>
          <Grid item xs={12} sm={6} md={3} lg={3}>
            <TextField size="small" select label="Product" fullWidth value={filters.product_id} onChange={setF('product_id')}>
              <MenuItem value="">All products</MenuItem>
              {productOptions.map((p) => (
                <MenuItem key={p._id} value={p._id}>{p.name || p._id}</MenuItem>
              ))}
            </TextField>
          </Grid>
          {!isAppUser && (
            <Grid item xs={12} sm={6} md={3} lg={3}>
              <TextField
                size="small"
                label="Scanned by"
                placeholder="Name or email"
                fullWidth
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
              />
            </Grid>
          )}
          <Grid item xs={12} lg={isAppUser ? 5 : 2} sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'flex-start', lg: 'flex-end' } }}>
            <Button variant="outlined" startIcon={<FilterListIcon />} onClick={() => setShowMore((v) => !v)} aria-expanded={showMore} sx={{ whiteSpace: 'nowrap' }}>
              {showMore ? 'Fewer filters' : `More filters${moreFilterCount ? ` (${moreFilterCount})` : ''}`}
            </Button>
          </Grid>
        </Grid>
        <Collapse in={showMore}>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12} sm={6} md={3}>
              <TextField select label="How it was opened" fullWidth value={filters.source} onChange={setF('source')}>
                <MenuItem value="">Any</MenuItem>
                <MenuItem value="scan">Scanned with the camera</MenuItem>
                <MenuItem value="visit">Opened from a link</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField select label="Security check" fullWidth value={filters.security} onChange={setF('security')}>
                <MenuItem value="">Any</MenuItem>
                <MenuItem value="verified">Passed</MenuItem>
                <MenuItem value="failed">Failed</MenuItem>
                <MenuItem value="na">Not a Security QR code</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField select label="Reaction" fullWidth value={filters.reaction} onChange={setF('reaction')}>
                <MenuItem value="">Any</MenuItem>
                <MenuItem value="like">Liked</MenuItem>
                <MenuItem value="dislike">Disliked</MenuItem>
                <MenuItem value="buy">Bought</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Place"
                placeholder="Country or city"
                fullWidth
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
              />
            </Grid>
          </Grid>
        </Collapse>
      </Paper>
      </Collapse>

      <TopPager page={paginationModel.page + 1} pageSize={paginationModel.pageSize} total={total} onChange={(p) => setPaginationModel((m) => ({ ...m, page: p - 1 }))} noun="scans" />
      <Box sx={TABLE_CARD_SX} ref={gridRef}>
        <DataGrid
          autoHeight
          columnHeaderHeight={GRID_HEAD_H}
          rows={rows}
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
