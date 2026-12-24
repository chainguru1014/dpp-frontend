import useLive from '../../utils/useLive';
import React, { useCallback, useEffect, useState } from 'react';
import useViewOnly from '../auth/useViewOnly';
import { Box, MenuItem, TextField, Typography } from '@mui/material';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import EuroIcon from '@mui/icons-material/Euro';
import PageHeader, { BarTabs } from '../../components/PageHeader';
import Loader from '../../components/Loader';
import TopPager from '../../components/TopPager';
import { useBackTrail } from '../../utils/pageBack';
import { notifyError } from '../../utils/feedbackBus';
import { getSizedFileUrl } from '../../helper';
import { secondLifeApi, takeSecondLifeItem } from './secondLifeApi';
import { ActionBar, Badge, Card, CardHead, Col, Figure, Figures, FormDialog, Grid2, KV, Link, Outlined, PieceCell, Primary, Steps, Table, Tell, Words, day, euro, when, useFitList
} from '../rental/rentalUi';

// Pre-owned (design A77): pieces the house bought back, to list in the
// boutique at a price, with their passport; then sold.
const TABS = [['house', 'To list'], ['listed', 'Listed'], ['sold', 'Sold']];

function PieceView({ token, code, onChanged, onBack }) {
  const viewOnly = useViewOnly();
  const [d, setD] = useState(null);
  const [dlg, setDlg] = useState('');
  const [form, setForm] = useState({ price: '', place: '' });
  const load = useCallback(async () => {
    const res = await secondLifeApi.piece(token, code);
    if (!res.ok) { notifyError(res.message); return; }
    setD(res.data);
    const p = res.data.piece;
    setForm({ price: String(p.listing?.price || res.data.suggested || ''), place: p.listing?.place || res.data.places?.[0] || '' });
  }, [token, code]);
  useLive(() => load());
  useEffect(() => { load(); }, [load]);
  if (!d) return <Loader label="Loading the piece…" />;
  const p = d.piece;
  const act = async (body, after) => {
    const res = await secondLifeApi.pieceAction(token, p.code, body);
    if (!res.ok) { notifyError(res.message); return; }
    await load(); setDlg(after || ''); onChanged?.();
  };
  // Bottom right, not in the top bar (client 2026-12-24).
  const actions = (
    <ActionBar>
      {!viewOnly && p.status === 'listed' && <Outlined onClick={() => act({ action: 'unlist' }, '')}>Take out of the shop</Outlined>}
      {!viewOnly && p.status === 'listed' && <Primary onClick={() => act({ action: 'sold' }, 'sold')}>Mark as sold</Primary>}
      {!viewOnly && ['house', 'listed'].includes(p.status) && <Primary onClick={() => setDlg('list')}>{p.status === 'listed' ? 'Change the price' : 'List for resale'}</Primary>}
    </ActionBar>
  );
  return (
    <>
      {/* The top bar says what page this is; the piece's name heads the
          content (client 2026-12-23). */}
      <PageHeader title="Resale piece" />
      <Typography component="h2" sx={{ fontSize: 'clamp(20px, 2.6vh, 26px)', fontWeight: 300, color: '#1b1f27', mb: 1.5, lineHeight: 1.3 }}>{p.productName}, {p.code}</Typography>
      <Grid2 sx={{ alignItems: 'stretch' }}>
        <Card>
          <CardHead title="The piece" right={<Badge strong={p.status === 'house'}>{p.status === 'house' ? 'Ready to list' : p.status === 'listed' ? 'Listed' : p.status === 'sold' ? 'Sold' : p.status}</Badge>} />
          <Box sx={{ display: 'flex', gap: 2.5, mt: 1, alignItems: 'flex-start' }}>
            {p.image && <Box component="img" alt="" src={getSizedFileUrl(p.image, 360)} sx={{ width: 160, height: 200, borderRadius: '16px', objectFit: 'cover', objectPosition: 'center 20%', bgcolor: '#f5f3ef', flex: 'none' }} />}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <KV rows={[
                ['Size', p.size || '–'],
                ['Grade', [p.grade, ...(p.flaws || [])].filter(Boolean).join(', ') || '–'],
                ['Shop price new', euro(d.retail)],
                ['Suggested price', euro(d.suggested)],
                ['Listed at', p.listing?.price ? `${euro(p.listing.price)}, ${p.listing.place}` : 'Not yet'],
                ['Owners before', String(p.ownersBefore || 1)],
              ]} />
            </Box>
          </Box>
        </Card>
        <Col gap="18px">
        <Card>
          <CardHead title="Passport" />
          <Steps items={(p.history || []).slice().reverse().map((h, i) => [h.text, `${when(h.at)}${h.place ? `, ${h.place}` : ''}`, i === 0 ? 'now' : 'done'])} />
        </Card>
        {actions}
        </Col>
      </Grid2>
      <FormDialog open={dlg === 'list'} title="List for resale" onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary disabled={!(Number(form.price) > 0)} onClick={() => act({ action: 'list', price: Number(form.price), place: form.place }, 'listed')}>{`List for ${euro(Number(form.price) || 0)}`}</Primary></>}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField label="Price, incl. VAT" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^\d]/g, '') })} InputProps={{ startAdornment: '€' }} helperText={`Suggested ${euro(d.suggested)}`} />
          <TextField select label="Boutique" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })}>{(d.places || []).map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}</TextField>
        </Box>
        <Words>Consumers see it as pre-owned, with its passport and the number of owners before.</Words>
      </FormDialog>
      <Tell open={dlg === 'listed'} title="Listed" onClose={() => setDlg('')} text={`${p.productName} is in the pre-owned shop at ${euro(p.listing?.price)}.`} buttons={[['OK', () => setDlg('')]]} />
      {/* After a sale, back to Resale inventory (client 2026-12-23). */}
      <Tell open={dlg === 'sold'} title="Sold" onClose={() => (onBack ? onBack() : setDlg(''))} text="The sale is in the piece’s passport." buttons={[['OK', () => (onBack ? onBack() : setDlg(''))]]} />
    </>
  );
}

