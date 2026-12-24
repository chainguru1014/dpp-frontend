import useLive from '../../utils/useLive';
import React, { useCallback, useEffect, useState } from 'react';
import useViewOnly from '../auth/useViewOnly';
import { Box, TextField, Typography } from '@mui/material';
import RecyclingIcon from '@mui/icons-material/Recycling';
import ScaleOutlinedIcon from '@mui/icons-material/ScaleOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import FactoryOutlinedIcon from '@mui/icons-material/FactoryOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import PageHeader from '../../components/PageHeader';
import Loader from '../../components/Loader';
import TopPager from '../../components/TopPager';
import { useBackTrail } from '../../utils/pageBack';
import { notifyError } from '../../utils/feedbackBus';
import { secondLifeApi, takeSecondLifeItem } from './secondLifeApi';
import { ActionBar, Badge, Bars, Card, CardHead, Col, Figure, Figures, FormDialog, Grid2, KV, Link, MUTED, NAVY, Outlined, PieceCell, Primary, Table, Tell, Words, day, when, useFitList
} from '../rental/rentalUi';

// Recycling (design A80 – A82): the bags of pieces handed in to recycle, the
// partner they go to, what became of them (the partner's certificate) and
// the year's materials.
const BAG = { open: 'Filling', sent: 'Sent', received: 'At the partner', certified: 'Recycled' };

function BagView({ token, bref, onChanged }) {
  const viewOnly = useViewOnly();
  const [b, setB] = useState(null);
  const [dlg, setDlg] = useState('');
  const [output, setOutput] = useState('Recycled wool yarn');
  const fitList = useFitList();
  const load = useCallback(async () => {
    const res = await secondLifeApi.bag(token, bref);
    if (res.ok) setB(res.data); else notifyError(res.message);
  }, [token, bref]);
  useLive(() => load());
  useEffect(() => { load(); }, [load]);
  if (!b) return <Loader label="Loading the bag…" />;
  const act = async (body, after) => {
    const res = await secondLifeApi.bagAction(token, b.ref, body);
    if (!res.ok) { notifyError(res.message); return; }
    await load(); setDlg(after || ''); onChanged?.();
  };
  const cert = b.status === 'certified' ? b.certificate : null;
  // Bottom right, not in the top bar (client 2026-12-24).
  const actions = (
    <ActionBar>
      {cert && <Outlined onClick={() => window.print()}>Print the certificate</Outlined>}
      {!viewOnly && b.status === 'open' && b.items.length > 0 && <Primary onClick={() => setDlg('send')}>{`Send to ${b.partner.split(',')[0]}`}</Primary>}
      {!viewOnly && ['sent', 'received'].includes(b.status) && <Primary onClick={() => setDlg('certify')}>Add the certificate</Primary>}
    </ActionBar>
  );
  return (
    <>
      <PageHeader title={`${b.ref}, ${b.place}`} />
      <Grid2 sx={{ alignItems: 'stretch' }}>
        <Col gap="18px">
          <TopPager page={fitList.page} pageSize={fitList.per} total={b.items.length} onChange={fitList.setPage} noun="pieces" sx={{ mb: 0 }} />
          <Table bodyRef={fitList.ref} rowH={62} columns={[['Piece', 40], ['Request', 16], ['Weight', 12], ['Handed in', 18], ['By', 14]]}
            rows={fitList.slice(b.items).map((i) => ({ key: i.ref, cells: [<PieceCell unit={i} />, i.ref, `${i.weight} kg`, day(i.at, false), i.by || '–'] }))}
            empty="The bag is empty." />
        </Col>
        <Col gap="18px">
          <Card>
            <CardHead title="The bag" right={<Badge strong={b.status === 'open'}>{BAG[b.status]}</Badge>} />
            <KV rows={[['Pieces', `${b.items.length} of ${b.capacity}`], ['Weight', `${b.kg} kg`], ['Partner', b.partner], ['Sent', b.sentAt ? when(b.sentAt) : 'Not yet']]} />
            {/* What comes next, so nobody looks for the certificate too early
                (client 2026-12-23). */}
            {b.status === 'open' && (
              <Typography sx={{ mt: 1.5, fontSize: 14, fontWeight: 300, color: '#5b6472', lineHeight: 1.5 }}>
                {`Next: send the bag to ${b.partner.split(',')[0]}. Once it has recycled the pieces, add its certificate here.`}
              </Typography>
            )}
          </Card>
          {cert && (
            <Card sx={{ border: `1.5px solid ${NAVY}` }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <VerifiedOutlinedIcon sx={{ color: NAVY, fontSize: 34 }} />
                <Box>
                  <Typography sx={{ fontSize: 19, fontWeight: 300 }}>Recycling certificate</Typography>
                  <Typography sx={{ fontSize: 14, color: MUTED }}>{`${cert.number}, ${day(cert.at)}`}</Typography>
                </Box>
              </Box>
              <Box sx={{ mt: 1.5 }}><KV rows={[['Recycled by', b.partner], ['Pieces', String(b.items.length)], ['Weight', `${cert.kg} kg`], ['Made into', cert.output]]} /></Box>
              <Words sx={{ mt: 1.5 }}>{cert.text}</Words>
            </Card>
          )}
          {actions}
        </Col>
      </Grid2>
      <Tell open={dlg === 'send'} title={`Send ${b.ref} now?`} onClose={() => setDlg('')} text={`${b.items.length === 1 ? '1 piece' : `${b.items.length} pieces`}, ${b.kg} kg, to ${b.partner}. A new bag starts with the next piece.`} buttons={[['Send the bag', () => act({ action: 'send' }, '')], ['Cancel', () => setDlg(''), true]]} />
      <FormDialog open={dlg === 'certify'} title="Add the certificate" onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary disabled={output.trim().length < 3} onClick={() => act({ action: 'certify', output: output.trim() }, 'certified')}>Save</Primary></>}>
        <Words>{`From ${b.partner}: what the ${b.items.length} pieces became. Each consumer gets a message, and the piece’s passport shows it.`}</Words>
        <TextField label="Made into" value={output} onChange={(e) => setOutput(e.target.value)} />
      </FormDialog>
      <Tell open={dlg === 'certified'} title="Certificate saved" onClose={() => setDlg('')} text="The consumers know their pieces were recycled." buttons={[['OK', () => setDlg('')]]} />
    </>
  );
}

