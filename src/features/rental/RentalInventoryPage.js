import useLive from '../../utils/useLive';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, MenuItem, TextField, Typography } from '@mui/material';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import AddIcon from '@mui/icons-material/Add';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import ButtonBase from '@mui/material/ButtonBase';
import PageHeader, { BarTabs } from '../../components/PageHeader';
import AskField from '../../components/AskField';
import Loader from '../../components/Loader';
import TopPager from '../../components/TopPager';
import { useBackTrail } from '../../utils/pageBack';
import { notifyError } from '../../utils/feedbackBus';
import { rentalApi, takeRentalItem, openRentalItem } from './rentalApi';
import {
  FitLine, Badge, Card, CardHead, Choices, Col, Figure, Figures, FormDialog, Grid2, KV, Link, Muted, NAVY, Outlined,
  PieceCell, Pills, Primary, STATUS, Steps, Table, Tell, Words, day, euro, img, period, rentalStatus, when, useFitList
} from './rentalUi';
import QRCode from 'qrcode';

const STATUS_KEYS = ['available', 'reserved', 'on_rent', 'cleaning', 'repair', 'on_the_way', 'inspection'];

function Drop({ label, onClick }) {
  return (
    <ButtonBase onClick={onClick} sx={{ height: 44, borderRadius: 22, border: '1px solid #c9d2dd', bgcolor: '#fff', px: 2, gap: 1.25, fontSize: 16, whiteSpace: 'nowrap' }}>
      <span>{label}</span><KeyboardArrowDownIcon sx={{ color: NAVY, fontSize: 18 }} />
    </ButtonBase>
  );
}

const csv = (rows) => rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
const download = (name, text, type = 'text/csv') => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