export default function PreOwnedPage({ token }) {
  const viewOnly = useViewOnly();
  const [tab, setTab] = useState('house');
  useBackTrail(tab, setTab);
  const [sel, setSel] = useState(() => takeSecondLifeItem('preOwned'));
  useBackTrail(sel, setSel);
  const [data, setData] = useState(null);
  const fitList = useFitList();
  const load = useCallback(async () => {
    const res = await secondLifeApi.pieces(token, tab);
    if (res.ok) setData(res.data); else notifyError(res.message);
  }, [token, tab]);
  useLive(() => load());
  useEffect(() => { setData(null); fitList.reset(); load(); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps
  if (sel) return <PieceView token={token} code={sel} onChanged={load} onBack={() => setSel(null)} />;
  const c = data?.counts || {};
  const items = data?.items || [];
  const value = items.reduce((n, p) => n + (p.status === 'house' ? p.suggested : p.listing?.price || 0), 0);
  return (
    <>
      <PageHeader title="Resale inventory" />
      <BarTabs dense value={tab} onChange={setTab} label="Resale inventory" tabs={TABS} />
      <Col gap="18px">
        <Figures>
          <Figure Icon={LocalOfferOutlinedIcon} label="To list" value={c.house || 0} sub="Bought back, checked" onClick={() => setTab('house')} />
          <Figure Icon={StorefrontOutlinedIcon} label="Listed" value={c.listed || 0} sub="In the boutiques" onClick={() => setTab('listed')} />
          <Figure Icon={CheckCircleOutlineIcon} label="Sold" value={c.sold || 0} sub="Resold" onClick={() => setTab('sold')} />
          <Figure Icon={EuroIcon} label={tab === 'sold' ? 'Sold for' : 'Value'} value={euro(value)} sub={TABS.find((t) => t[0] === tab)[1]} />
        </Figures>
        {!data ? <Loader label="Loading pieces…" /> : (
          <>
            <TopPager page={fitList.page} pageSize={fitList.per} total={items.length} onChange={fitList.setPage} noun="pieces" sx={{ mb: 0 }} />
            <Table bodyRef={fitList.ref} rowH={62} columns={[['Piece', 34], ['Grade', 16], ['Shop price new', 14], [tab === 'house' ? 'Suggested' : 'Price', 12], [tab === 'sold' ? 'Sold' : 'Boutique', 14], ['', 10]]}
              rows={fitList.slice(items).map((p) => ({
                key: p._id, onClick: () => setSel(p.code),
                cells: [<PieceCell unit={p} onClick={() => setSel(p.code)} />, p.grade || '–', euro(p.retail), euro(tab === 'house' ? p.suggested : p.listing?.price), tab === 'sold' ? day(p.listing?.soldAt) : (p.listing?.place || '–'), <Link onClick={() => setSel(p.code)}>{tab === 'house' && !viewOnly ? 'List' : 'Open'}</Link>],
              }))}
              empty={tab === 'house' ? 'Nothing to list now.' : tab === 'listed' ? 'No pieces in the shop yet.' : 'No pieces sold yet.'} />
          </>
        )}
      </Col>
    </>
  );
}
