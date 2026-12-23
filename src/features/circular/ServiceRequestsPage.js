import React, { useEffect, useRef, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack,
  TextField, Tooltip, Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import CloseIcon from '@mui/icons-material/Close';
import useMediaQuery from '@mui/material/useMediaQuery';
import PageHeader, { BarTabs } from '../../components/PageHeader';
import AskField from '../../components/AskField';
import { useBackTrail } from '../../utils/pageBack';
import Loader from '../../components/Loader';
import { getSizedFileUrl, getServiceRequests, updateServiceRequest } from '../../helper';
import { notifyError, notifySuccess } from '../../utils/feedbackBus';
import { NEXT_STATUS, REQUEST_STATUS, SERVICE_KINDS, SERVICE_META } from '../../utils/circularity';
import { SERVICE_ICONS } from '../products/CircularityEditor';
import { TABLE_CARD_SX, TABLE_HEAD_SX } from '../../components/tableStyle';
import useFitRows from '../../hooks/useFitRows';
import { subscribeSocketEvent } from '../../utils/notificationSocket';
import TopPager from '../../components/TopPager';
import { NAVY_OUTLINED } from '../../theme';

// Ten a page (client 2026-12-03), rows kept low so a page fits without scrolling.
// Requests per page: 10, small laptops 6 (client 2026-12-05).

const TABS = [
  { value: 'open', label: 'To do' },
  { value: 'completed', label: 'Completed' },
  { value: 'declined', label: 'Declined' },
  { value: 'cancelled', label: 'Cancelled' },
];
const OPEN = ['new', 'accepted', 'in_progress'];
// The one natural next step for each status (with your answer, if written).
const NEXT_FOR = {
  new: { status: 'accepted', label: 'Accept request', help: 'Tell the consumer you will take care of it' },
  accepted: { status: 'in_progress', label: 'Start the work', help: 'The item is with you and the work has started' },
  in_progress: { status: 'completed', label: 'Mark as done', help: 'The work is finished' },
};
// List columns: photo, product and request, consumer, received, status, action.
// No Answer column and no service filter (client 2026-12-09): a row opens
// its details with a click.
const GRID = '56px minmax(0, 2.4fr) minmax(0, 1.3fr) 170px 130px';
const ROW_H = 64;

// "25 Nov 2026, 11:51": day first, no seconds (easier to read than 11/25/2026, 11:51:10 AM).
const formatWhen = (d) => {
  if (!d) return '';
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return '';
  return x.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const productThumb = (r) => (Array.isArray(r?.product_id?.images) ? r.product_id.images[0] : null);
const Label = ({ children }) => (
  <Typography sx={{ fontSize: 13, letterSpacing: 0.4, textTransform: 'uppercase', color: 'text.secondary', mb: 0.5 }}>{children}</Typography>
);

// What the "move to" buttons say, from the brand's side.

// One request: what the consumer asked, who they are, and the brand's answer.
function RequestDialog({ request, canWrite, onClose, onSaved, token }) {
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  // A low window (e.g. 1280x720): a tighter layout, so the whole request
  // shows without a scroll bar (client 2026-12-11).
  const low = useMediaQuery('(max-height:860px)');
  useEffect(() => { setReply(request?.reply || ''); }, [request]);
  if (!request) return null;
  const meta = SERVICE_META[request.kind];
  const status = REQUEST_STATUS[request.status] || REQUEST_STATUS.new;
  const moves = NEXT_STATUS[request.status] || [];

  const save = async (nextStatus) => {
    if (nextStatus === 'declined' && !reply.trim()) {
      notifyError('Please write a short reason, so the consumer knows why.');
      return;
    }
    setBusy(true);
    const res = await updateServiceRequest(token, request._id, { status: nextStatus, reply: reply.trim() });
    setBusy(false);
    if (!res.ok) {
      notifyError(res.message);
      return;
    }
    notifySuccess(nextStatus ? 'Request updated. The consumer has been notified.' : 'Message sent to the consumer.');
    onSaved(res.data);
  };

  return (
    // Wide enough for every action on one line (client 2026-12-04).
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth={false} PaperProps={{ sx: { width: '100%', maxWidth: 780, ...(low ? { my: 1.5, maxHeight: 'calc(100% - 24px)' } : {}) } }}>
      <DialogTitle sx={low ? { py: 1.25 } : undefined}>
        {meta.title} request {request.ref}
        <IconButton onClick={onClose} color="inherit" aria-label="Close" disabled={busy}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent dividers sx={low ? { py: 1.5 } : undefined}>
        <Stack spacing={low ? 1.5 : 2.5}>
          {/* What and which product */}
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box component="img" alt="" src={productThumb(request) ? getSizedFileUrl(productThumb(request), 160) : undefined}
              sx={{ width: low ? 48 : 64, height: low ? 48 : 64, borderRadius: 2, objectFit: 'cover', bgcolor: '#eef1f6', flexShrink: 0, visibility: productThumb(request) ? 'visible' : 'hidden' }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 18, fontWeight: 300 }}>
                {request.product_id?.name || request.productName || 'Product'}
                {request.qrcode_id ? <Box component="span" sx={{ color: 'text.secondary', fontWeight: 300 }}>{` · item #${request.qrcode_id}`}</Box> : null}
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }} flexWrap="wrap" useFlexGap>
                <Chip size="small" variant="outlined" label={meta.title} />
                <Chip size="small" color={status.color} label={status.label} />
                <Typography variant="body2" color="text.secondary">Received {formatWhen(request.createdAt)}</Typography>
              </Stack>
            </Box>
          </Stack>

          {/* The consumer's words */}
          <Box>
            <Label>Request</Label>
            <Box sx={{ bgcolor: '#f5f7fa', borderRadius: 2, px: 2, py: low ? 1 : 1.5 }}>
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{request.message}</Typography>
            </Box>
          </Box>

          {/* Who sent it */}
          <Box>
            <Label>Consumer</Label>
            <Stack direction={low ? 'row' : 'column'} spacing={low ? 2 : 0} alignItems={low ? 'baseline' : 'flex-start'} flexWrap="wrap" useFlexGap>
            <Typography>{request.contact?.name || 'No name given'}</Typography>
            <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
              {request.contact?.email && <Typography variant="body2"><Box component="a" href={`mailto:${request.contact.email}`} sx={{ color: 'primary.main', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>{request.contact.email}</Box></Typography>}
              {request.contact?.phone && <Typography variant="body2"><Box component="a" href={`tel:${request.contact.phone}`} sx={{ color: 'primary.main', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>{request.contact.phone}</Box></Typography>}
            </Stack>
            </Stack>
          </Box>

          {/* The brand's answer */}
          <Box>
            <Label>Your answer</Label>
            <TextField
              placeholder="e.g. We can repair this for €15. Please send the jacket to…"
              helperText="The consumer sees it in the app together with the status."
              multiline minRows={low ? 2 : 3} fullWidth
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              disabled={!canWrite || busy}
              inputProps={{ maxLength: 1500, 'aria-label': 'Your answer to the consumer' }}
            />
          </Box>
          {!canWrite && <Alert severity="info">Only a Supervisor or the company account can respond to requests.</Alert>}

          {(request.history || []).length > 1 && (
            <Box>
              <Label>History</Label>
              <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, ...(low ? { display: 'flex', flexWrap: 'wrap', columnGap: 3 } : {}) }}>
                {request.history.map((h, i) => (
                  <Box component="li" key={i} sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', pb: low ? 0.5 : 1 }}>
                    <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: i === request.history.length - 1 ? 'primary.main' : '#c7cfda', mt: '6px', flexShrink: 0 }} />
                    <Typography variant="body2">
                      <span>{(REQUEST_STATUS[h.status] || {}).label || h.status}</span>
                      <Box component="span" sx={{ color: 'text.secondary' }}>{` · ${formatWhen(h.at)}${h.by ? ` · ${h.by}` : ''}`}</Box>
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          )}
        </Stack>
      </DialogContent>
      {/* Clear buttons for every case (client 2026-12-09): the one next
          step as the main button, the answer on its own, Decline apart. */}
      {canWrite && (() => {
        const next = NEXT_FOR[request.status];
        const changed = reply.trim() !== (request.reply || '');
        return (
          <DialogActions sx={{ px: 3, py: low ? 1.25 : 2, flexWrap: 'wrap', gap: 1, '& .MuiButton-root': { whiteSpace: 'nowrap', flexShrink: 0 }, '& > :not(style) ~ :not(style)': { ml: 0 } }}>
            {moves.includes('declined') && (
              <Button variant="outlined" disabled={busy} onClick={() => save('declined')} sx={{ ...NAVY_OUTLINED, mr: 'auto' }}>Decline request</Button>
            )}
            {!moves.length && (
              <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto' }}>
                This request is {status.label.toLowerCase()}. You can still send the consumer a message.
              </Typography>
            )}
            <Button variant={next ? 'outlined' : 'contained'} disabled={busy || !changed} onClick={() => save('')}
              title="Send your answer without changing the status">
              {next ? 'Send answer only' : 'Send answer'}
            </Button>
            {next && (
              <Button variant="contained" disabled={busy} onClick={() => save(next.status)} title={next.help}>
                {next.label}
              </Button>
            )}
            {!moves.length && <Button onClick={onClose}>Close</Button>}
          </DialogActions>
        );
      })()}
    </Dialog>
  );
}

// Service Requests: what consumers asked for from the app (repair, resale,
// rental, recycling), for the brand to answer. Each answer and change of
// status is sent to the consumer as a notification.
// Layout (2026-11-26): one list panel; each row = photo, product + service +
// the request's first line, consumer + reference, date, status, one action;
// new requests carry an amber marker on the left.
export default function ServiceRequestsPage({ token, showCompany = false, onOpenProducts }) {
  // As many rows as fit the window (client 2026-12-09).
  const [rowsRef, fitRows, rowH] = useFitRows(ROW_H, 0, 24, 3);
  const PAGE_SIZE = fitRows;
  const [tab, setTab] = useState('open');
  useBackTrail(tab, setTab);
  const [kind, setKind] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({});
  const [canWrite, setCanWrite] = useState(false);
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(1);
  // The top bar's box (client 2026-12-10): dates, the service and words
  // (product, consumer or reference), read by the AI.
  const [ask, setAsk] = useState('');
  const [flt, setFlt] = useState({ from: '', to: '', q: '' });
  const ASK_FIELDS = [
    { key: 'dates', label: 'Date range', type: 'daterange' },
    { key: 'kind', label: 'Service', type: 'choice', options: SERVICE_KINDS.filter((k) => k !== 'rent').map((k) => ({ key: k, label: SERVICE_META[k].title })) },
    { key: 'q', label: 'Product name, consumer name or request reference', type: 'text' },
  ];
  const applyAsk = (r) => {
    setKind(r.kind && SERVICE_KINDS.includes(r.kind) ? r.kind : '');
    setFlt({ from: r.from || '', to: r.to || '', q: String(r.q || '').trim() });
  };
  const clearAsk = () => { setAsk(''); setKind(''); setFlt({ from: '', to: '', q: '' }); };
  const asked = !!(kind || flt.from || flt.to || flt.q);
  const dayOf = (d) => { const x = new Date(d); return Number.isNaN(x.getTime()) ? '' : `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const listed = rows.filter((row) => {
    const day = dayOf(row.createdAt);
    if (flt.from && day < flt.from) return false;
    if (flt.to && day > flt.to) return false;
    if (flt.q) {
      const words = flt.q.toLowerCase();
      const hay = [row.product_id?.name, row.productName, row.contact?.name, row.contact?.email, row.ref, row.message].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(words)) return false;
    }
    return true;
  });
  useEffect(() => { setPage(1); }, [tab, kind, flt]);
  const pages = Math.max(1, Math.ceil(listed.length / PAGE_SIZE));
  // "Show more" adds a screenful (client 2026-12-20).
  const shown = listed.slice(0, Math.min(page, pages) * PAGE_SIZE);

  const load = async () => {
    setLoading(true);
    setError('');
    const res = await getServiceRequests(token, { status: tab, kind });
    setLoading(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    // Rentals have their own pages (design A38).
    setRows(res.data.filter((r) => r.kind !== 'rent'));
    setCounts(res.counts);
    setCanWrite(res.canWrite);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, kind, token]);
  // Live (client 2026-12-09): a request sent, answered or cancelled anywhere
  // reloads this list at once, without the spinner.
  const loadRef = useRef(null);
  loadRef.current = async () => {
    const res = await getServiceRequests(token, { status: tab, kind });
    if (!res.ok) return;
    // Rentals have their own pages (design A38).
    setRows(res.data.filter((r) => r.kind !== 'rent'));
    setCounts(res.counts);
    setCanWrite(res.canWrite);
  };
  useEffect(() => subscribeSocketEvent('service-request', () => loadRef.current?.()), []);

  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return (
    <Box>
      <PageHeader
        title="Repair, resell, recycle"
        description="Repair, resale and recycling requests consumers sent from the app. Rentals are on the Rental requests page."
        actions={(
          <AskField
            value={ask}
            onChange={setAsk}
            placeholder='e.g. "repairs"'
            ariaLabel="Filter the requests"
            canNavigate={false}
            size="small"
            // As wide as its words and the microphone need, so the four
            // status tabs fit beside it (client 2026-12-10).
            fitPlaceholder
            filterFields={ASK_FIELDS}
            onFilters={applyAsk}
            sx={{ '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
          />
        )}
        moreActions={[{ label: 'Reload', icon: RefreshIcon, onClick: load }]}
      />

      {/* In the top bar, as on the other pages (client 2026-12-03). */}
      <BarTabs dense value={tab} onChange={setTab} label="Request status" tabs={TABS.map((t) => [t.value, t.label])} />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {loading && <Loader label="Loading requests…" />}

      {!loading && !error && listed.length === 0 && (
        <Box sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, p: 3, textAlign: 'center' }}>
          {total === 0 && !asked ? (
            <>
              <Typography variant="h6" component="p" sx={{ mb: 0.5 }}>No requests yet</Typography>
              <Typography color="text.secondary" sx={{ maxWidth: 560, mx: 'auto', mb: 2 }}>
                Consumers can send a request once a product offers a service with “Let consumers send a request in the app” switched on. Open a product, go to step 4 “Repair & disposal”, and switch it on for repair, resale, rental or recycling.
              </Typography>
              {onOpenProducts && <Button variant="contained" onClick={onOpenProducts}>Go to Products</Button>}
            </>
          ) : (
            <>
              <Typography color="text.secondary">{asked ? 'No requests match what you asked for.' : 'No requests here yet.'}</Typography>
              {asked && <Button size="small" onClick={clearAsk} sx={{ mt: 1 }}>Show all requests</Button>}
            </>
          )}
        </Box>
      )}

      {!loading && listed.length > 0 && (
        <>
        {asked && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
            <Typography variant="body2" color="text.secondary" noWrap sx={{ minWidth: 0 }}>
              {['Showing', kind ? SERVICE_META[kind].title.toLowerCase() : 'all services', flt.q ? `matching “${flt.q}”` : '', flt.from || flt.to ? `${flt.from || '…'} to ${flt.to || 'today'}` : ''].filter(Boolean).join(' · ').replace('Showing · ', 'Showing ')}
            </Typography>
            <Button size="small" onClick={clearAsk}>Show all</Button>
          </Box>
        )}
        <Box sx={TABLE_CARD_SX}>
          {/* Column names (wide screens) */}
          <Box sx={{ ...TABLE_HEAD_SX, display: { xs: 'none', md: 'grid' }, gridTemplateColumns: GRID, gap: 2, px: 2.5 }}>
            {['', 'Product and request', 'Consumer', 'Received', 'Status'].map((h, i) => (
              <Typography key={i} sx={{ fontSize: 14, color: 'inherit' }}>{h}</Typography>
            ))}
          </Box>
          <Box ref={rowsRef}>
          {shown.map((row, i) => {
            const Icon = SERVICE_ICONS[row.kind];
            const status = REQUEST_STATUS[row.status] || REQUEST_STATUS.new;
            const thumb = productThumb(row);
            return (
              <Box
                key={row._id}
                // A click anywhere on the row opens its details (client 2026-12-09).
                role="button"
                tabIndex={0}
                aria-label={`Open the request ${row.ref || ''}`}
                onClick={() => setSelected(row)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(row); } }}
                sx={{
                  position: 'relative', display: 'grid', gridTemplateColumns: { xs: '40px 1fr', md: GRID }, gap: { xs: 1.5, md: 2 }, alignItems: 'center', cursor: 'pointer', height: { md: rowH }, boxSizing: 'border-box',
                  px: 2.5, py: 0.75, borderTop: i ? '1px solid' : 0, borderColor: 'divider', '&:hover': { bgcolor: '#f3f7fc' }, '&:focus-visible': { outline: '2px solid #2a78bd', outlineOffset: -2 },
                }}
              >
                {row.status === 'new' && <Box aria-hidden sx={{ position: 'absolute', left: 0, top: 6, bottom: 6, width: 4, borderRadius: '0 4px 4px 0', bgcolor: 'warning.main' }} />}
                <Box component="img" alt="" src={thumb ? getSizedFileUrl(thumb, 160) : undefined}
                  sx={{ width: 40, height: 40, borderRadius: 1.5, objectFit: 'cover', bgcolor: '#eef1f6', visibility: thumb ? 'visible' : 'hidden', gridRow: { xs: 'span 2', md: 'auto' } }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 300, fontSize: 15, lineHeight: 1.3 }} noWrap>{row.product_id?.name || row.productName || 'Product'}</Typography>
                  <Stack direction="row" spacing={0.75} alignItems="center" sx={{ color: 'text.secondary', mt: 0 }}>
                    {Icon && <Icon sx={{ fontSize: 17 }} />}
                    <Typography variant="body2" sx={{ flexShrink: 0 }}>{SERVICE_META[row.kind].title}</Typography>
                    {!!row.message && <Typography variant="body2" noWrap sx={{ minWidth: 0 }}>{`· “${String(row.message).split('\n')[0]}”`}</Typography>}
                  </Stack>
                </Box>
                <Box sx={{ minWidth: 0, gridColumn: { xs: '2', md: 'auto' } }}>
                  <Typography noWrap>{row.contact?.name || 'No name given'}</Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {[row.ref, showCompany && row.company_id?.name].filter(Boolean).join(' · ')}
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>{formatWhen(row.createdAt)}</Typography>
                <Box sx={{ display: { xs: 'none', md: 'block' } }}><Chip size="small" color={status.color} label={status.label} /></Box>
                <Box sx={{ gridColumn: { xs: '1 / -1', md: 'auto' }, display: 'flex', justifyContent: 'flex-end', gap: 1, alignItems: 'center' }}>
                  <Box sx={{ display: { xs: 'flex', md: 'none' }, gap: 1, alignItems: 'center', mr: 'auto' }}>
                    <Chip size="small" color={status.color} label={status.label} />
                    <Typography variant="body2" color="text.secondary">{formatWhen(row.createdAt)}</Typography>
                  </Box>
                </Box>
              </Box>
            );
          })}
          </Box>
        </Box>
        <TopPager page={Math.min(page, pages)} pageSize={PAGE_SIZE} total={listed.length} onChange={setPage} noun="requests" />
        </>
      )}

      <RequestDialog
        request={selected}
        canWrite={canWrite}
        token={token}
        onClose={() => setSelected(null)}
        onSaved={() => { setSelected(null); load(); }}
      />
    </Box>
  );
}