/** One piece: overview, rentals, scans. */
function UnitView({ token, code, canWrite, onOpenRental, onOpenCleaning, onOpenProducts, onChanged }) {
  const [tab, setTab] = useState('overview');
  useBackTrail(tab, setTab);
  const [data, setData] = useState(null);
  const [dlg, setDlg] = useState('');
  const [status, setStatus] = useState('');
  const [reason, setReason] = useState('');
  const [what, setWhat] = useState('Sell it for resale');
  const [busyInfo, setBusyInfo] = useState(null);
  const [labels, setLabels] = useState(['qr', 'rfid']);
  const [qr, setQr] = useState('');
  useEffect(() => { QRCode.toDataURL(String(code), { margin: 1, width: 300 }).then(setQr).catch(() => setQr('')); }, [code]);
  const load = useCallback(async () => {
    const res = await rentalApi.unit(token, code);
    if (res.ok) setData(res.data); else notifyError(res.message);
  }, [token, code]);
  useLive(() => load());
  useEffect(() => { load(); }, [load]);
  if (!data) return <Loader label="Loading the piece…" />;
  const { unit, current, rentals } = data;
  const act = async (body) => {
    const res = await rentalApi.unitAction(token, unit.code, body);
    if (!res.ok) {
      if (res.code === 'busy') { setBusyInfo(res.extra); setDlg('busy'); return; }
      notifyError(res.message); return;
    }
    setDlg(''); load(); onChanged?.();
  };
  const past = rentals.filter((r) => ['active', 'return_planned', 'inspection', 'completed'].includes(r.status));
  const cities = Array.from(new Set(past.map((r) => r.consumer?.city).filter(Boolean)));
  const history = [...(unit.history || [])].reverse();
  const scans = history.filter((h) => h.by);
  const actions = (
    <Box sx={{ display: 'flex', gap: 1 }}>
      {tab === 'scans' && <Outlined startIcon={<QrCode2Icon />} onClick={() => setDlg('print')}>Print label</Outlined>}
    </Box>
  );
  return (
    <>
      <PageHeader title={unit.code} actions={actions} />
      <BarTabs dense value={tab} onChange={setTab} label="Piece" tabs={[['overview', 'Overview'], ['rentals', 'Rentals'], ['scans', 'Scans']]} />
      {tab === 'overview' && (
        <Grid2 cols="minmax(0, 5fr) minmax(0, 7fr)" sx={{ alignItems: 'stretch' }}>
          <Col>
            {/* The photo card alone on the left, as tall as the right side. */}
            <Card sx={{ height: '100%' }}>
              <Box component="img" alt={unit.productName} src={img(unit.image, 640)} sx={{ width: '100%', flex: '1 1 auto', minHeight: 140, height: 'clamp(140px, calc(100vh - 470px - var(--page-tabs-h, 0px)), 440px)', objectFit: 'contain', bgcolor: '#f5f3ef', borderRadius: '16px' }} />
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, my: 1 }}>
                <FitLine component="h2" sx={{ fontSize: 22, fontWeight: 300, m: 0, flex: 1 }}>{unit.productName}{unit.size ? `, ${unit.size}` : ''}</FitLine>
                <Badge strong>{STATUS[unit.status]}</Badge>
              </Box>
              <KV rows={[['Condition', unit.condition || '–'], ['Times rented', unit.rentals || 0], ['Place', [unit.place, unit.spot].filter(Boolean).join(', ') || '–'], ['Label', 'Woven label with QR, RFID, NFC']]} />
            </Card>
          </Col>
          <Col>
            <Card>
              <CardHead title="Now" right={current ? <Link onClick={() => onOpenRental(current.ref)}>Open the rental</Link> : null} />
              <Box sx={{ mt: 1 }}>
                {current ? (
                  <KV rows={[
                    [current.status === 'requested' || current.status === 'approved' || current.status === 'ready' ? 'Next consumer' : 'Consumer', current.consumer?.name || '–'],
                    ['Place', [unit.place, unit.spot].filter(Boolean).join(', ')],
                    ['Rental', `${current.ref}, ${rentalStatus(current).toLowerCase()}`],
                    ['Back', day(current.until)],
                  ]} />
                ) : <Words>Not rented now. {STATUS[unit.status]} at {unit.place || '–'}.</Words>}
              </Box>
            </Card>
            <Card grow>
              <CardHead title="History" />
              <Steps items={history.slice(0, 7).map((h) => [h.text, [when(h.at), h.place, h.ref, h.by].filter(Boolean).join(', '), 'done'])} />
            </Card>
            {/* Under the history, the four in one line (client 2026-12-24). */}
            <Card>
              <CardHead title="Actions" />
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1.25, mt: 1.25, '& .MuiButton-root': { minWidth: 0, px: 1, whiteSpace: 'nowrap' } }}>
                <Outlined disabled={!canWrite} onClick={() => { setStatus(unit.status); setReason(''); setDlg('status'); }}>Change status</Outlined>
                <Outlined onClick={() => setDlg('print')}>Print label</Outlined>
                <Outlined onClick={onOpenProducts}>Product page</Outlined>
                <Outlined disabled={!canWrite || unit.status === 'retired'} onClick={() => setDlg('retire')}>Retire</Outlined>
              </Box>
            </Card>
          </Col>
        </Grid2>
      )}
      {tab === 'rentals' && (
        <Col gap="20px">
          <Table columns={[['Rental', 13], ['Consumer', 22], ['Period', 25], ['Condition when sent', 20], ['Condition when back', 20]]}
            rows={rentals.map((r) => {
              const it = (r.items || []).find((i) => i.code === unit.code) || {};
              return { key: r._id, onClick: () => onOpenRental(r.ref), cells: [<Link onClick={() => onOpenRental(r.ref)}>{r.ref}</Link>, [r.consumer?.name, r.consumer?.city].filter(Boolean).join(', '), period(r.from, r.until), it.conditionOut || '–', it.conditionBack || '–'] };
            })} empty="This piece has not been rented yet." />
          <Figures cols={3}>
            <Figure Icon={EventOutlinedIcon} label="Days on rent" value={data.daysOnRent} sub={past.length === 1 ? "1 rental" : `${past.length} rentals`} />
            <Figure Icon={AutoAwesomeOutlinedIcon} label="Cleanings" value={(data.batches || []).length} sub="After every rental" />
            <Figure Icon={Inventory2OutlinedIcon} label="Rent earned" value={euro(Math.round(data.earned))} sub="This piece" />
          </Figures>
          <Grid2 cols="1fr 1fr">
            <Card><CardHead title="Where it was rented" /><Words sx={{ mt: 1 }}>{cities.length ? cities.join(', ') : 'Not rented yet.'}</Words></Card>
            <Card><CardHead title="Since it was made" /><Steps items={[...history].reverse().slice(0, 2).concat(history.slice(0, 3)).slice(0, 5).map((h, i) => [h.text, when(h.at), i === 0 ? 'now' : 'done'])} /></Card>
          </Grid2>
        </Col>
      )}
      {tab === 'scans' && (
        <Grid2>
          <Card>
            <CardHead title="Last scan" right={<Badge strong>{STATUS[unit.status]}</Badge>} />
            <Box sx={{ mt: 1 }}>
              <KV rows={[['Place', [unit.lastScan?.place || unit.place, unit.spot].filter(Boolean).join(', ') || '–'], ['Scanned', when(unit.lastScan?.at)], ['By', [unit.lastScan?.by, unit.lastScan?.how].filter(Boolean).join(', ') || '–']]} />
            </Box>
          </Card>
          <Card>
            <CardHead title="Every scan by our staff" />
            <Steps items={scans.slice(0, 8).map((h) => [`${h.place || '–'}, ${h.text.toLowerCase()}`, `${when(h.at)}, ${h.by}`, 'done'])} />
            <Muted sx={{ mt: 1 }}>Only staff scans are shown. Where consumers are is never recorded.</Muted>
          </Card>
        </Grid2>
      )}

      <FormDialog open={dlg === 'status'} title="Change the status" onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary onClick={() => act({ action: 'status', status, reason })}>Save</Primary></>}>
        <Words>{current ? `This piece is ${rentalStatus(current).toLowerCase()} for ${current.ref}. ` : ''}Normally staff change the status when they scan it.</Words>
        <Choices value={status} onChange={setStatus} rowH={48} items={['available', 'reserved', 'cleaning', 'repair', 'on_the_way'].map((k) => [k, STATUS[k], k === unit.status ? 'Now' : ''])} />
        <TextField label="Reason" placeholder="Why is the status changed here?" value={reason} onChange={(e) => setReason(e.target.value)} />
      </FormDialog>
      <FormDialog open={dlg === 'retire'} title={`Retire ${unit.code}?`} onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Keep it</Outlined><Primary onClick={() => act({ action: 'retire', what })}>Retire</Primary></>}>
        <Words>It can no longer be rented. Its passport and history are kept.</Words>
        <TextField select label="What happens to it?" value={what} onChange={(e) => setWhat(e.target.value)}>
          {['Sell it for resale', 'Keep it in the archive', 'Recycle the material'].map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}
        </TextField>
        <Choices multi value={['keep']} onChange={() => {}} items={[['keep', 'Sold pieces keep their passport', 'The new owner sees its whole history']]} rowH={58} />
      </FormDialog>
      <Tell open={dlg === 'busy'} alert title="This piece is reserved" onClose={() => setDlg('')}
        text={`${busyInfo?.consumer || 'A consumer'} has it in ${busyInfo?.ref || 'a rental'}. Please retire it after the return.`}
        buttons={[['Close', () => setDlg(''), true], ['Open the rental', () => { setDlg(''); onOpenRental(busyInfo?.ref); }]]} />
      <FormDialog open={dlg === 'print'} title="Print labels" width={680} onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary onClick={() => { setDlg(''); window.print(); }}>Print</Primary></>}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 2.5 }}>
          <Box sx={{ border: '1px solid #c9d2dd', borderRadius: '12px', p: 1.75, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75 }}>
            <Box component="img" alt="QR code of the piece" src={qr || undefined} sx={{ width: 150, height: 150 }} />
            <Typography sx={{ fontSize: 18, fontWeight: 400 }}>{unit.code}</Typography>
            <Muted sx={{ fontSize: 14 }}>{unit.productName} · {unit.size}</Muted>
          </Box>
          <Col gap="12px">
            <Choices multi value={labels} onChange={setLabels} rowH={50} items={[['qr', 'Woven label with QR code'], ['rfid', 'RFID tag inside the label', 'Written by the printer'], ['nfc', 'NFC tag', 'For phones without a camera scan']]} />
            <TextField select label="Label size" value="50" onChange={() => {}}><MenuItem value="50">50 × 20 mm, sew-in</MenuItem></TextField>
          </Col>
        </Box>
      </FormDialog>
    </>
  );
}