export default function RecyclingPage({ token }) {
  const [sel, setSel] = useState(() => takeSecondLifeItem('recycling'));
  useBackTrail(sel, setSel);
  const [data, setData] = useState(null);
  const fitList = useFitList();
  const load = useCallback(async () => {
    const res = await secondLifeApi.bags(token);
    if (res.ok) setData(res.data); else notifyError(res.message);
  }, [token]);
  useLive(() => load());
  useEffect(() => { load(); }, [load]);
  if (sel) return <BagView token={token} bref={sel} onChanged={load} />;
  if (!data) return <><PageHeader title="Recycling" /><Loader label="Loading recycling…" /></>;
  const y = data.year || {};
  const bags = data.bags || [];
  const open = bags.find((b) => b.status === 'open');
  const top = (y.materials || []).slice(0, 6);
  return (
    <>
      <PageHeader title="Recycling" />
      <Col gap="18px">
        <Figures>
          <Figure Icon={RecyclingIcon} label="Pieces this year" value={y.pieces || 0} sub="Handed in to recycle" />
          <Figure Icon={ScaleOutlinedIcon} label="Weight" value={`${y.kg || 0} kg`} sub="This year" />
          <Figure Icon={ShoppingBagOutlinedIcon} label="Open bag" value={open ? `${open.pieces}/${open.capacity}` : 0} sub={open ? `${open.ref}, ${open.kg} kg` : 'Starts with the next piece'} onClick={open ? () => setSel(open.ref) : undefined} />
          <Figure Icon={FactoryOutlinedIcon} label="Partner" value={<span style={{ fontSize: 22 }}>{(data.partner || '–').split(',')[0]}</span>} sub={data.partnerCity || ''} />
        </Figures>
        <Grid2 cols="minmax(0, 7fr) minmax(0, 5fr)">
          <Col>
            <TopPager page={fitList.page} pageSize={fitList.per} total={bags.length} onChange={fitList.setPage} noun="bags" sx={{ mb: 0 }} />
            <Table bodyRef={fitList.ref} rowH={60} columns={[['Bag', 14], ['From', 22], ['Pieces', 12], ['Weight', 12], ['Sent', 16], ['Status', 24]]}
              rows={fitList.slice(bags).map((b) => ({ key: b._id, onClick: () => setSel(b.ref), cells: [<Link onClick={() => setSel(b.ref)}>{b.ref}</Link>, b.place, String(b.pieces), `${b.kg} kg`, b.sentAt ? day(b.sentAt, false) : '–', <Badge strong={b.status === 'open'}>{b.status === 'certified' ? 'Recycled' : BAG[b.status]}</Badge>] }))}
              empty="No bags yet." />
          </Col>
          <Col>
            <Card>
              <CardHead title="Materials this year" />
              {top.length ? <Bars items={top.map((m) => [m.name, m.kg, top[0].kg, `${m.kg} kg`])} /> : <Words>No pieces recycled this year yet.</Words>}
            </Card>
            <Card>
              <CardHead title="From the boutiques" />
              <KV rows={(y.places || []).map((p) => [p.place, `${p.pieces === 1 ? '1 piece' : `${p.pieces} pieces`}, ${p.kg} kg`])} />
            </Card>
          </Col>
        </Grid2>
      </Col>
    </>
  );
}