export default function RentalInventoryPage({ token, isAdmin = false, readOnly = false, onOpenPage = () => {} }) {
  const [tab, setTab] = useState('all');
  useBackTrail(tab, setTab);
  const [code, setCode] = useState(() => takeRentalItem('inventory'));
  useBackTrail(code, setCode);
  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState(null);
  const [total, setTotal] = useState(0);
  const fitList = useFitList();
  const [q, setQ] = useState('');
  // A status chosen on another page's figure (Rentals › In repair).
  const [statusF, setStatusF] = useState(() => takeRentalItem('inventoryStatus') || []);
  const [placeF, setPlaceF] = useState([]);
  const [places, setPlaces] = useState(null);
  const [dlg, setDlg] = useState('');
  const [exportWhat, setExportWhat] = useState('all');
  const [exportAs, setExportAs] = useState('csv');
  const [add, setAdd] = useState({ how: 'delivery', product: '', place: 'Milano Boutique', count: 4, size: '' });
  const [products, setProducts] = useState([]);
  const [added, setAdded] = useState(0);
  const canWrite = !!summary?.canWrite && !readOnly;

  const loadSummary = useCallback(() => rentalApi.summary(token).then((r) => { if (r.ok) setSummary(r.data); }), [token]);
  const loadRows = useCallback(async () => {
    const res = await rentalApi.units(token, { q: q || undefined, status: statusF.length ? statusF.join(',') : undefined, place: placeF.length ? placeF.join('|') : undefined, limit: 200 });
    if (res.ok) { setRows(res.data.items); setTotal(res.data.total); } else notifyError(res.message);
  }, [token, q, statusF, placeF]);
  useLive(() => { loadRows(); loadSummary(); });
  useEffect(() => { loadSummary(); }, [loadSummary]);
  useEffect(() => { fitList.reset(); loadRows(); }, [loadRows]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (tab === 'places' && !places) rentalApi.places(token).then((r) => { if (r.ok) setPlaces(r.data); }); }, [tab, places, token]);
  useEffect(() => {
    if (dlg !== 'add' || products.length) return;
    rentalApi.settings(token).then((r) => { if (r.ok) { setProducts(r.data.prices || []); setAdd((a) => ({ ...a, product: a.product || r.data.prices?.[0]?.product_id || '' })); } });
  }, [dlg, products.length, token]);

  const allPlaces = useMemo(() => (summary?.places || []).map((p) => p.place), [summary]);
  const openRental = (ref) => { openRentalItem('rentals', ref); onOpenPage('rentals'); };

  if (code) {
    return <UnitView token={token} code={code} canWrite={canWrite} onOpenRental={openRental} onOpenCleaning={() => onOpenPage('rentalCleaning')}
      onOpenProducts={() => onOpenPage('products')} onChanged={() => { loadRows(); loadSummary(); }} />;
  }

  const u = summary?.units || {};
  const doExport = () => {
    const list = exportWhat === 'rent' ? (rows || []).filter((r) => r.status === 'on_rent') : exportWhat === 'list' ? fitList.slice(rows) : rows || [];
    const data = [['Piece', 'Product', 'Size', 'Status', 'Place', 'Consumer', 'Due back', 'Last scan'], ...list.map((r) => [r.code, r.productName, r.size, STATUS[r.status], [r.place, r.spot].filter(Boolean).join(', '), r.rental?.consumer || '', r.rental ? day(r.rental.until) : '', when(r.lastScan?.at)])];
    download(`rental-inventory.${exportAs === 'csv' ? 'csv' : 'xls'}`, csv(data), exportAs === 'csv' ? 'text/csv' : 'application/vnd.ms-excel');
    setDlg('');
  };
  const doAdd = async () => {
    const res = await rentalApi.addUnits(token, { product_id: add.product, count: add.count, place: add.place, size: add.size || undefined, delivery: add.how === 'delivery' ? `D-${String(Date.now()).slice(-3)}` : undefined, deliveryFrom: add.how === 'delivery' ? 'Frankfurt DC' : undefined });
    if (!res.ok) { notifyError(res.message); return; }
    setAdded(res.data.count); setDlg('added'); loadRows(); loadSummary();
  };

  const actions = (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
      <AskField value={q} onChange={setQ} placeholder="Piece, consumer" ariaLabel="Find a piece or consumer" canNavigate={false} size="small" fitPlaceholder sx={{ '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }} />
      {canWrite && <Primary startIcon={<AddIcon />} onClick={() => setDlg('add')}>Add pieces</Primary>}
    </Box>
  );
  // A figure lists just the pieces it counts (client 2026-12-24); a second
  // click shows all again.
  const same = (a) => statusF.length === a.length && a.every((k) => statusF.includes(k)) && !placeF.length;
  const only = (a) => () => { setPlaceF([]); setStatusF(same(a) ? [] : a); };
  const isOnly = (a) => same(a);
  return (
    <>
      <PageHeader title="Rental inventory" actions={actions} />
      <BarTabs dense value={tab} onChange={setTab} label="Rental inventory" tabs={[['all', 'All pieces'], ['places', 'By place']]} />
      {!summary && <Loader label="Loading the inventory…" />}
      {summary && tab === 'all' && (
        <Col gap="18px">
          <Figures>
            <Figure Icon={Inventory2OutlinedIcon} label="All pieces" value={u.total} sub={isAdmin ? 'Every company' : 'Owned by your company'} onClick={() => { setStatusF([]); setPlaceF([]); }} />
            <Figure Icon={EventOutlinedIcon} label="On rent" value={u.on_rent || 0} sub={u.total ? `${Math.round((100 * (u.on_rent || 0)) / u.total)}% of all pieces` : ''} onClick={only(['on_rent'])} on={isOnly(['on_rent'])} />
            <Figure Icon={CheckCircleOutlineIcon} label="Available" value={u.available || 0} sub={(summary.places || []).filter((p) => p.available).slice(0, 2).map((p) => `${p.place.split(' ')[0]} ${p.available}`).join(', ')} onClick={only(['available'])} on={isOnly(['available'])} />
            <Figure Icon={AutoAwesomeOutlinedIcon} label="Cleaning and repair" value={(u.cleaning || 0) + (u.repair || 0)} sub={`${u.cleaning || 0} cleaning, ${u.repair || 0} repair`} onClick={only(['cleaning', 'repair'])} on={isOnly(['cleaning', 'repair'])} />
          </Figures>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Drop label={statusF.length ? `Status: ${statusF.length}` : 'Status: all'} onClick={() => setDlg('filter')} />
            <Drop label={placeF.length ? `Place: ${placeF.length}` : 'Place: all'} onClick={() => setDlg('filter')} />
            <Box sx={{ flex: 1 }} />
            {/* Filters, Export and the count on one line, the count at the
                right (client 2026-12-24). */}
            <Outlined startIcon={<FileDownloadOutlinedIcon />} onClick={() => setDlg('export')}>Export</Outlined>
            {rows && <TopPager page={fitList.page} pageSize={fitList.per} total={rows.length} onChange={fitList.setPage} noun="pieces" sx={{ mb: 0 }} />}
          </Box>
          {!rows ? <Loader /> : (
            <>
              <Table bodyRef={fitList.ref} columns={[['Piece', 21], ['Status', 13], ['Place', 21], ['Consumer', 15], ['Due back', 13], ['Last scan', 17]]}
                rows={fitList.slice(rows).map((r) => ({
                  key: r._id, onClick: () => setCode(r.code),
                  cells: [<PieceCell unit={r} onClick={() => setCode(r.code)} />, <Badge strong={r.status === 'on_rent' && r.rental?.overdue ? true : undefined}>{r.status === 'on_rent' && r.rental?.overdue ? 'Overdue' : STATUS[r.status]}</Badge>,
                    r.status === 'on_rent' ? 'With the consumer' : [r.place, r.spot].filter(Boolean).join(', '), r.rental?.consumer || '–', r.rental && ['on_rent', 'reserved', 'on_the_way'].includes(r.status) ? (r.rental.overdue ? <Badge strong>Overdue</Badge> : day(r.rental.until)) : '–', when(r.lastScan?.at)],
                }))} empty={q || statusF.length || placeF.length ? 'No pieces match.' : 'No pieces for rent yet. Add pieces to start.'} />
            </>
          )}
        </Col>
      )}
      {summary && tab === 'places' && (
        !places ? <Loader /> : (
          <Col gap="12px">
            <CardHead title="Our boutiques and warehouse" right={<Muted>{pieces(places.places.filter((p) => p.ours).reduce((n, p) => n + p.pieces, 0))}</Muted>} />
            <Table rowH={50} columns={[['Place', 22], ['Pieces', 10], ['Available', 12], ['Reserved', 12], ['In inspection', 13], ['Rentals today', 12], ['Last count', 19]]}
              rows={places.places.filter((p) => p.ours).map((p) => ({ key: p.place, onClick: () => { setPlaceF([p.place]); setTab('all'); }, cells: [<Link>{p.place}</Link>, p.pieces, p.available || 0, p.reserved || 0, p.inspection || 0, p.rentalsToday || 0, p.lastCount ? `${when(p.lastCount.at).split(',')[0]}, ${p.lastCount.found} of ${p.lastCount.expected}` : '–'] }))} />
            <CardHead title="Away from our places" right={<Muted>{pieces(places.places.filter((p) => !p.ours).reduce((n, p) => n + p.pieces, 0))}</Muted>} />
            <Table rowH={46} columns={[['Where', 34], ['Pieces', 12], ['Status', 24], ['Next', 30]]}
              rows={places.places.filter((p) => !p.ours).map((p) => ({ key: p.place, onClick: () => (p.place === 'With consumers' ? onOpenPage('rentals') : onOpenPage('rentalCleaning')), cells: [<Link>{p.place}</Link>, p.pieces, Object.keys(STATUS).filter((k) => p[k]).map((k) => `${p[k]} ${STATUS[k].toLowerCase()}`).join(', '), p.place === 'With consumers' ? `${summary.rentals.dueIn7} due in 7 days` : '–'] }))} />
          </Col>
        )
      )}

      <FormDialog open={dlg === 'filter'} title="Filter" width={760} onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => { setStatusF([]); setPlaceF([]); setDlg(''); }}>Clear</Outlined><Primary onClick={() => setDlg('')}>Show pieces</Primary></>}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <Box><Muted>Status</Muted><Box sx={{ mt: 0.5 }}><Choices multi rowH={48} value={statusF} onChange={setStatusF} items={STATUS_KEYS.map((k) => [k, STATUS[k], `${u[k] || 0} pieces`])} /></Box></Box>
          <Box><Muted>Place</Muted><Box sx={{ mt: 0.5 }}><Choices multi rowH={48} value={placeF} onChange={setPlaceF} items={allPlaces.map((p) => [p, p, `${(summary?.places || []).find((x) => x.place === p)?.total || 0} pieces`])} /></Box></Box>
        </Box>
      </FormDialog>
      <FormDialog open={dlg === 'export'} title="Export" onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary onClick={doExport}>Export</Primary></>}>
        <Choices value={exportWhat} onChange={setExportWhat} rowH={56} items={[['all', 'All pieces', pieces(total)], ['list', 'Pieces on this page', pieces(fitList.slice(rows).length)], ['rent', 'Pieces on rent, with their consumer', pieces(u.on_rent || 0)]]} />
        <Pills value={exportAs} onChange={setExportAs} items={[['xls', 'Excel'], ['csv', 'CSV']]} />
      </FormDialog>
      <FormDialog open={dlg === 'add'} title="Add pieces for rent" onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary disabled={!add.product} onClick={doAdd}>{`Add ${add.count} ${add.count === 1 ? 'piece' : 'pieces'}`}</Primary></>}>
        <Choices value={add.how} onChange={(how) => setAdd({ ...add, how })} rowH={58} items={[['delivery', 'From a delivery', 'Staff scan the pieces when they arrive'], ['stock', 'From your products', 'Pieces that are already in stock']]} />
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField select label="Product" value={add.product} onChange={(e) => setAdd({ ...add, product: e.target.value })}>
            {products.map((p) => <MenuItem key={p.product_id} value={p.product_id}>{p.name}</MenuItem>)}
          </TextField>
          <TextField select label={add.how === 'delivery' ? 'Delivered to' : 'First place'} value={add.place} onChange={(e) => setAdd({ ...add, place: e.target.value })}>
            {(allPlaces.length ? allPlaces.filter((p) => /boutique|dc/i.test(p)) : ['Milano Boutique']).map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
          </TextField>
          <TextField label="Size" placeholder="e.g. IT 40" value={add.size} onChange={(e) => setAdd({ ...add, size: e.target.value })} />
          <TextField label="How many" type="number" inputProps={{ min: 1, max: 50 }} value={add.count} onChange={(e) => setAdd({ ...add, count: Math.max(1, Math.min(50, Number(e.target.value) || 1)) })} />
        </Box>
      </FormDialog>
      <Tell open={dlg === 'added'} title={`${added} ${added === 1 ? 'piece' : 'pieces'} added`} onClose={() => setDlg('')}
        text={add.how === 'delivery' ? 'They are under Receiving in the staff app until staff scan them in. Please sew in their labels.' : 'Please sew in their labels so that staff can scan them.'}
        buttons={[['OK', () => setDlg('')]]} />
    </>
  );
}

const pieces = (n) => `${n} ${n === 1 ? 'piece' : 'pieces'}`;
