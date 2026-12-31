import useLive from '../../utils/useLive';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import useViewOnly from '../auth/useViewOnly';
import { Box, MenuItem, TextField, Typography } from '@mui/material';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import CheckroomOutlinedIcon from '@mui/icons-material/CheckroomOutlined';
import MoveToInboxOutlinedIcon from '@mui/icons-material/MoveToInboxOutlined';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined';
import AddIcon from '@mui/icons-material/Add';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DrawOutlinedIcon from '@mui/icons-material/DrawOutlined';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import ButtonBase from '@mui/material/ButtonBase';
import PageHeader from '../../components/PageHeader';
import AskField from '../../components/AskField';
import Loader from '../../components/Loader';
import TopPager from '../../components/TopPager';
import { useBackTrail } from '../../utils/pageBack';
import { notifyError } from '../../utils/feedbackBus';
import { subscribeSocketEvent } from '../../utils/notificationSocket';
import TuneIcon from '@mui/icons-material/Tune';
import { RequestTabs, startRequestsAt } from '../secondlife/requestKinds';
import { rentalParams, useKept, usePreloadRequests, useRefreshRequests } from '../secondlife/requestStore';
import { rentalApi, takeRentalItem, openRentalItem } from './rentalApi';
import {
  Badge, Card, CardHead, Choices, Col, Figure, Figures, FocusLine, FormDialog, KV, Link, ListTabs, Muted, NAVY, MUTED, Outlined,
  PieceCell, Pills, Primary, Steps, Table, Tell, Words, day, euro, img, period, rentalStatus, when, LINE, pieces, useFitList
} from './rentalUi';

const DAY = 864e5;
const isoDay = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const itemsLabel = (r) => {
  const names = (r.items || []).map((i) => i.productName).filter(Boolean);
  if (names.length <= 1) return names[0] ? `${names[0]}${r.items[0].size ? `, ${r.items[0].size}` : ''}` : '–';
  return names.map((n) => n.split(' ').slice(-1)[0].toLowerCase()).join(', ').replace(/^./, (c) => c.toUpperCase());
};
const who = (r) => [r.consumer?.name, r.consumer?.city].filter(Boolean).join(', ') || '–';

/** Steps of a rental for its Progress card. */
const progress = (r) => {
  const order = ['requested', 'approved', 'ready', 'active', 'return_planned', 'inspection', 'completed'];
  const at = order.indexOf(r.status);
  const st = (i) => (at > i ? 'done' : at === i ? 'now' : 'next');
  const h = (s) => (r.history || []).find((x) => x.status === s);
  return [
    ['Requested and approved', h('approved') ? when(h('approved').at) : when(r.createdAt), at >= 1 ? 'done' : 'now'],
    [r.pickup?.how === 'courier' ? 'Sent by courier' : 'Prepared and steamed', h('ready') ? `${when(h('ready').at)}, ${h('ready').by}` : r.pickup?.place, st(2)],
    ['Handover', r.handover?.at ? `${when(r.handover.at)}, photos and signature` : `${day(r.from)}, ${r.pickup?.place || ''}`, at > 2 ? 'done' : at === 2 || at === 1 ? (at === 2 ? 'now' : 'next') : 'next'],
    ['With the consumer', `Until ${day(r.until)}`, at === 3 || at === 4 ? 'now' : at > 4 ? 'done' : 'next'],
    ['Return check and cleaning', r.returnCheck?.at ? when(r.returnCheck.at) : day(r.until), at >= 5 ? (at === 6 ? 'done' : 'now') : 'next'],
  ];
};

function Wizard({ token, onClose, onDone }) {
  const [step, setStep] = useState(0);
  const [consumers, setConsumers] = useState([]);
  const [who, setWho] = useState(null);
  const [invite, setInvite] = useState(false);
  const [guest, setGuest] = useState({ first: '', last: '', email: '', country: 'Germany' });
  const [units, setUnits] = useState([]);
  const [product, setProduct] = useState('');
  const [size, setSize] = useState('');
  const [pick, setPick] = useState(null);
  const [from, setFrom] = useState(isoDay(Date.now() + 4 * DAY));
  const [until, setUntil] = useState(isoDay(Date.now() + 8 * DAY));
  const [place, setPlace] = useState('');
  const [price, setPrice] = useState('');
  const [deposit, setDeposit] = useState('');
  const [prices, setPrices] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    rentalApi.consumers(token).then((r) => { if (r.ok) { setConsumers(r.data); setWho(r.data[0]?.key || null); } });
    rentalApi.units(token, { status: 'available', limit: 200 }).then((r) => { if (r.ok) setUnits(r.data.items); });
    rentalApi.settings(token).then((r) => { if (r.ok) setPrices(r.data.prices || []); });
  }, [token]);
  const productsList = Array.from(new Map(units.map((u) => [String(u.product_id), u.productName])).entries());
  useEffect(() => { if (!product && productsList[0]) setProduct(productsList[0][0]); }, [product, productsList]);
  const ofProduct = units.filter((u) => String(u.product_id) === product);
  const sizes = Array.from(new Set(ofProduct.map((u) => u.size)));
  useEffect(() => { if (product && !sizes.includes(size)) setSize(sizes[0] || ''); }, [product, sizes, size]);
  const options = ofProduct.filter((u) => u.size === size);
  useEffect(() => { if (!options.find((u) => u._id === pick?._id)) setPick(options[0] || null); }, [options, pick]);
  useEffect(() => { if (pick && !place) setPlace(pick.place); }, [pick, place]);
  const days = Math.max(1, Math.round((new Date(until) - new Date(from)) / DAY));
  const pr = prices.find((p) => String(p.product_id) === product) || { p4: 120, p8: 170, deposit: 250 };
  const auto = days <= 4 ? pr.p4 : days <= 8 ? pr.p8 : pr.p8 + Math.round(((days - 8) * pr.p8) / 8);
  useEffect(() => { setPrice(String(auto)); setDeposit(String(pr.deposit)); }, [auto, pr.deposit]);
  const consumer = invite ? { name: `${guest.first} ${guest.last}`.trim(), email: guest.email, country: guest.country } : consumers.find((c) => c.key === who);
  const labels = ['Consumer', 'Pieces and dates', 'Price and deposit', 'Check'];
  const can = [!!consumer?.name, !!pick, !!price, true][step];
  const create = async () => {
    setBusy(true);
    const res = await rentalApi.createRental(token, { consumer: { name: consumer.name, email: consumer.email, city: consumer.city, country: consumer.country, user_id: consumer.user_id }, unitIds: [pick._id], from, until, pickupPlace: place, returnTo: place, price: Number(price), deposit: Number(deposit) });
    setBusy(false);
    if (!res.ok) { notifyError(res.message); return; }
    onDone(res.data);
  };
  return (
    <>
      <PageHeader title="New rental" />
      <Col gap="18px">
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1.25 }}>
          {labels.map((l, i) => (
            <Box key={l}>
              <Box sx={{ height: 5, borderRadius: 3, bgcolor: i <= step ? NAVY : '#d3dbe5' }} />
              <Typography sx={{ fontSize: 15, mt: 0.75, color: i === step ? '#1c1c1e' : MUTED, fontWeight: i === step ? 400 : 300 }}>{l}</Typography>
            </Box>
          ))}
        </Box>
        <Card sx={{ maxWidth: 860, width: '100%', alignSelf: 'center', gap: 2 }}>
          {step === 0 && (
            <>
              <CardHead title="Who rents the pieces?" right={<Muted>For a consumer in the boutique</Muted>} />
              {!invite && <Choices value={who} onChange={setWho} rowH={60} items={consumers.slice(0, 6).map((c) => [c.key, c.name, [c.city, c.rentals ? `${c.rentals} ${c.rentals === 1 ? 'rental' : 'rentals'}${c.late ? '' : c.rentals === 1 ? ', on time' : ', all on time'}` : 'New', c.kept ? `€${c.kept} kept` : ''].filter(Boolean).join(', ')])} />}
              {invite && (
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                  <TextField label="First name" value={guest.first} onChange={(e) => setGuest({ ...guest, first: e.target.value })} />
                  <TextField label="Last name" value={guest.last} onChange={(e) => setGuest({ ...guest, last: e.target.value })} />
                  <TextField label="Email" placeholder="name@example.com" value={guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value })} />
                  <TextField label="Country" value={guest.country} onChange={(e) => setGuest({ ...guest, country: e.target.value })} />
                </Box>
              )}
              <Box><Outlined startIcon={invite ? null : <AddIcon />} onClick={() => setInvite(!invite)}>{invite ? 'Choose an earlier consumer' : 'Invite a new consumer'}</Outlined></Box>
              {invite && <Words>They receive a link to the Yometel app to see their rental and its passport.</Words>}
            </>
          )}
          {step === 1 && (
            <>
              <CardHead title="Pieces and dates" right={<Muted>{units.length} available</Muted>} />
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <TextField select label="Piece" value={product} onChange={(e) => setProduct(e.target.value)}>{productsList.map(([id, n]) => <MenuItem key={id} value={id}>{n}</MenuItem>)}</TextField>
                <TextField select label="Size" value={size} onChange={(e) => setSize(e.target.value)}>{sizes.map((s) => <MenuItem key={s} value={s}>{`${s}, ${ofProduct.filter((u) => u.size === s).length} free`}</MenuItem>)}</TextField>
                <TextField type="date" label="From" InputLabelProps={{ shrink: true }} value={from} onChange={(e) => setFrom(e.target.value)} />
                <TextField type="date" label={`Until, ${days} days`} InputLabelProps={{ shrink: true }} value={until} onChange={(e) => setUntil(e.target.value)} />
                <TextField label="Pick-up and return" value={place} onChange={(e) => setPlace(e.target.value)} />
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                {options.slice(0, 4).map((u) => (
                  <ButtonBase key={u._id} onClick={() => setPick(u)} sx={{ display: 'flex', gap: 1.75, alignItems: 'center', justifyContent: 'flex-start', textAlign: 'left', border: `1.5px solid ${pick?._id === u._id ? NAVY : '#e3e8ef'}`, borderRadius: '16px', p: 1.5 }}>
                    <Box component="img" alt="" src={img(u.image, 200)} sx={{ width: 96, height: 110, objectFit: 'contain', borderRadius: '12px', bgcolor: '#f5f3ef' }} />
                    <Box><Typography sx={{ fontSize: 17 }}>{u.code}</Typography><Muted>{u.size}, {[u.place, u.spot].filter(Boolean).join(', ')}</Muted></Box>
                  </ButtonBase>
                ))}
              </Box>
            </>
          )}
          {step === 2 && (
            <>
              <CardHead title="Price and deposit" />
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 2 }}>
                <TextField label={`Rent, ${days} days`} value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))} InputProps={{ startAdornment: '€' }} />
                <TextField label="Deposit" value={deposit} onChange={(e) => setDeposit(e.target.value.replace(/[^\d]/g, ''))} InputProps={{ startAdornment: '€' }} />
                <TextField label="Payment" value="Card, in the boutique" InputProps={{ readOnly: true }} />
              </Box>
              <Choices multi value={['a', 'b', 'c', 'd', 'e', 'f']} onChange={() => {}} rowH={56} items={[['a', 'Cleaning after the rental is included', 'Done by the company, never by the consumer'], ['b', 'No washing, no alterations'], ['c', 'The piece remains the property of the house'], ['d', 'Damage is reported within 24 hours'], ['e', 'Late return: €25 a day from the deposit'], ['f', 'Reminder 1 day before the end']]} />
            </>
          )}
          {step === 3 && (
            <>
              <CardHead title="Please check" />
              <KV rows={[['Consumer', [consumer?.name, consumer?.city].filter(Boolean).join(', ')], ['Piece', `${pick?.productName}, ${pick?.code}, ${pick?.size}`], ['Period', `${period(from, until)}, ${days} days`], ['Pick-up and return', place], ['Rent', euro(price)], ['Deposit', euro(deposit)], ['Cleaning', 'Included, after the return'], ['Late return', '€25 a day']]} />
              {pick && <Box sx={{ borderRadius: '16px', bgcolor: '#f5f3ef', display: 'flex', justifyContent: 'center' }}><Box component="img" alt={pick.productName} src={img(pick.image, 480)} sx={{ height: 260, objectFit: 'contain' }} /></Box>}
            </>
          )}
        </Card>
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5 }}>
          <Outlined onClick={() => (step ? setStep(step - 1) : onClose())}>{step ? 'Back' : 'Cancel'}</Outlined>
          <Primary disabled={!can || busy} onClick={() => (step < 3 ? setStep(step + 1) : create())}>{step < 3 ? 'Continue' : 'Create the rental'}</Primary>
        </Box>
      </Col>
    </>
  );
}

/** A request, a rental, or a return to decide on. */
function RentalView({ token, rkey, onBack, onOpenUnit, onChanged, onNext }) {
  const viewOnly = useViewOnly();
  const [d, setD] = useState(null);
  const [dlg, setDlg] = useState('');
  const [msg, setMsg] = useState('');
  const [reason, setReason] = useState('size');
  const [days, setDays] = useState(4);
  const [how, setHow] = useState('Courier pick-up');
  const [dayV, setDayV] = useState('');
  const [chosen, setChosen] = useState(null);
  const [next, setNext] = useState({});
  const [kept, setKept] = useState(0);
  const [result, setResult] = useState(null);
  const load = useCallback(async () => {
    const res = await rentalApi.rental(token, rkey);
    if (res.ok) {
      setD(res.data);
      const r = res.data.rental;
      setDays(r.extension?.days || 4);
      setDayV(isoDay(r.until));
      const n = {};
      (r.items || []).forEach((i) => { n[i.code] = /stain|mark|damage|wine/i.test(i.conditionBack || '') ? 'cleaning' : 'cleaning'; });
      setNext(n);
      setKept((r.items || []).some((i) => /stain|wine/i.test(i.conditionBack || '')) ? (res.data.fees?.stain || 45) : 0);
    } else notifyError(res.message);
  }, [token, rkey]);
  useLive(() => load());
  useEffect(() => { load(); }, [load]);
  // The request page fills the window below the title, no more (no scroll).
  const fitRef = useRef(null);
  const [fitH, setFitH] = useState(0);
  useEffect(() => {
    const fit = () => { const el = fitRef.current; if (el) setFitH(Math.max(420, Math.floor(window.innerHeight - el.getBoundingClientRect().top - 16))); };
    fit();
    const tm = setTimeout(fit, 250);
    window.addEventListener('resize', fit);
    return () => { clearTimeout(tm); window.removeEventListener('resize', fit); };
  }, [d?.rental?.status]);
  // Short windows (e.g. 1280x720): lower rows, so the page still fits.
  const tight = !!fitH && fitH < 700;
  if (!d) return <Loader label="Loading the rental…" />;
  const r = d.rental;
  const act = async (body, after) => {
    const res = await rentalApi.rentalAction(token, r.ref, body);
    if (!res.ok) { notifyError(res.message); return; }
    setResult(res.data);
    setDlg(after || '');
    onChanged?.();
    load();
  };
  const first = r.consumer?.name?.split(' ')[0] || 'the consumer';
  const reasons = { size: 'The size is not free on these dates', repair: 'The piece needs repair first', late: 'An earlier rental is overdue', other: 'Other' };
  const perDay = Math.max(1, Math.round(r.price / Math.max(1, r.days)));
  const extPrice = (n) => Math.round((perDay * n * 0.6) / 5) * 5;

  // ----- A request -----
  // The "approved / declined / completed" dialog stays until its button is
  // pressed (client 2026-12-21): the page reloads at once and the status
  // moves on, so the view the dialog belongs to is kept while it is open.
  const view = ['approved', 'declined'].includes(dlg) ? 'requested' : dlg === 'closed' ? 'inspection' : r.status;
  if (view === 'requested') {
    const c = d.check?.[0];
    const option = chosen || c?.options?.find((u) => u.status === 'available' && u.place === r.pickup?.place) || c?.options?.[0];
    return (
      <>
        {/* Client 2026-12-21: the request and "Can we do it?" on the left;
            the piece (photo, which piece, Change), earlier rentals and the two
            buttons on the right; the page fits the window. */}
        <PageHeader title={r.ref} />
        <Box ref={fitRef} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: '20px', alignItems: 'stretch', minHeight: { lg: fitH || undefined } }}>
          <Col>
            <Card sx={tight ? { p: '14px 22px' } : undefined}>
              <CardHead title="Request" right={<Badge strong>Waiting</Badge>} />
              <Box sx={{ mt: 1 }}><KV rowH={tight ? 34 : 44} rows={[['Consumer', who(r)], ['Piece', itemsLabel(r)], ['Period', `${period(r.from, r.until)}, ${r.days} days`], ['Pick-up', r.pickup?.how === 'courier' ? `Courier${r.pickup.address ? `, ${r.pickup.address}` : ''}` : `${r.pickup?.place}${r.pickup?.time ? `, ${r.pickup.time}` : ''}`], ['Rent', euro(r.price)], ['Deposit', `${euro(r.deposit)}, refunded after the return`], ['Received', when(r.createdAt)]]} /></Box>
              {r.message && <Words sx={{ mt: 1 }}>“{r.message}”</Words>}
            </Card>
            <Card grow sx={tight ? { p: '14px 22px' } : undefined}>
              <CardHead title="Can we do it?" />
              <Box sx={{ mx: '-22px', mt: 1, flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}>
                {[[`${r.items[0]?.size || 'Size'} on these dates`, c ? (c.free ? `${pieces(c.free)} free` : 'Not free') : '–', !!c?.free], ['Cleaning before the start', 'Planned', true], ['Earlier rentals', d.earlierCompleted ? `${d.earlierOnTime} of ${d.earlierCompleted} back on time` : 'First rental', true], ['Deposit card', 'Checked', true]].map(([k, v, good], i) => (
                  <Box key={k} sx={{ minHeight: tight ? 38 : 48, maxHeight: 72, flex: '1 1 0', display: 'flex', alignItems: 'center', gap: 1.5, px: '22px', borderTop: i ? `1px solid ${LINE}` : 0 }}>
                    <CheckCircleOutlineIcon sx={{ color: good ? NAVY : '#9aa6b2' }} /><Typography sx={{ flex: 1, fontSize: 16 }}>{k}</Typography><Muted>{v}</Muted>
                  </Box>
                ))}
              </Box>
            </Card>
          </Col>
          <Col>
            <Card grow sx={tight ? { p: '14px 22px' } : undefined}>
              <CardHead title="The piece" right={c?.options?.length > 1 && d.canWrite ? <Link onClick={() => setDlg('choose')}>Change</Link> : null} />
              <Box sx={{ display: 'flex', gap: 2, mt: tight ? 0.75 : 1.25, flex: '1 1 0', minHeight: tight ? 100 : 150 }}>
                {r.items.map((it) => <Box key={it.productName + it.size} component="img" alt={it.productName} src={img(it.image, 500)} sx={{ flex: 1, minWidth: 0, height: '100%', objectFit: 'contain', bgcolor: '#f5f3ef', borderRadius: '16px' }} />)}
              </Box>
              <Words sx={{ mt: tight ? 0.75 : 1.25 }}>{option ? `${option.code}, ${option.size}, ${option.place}. ${option.condition || 'Very good'} condition.` : 'No piece of this size is free on these dates.'}</Words>
            </Card>
            <Card sx={tight ? { p: '14px 22px' } : undefined}>
              <CardHead title="Earlier rentals" right={d.earlierCompleted ? <Muted>{`${d.earlierOnTime} of ${d.earlierCompleted} back on time`}</Muted> : null} />
              <Box sx={{ mx: '-22px', mt: 0.5 }}>
                {d.earlier.length === 0 && <Typography sx={{ px: '22px', py: 1.5, color: MUTED }}>The first rental of {first}.</Typography>}
                {d.earlier.slice(0, tight ? 3 : 4).map((e, n) => (
                  <ButtonBase key={e._id} onClick={() => onNext(e.ref)} sx={{ width: '100%', minHeight: tight ? 36 : 44, display: 'flex', alignItems: 'center', gap: 1.5, px: '22px', fontSize: tight ? 15 : 16, justifyContent: 'flex-start', borderTop: n ? `1px solid ${LINE}` : 0 }}>
                    <Box component="span" sx={{ width: tight ? 80 : 92, flexShrink: 0, color: NAVY, fontWeight: 400, textAlign: 'left' }}>{e.ref}</Box>
                    <Box component="span" sx={{ flex: 1, minWidth: 0, textAlign: 'left', lineHeight: 1.3, py: 0.75 }}>{itemsLabel(e)}</Box>
                    <Badge>{rentalStatus(e)}</Badge><ChevronRightIcon sx={{ color: NAVY, fontSize: 18 }} />
                  </ButtonBase>
                ))}
              </Box>
            </Card>
            {d.canWrite && (
              <Box sx={{ display: 'flex', gap: 1.5, '& > *': { flex: 1, minHeight: tight ? 44 : 48 } }}>
                <Outlined onClick={() => { setMsg(`${r.items[0]?.size || 'This size'} is booked on these dates.`); setDlg('decline'); }}>Decline</Outlined>
                <Primary disabled={!c?.free} onClick={() => { setMsg(`Your rental is confirmed. ${r.pickup?.how === 'courier' ? `The piece arrives on ${day(r.from)}.` : `Please pick it up at ${r.pickup?.place} on ${day(r.from)}.`}`); setDlg('approve'); }}>Approve</Primary>
              </Box>
            )}
          </Col>
        </Box>
        <FormDialog open={dlg === 'approve'} title={`Approve ${r.ref}?`} onClose={() => setDlg('')}
          actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary onClick={() => act({ action: 'approve', units: option ? { 0: option._id } : undefined, message: msg }, 'approved')}>Approve</Primary></>}>
          <Words>{option ? `${option.code} is reserved at once. ` : ''}Staff at {r.pickup?.place} see the handover in the app.</Words>
          <TextField label="Message to the consumer" multiline minRows={3} value={msg} onChange={(e) => setMsg(e.target.value)} />
        </FormDialog>
        <FormDialog open={dlg === 'choose'} title={`Choose the piece, ${r.items[0]?.size || ''}`} width={720} onClose={() => setDlg('')}
          actions={<><Outlined onClick={() => { setChosen(null); setDlg(''); }}>Choose for me</Outlined><Primary onClick={() => setDlg('')}>{`Use ${option?.code || 'it'}`}</Primary></>}>
          <Table nested rowH={52} columns={[['Piece', 34], ['Place', 30], ['Condition', 18], ['Times rented', 18]]}
            rows={(c?.options || []).map((u) => ({ key: u._id, onClick: () => setChosen(u), cells: [<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>{option?._id === u._id ? <CheckCircleOutlineIcon sx={{ color: NAVY, fontSize: 20 }} /> : <Box sx={{ width: 20 }} />}{u.code}</Box>, u.place, u.condition || 'Very good', u.rentals || 0] }))} />
        </FormDialog>
        <FormDialog open={dlg === 'decline'} title={`Decline ${r.ref}?`} onClose={() => setDlg('')}
          actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary onClick={() => act({ action: 'decline', reason: reasons[reason], message: msg }, 'declined')}>Decline</Primary></>}>
          <Choices value={reason} onChange={setReason} rowH={48} items={Object.entries(reasons).map(([k, v]) => [k, v])} />
          <TextField label="Message to the consumer" multiline minRows={3} value={msg} onChange={(e) => setMsg(e.target.value)} />
        </FormDialog>
        <Tell open={dlg === 'approved'} title={`${r.ref} is approved`} onClose={onBack}
          text={`${result?.items?.[0]?.code || 'The piece'} is reserved. It is cleaned again before it leaves on ${day(r.from)}.`}
          buttons={[['Next request', onBack, true], ['Open the rental', () => setDlg('')]]} />
        <Tell open={dlg === 'declined'} title="Request declined" onClose={onBack} text={`${r.consumer?.name || 'The consumer'} has been told why.`} buttons={[['OK', onBack]]} />
      </>
    );
  }

  // ----- A return to decide on -----
  if (view === 'inspection') {
    const back = r.items.filter((i) => i.back).length;
    const stained = r.items.some((i) => /stain|wine|mark|damage/i.test(i.conditionBack || ''));
    return (
      <>
        <PageHeader title={`Return ${r.ref}`} />
        <Col gap="18px">
          <Figures>
            {[['Pieces back', `${back} of ${r.items.length}`], ['Consumer', r.consumer?.name || '–'], ['Checked by', r.returnCheck?.by || '–'], ['Checked', when(r.returnCheck?.at)]].map(([k, v]) => (
              <Card key={k}><Muted>{k}</Muted><Typography noWrap sx={{ fontSize: 22, fontWeight: 300 }}>{v}</Typography></Card>
            ))}
          </Figures>
          <Table rowH={130} columns={[['Piece', 22], ['When sent', 12], ['Today', 12], ['Condition', 20], ['Next place', 34]]}
            rows={r.items.map((it) => ({ key: it.code, cells: [
              <PieceCell unit={it} onClick={() => onOpenUnit(it.code)} />,
              <Box component="img" alt="When sent" src={img(it.image, 200)} sx={{ width: '100%', maxWidth: 110, height: 110, objectFit: 'contain', borderRadius: '12px', bgcolor: '#f5f3ef' }} />,
              <Box component="img" alt="Today" src={img(it.image, 200)} sx={{ width: '100%', maxWidth: 110, height: 110, objectFit: 'contain', borderRadius: '12px', bgcolor: '#f5f3ef' }} />,
              <Typography sx={{ whiteSpace: 'normal', fontSize: 16 }}>{it.conditionBack || 'Good'}</Typography>,
              <Pills value={next[it.code] || 'cleaning'} onChange={(v) => setNext({ ...next, [it.code]: v })} items={[['cleaning', 'Cleaning'], ['repair', 'Repair'], ['retire', 'Retire']]} />,
            ] }))} />
          {/* The summary and Confirm in one line (client 2026-12-24). */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
          <Card sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
              <CheckCircleOutlineIcon sx={{ color: NAVY }} />
              <Typography sx={{ fontSize: 16, flex: 1, minWidth: 0 }}>
                {r.items.filter((i) => (next[i.code] || 'cleaning') === 'cleaning').length} {r.items.length === 1 ? 'piece goes' : 'pieces go'} to cleaning.
                {stained ? ` A stain treatment: ${euro(kept)} is kept from the deposit of ${euro(r.deposit)}, and ${first} is told.` : ` The deposit of ${euro(r.deposit)} is refunded.`}
              </Typography>
              {stained && <TextField size="small" label="Kept" value={kept} onChange={(e) => setKept(Number(e.target.value.replace(/[^\d]/g, '')) || 0)} sx={{ width: 110 }} InputProps={{ startAdornment: '€' }} />}
            </Box>
          </Card>
          {!viewOnly && <Box sx={{ flex: 'none', width: 'clamp(200px, 22vw, 320px)', '& > *': { width: '100%', minHeight: 48 } }}><Primary onClick={() => act({ action: 'close', decisions: r.items.map((i) => ({ code: i.code, next: next[i.code] || 'cleaning' })), kept, keptFor: kept ? 'Stain treatment' : '' }, 'closed')}>Confirm</Primary></Box>}
          </Box>
        </Col>
        <Tell open={dlg === 'closed'} title={`${r.ref} is completed`} onClose={onBack}
          text={`${pieces(r.items.length)} go to cleaning. ${euro(r.deposit - kept)} of the deposit is refunded.`} buttons={[['OK', onBack]]} />
      </>
    );
  }

  // ----- A rental -----
  const out = ['active', 'return_planned'].includes(r.status);
  const extAsked = r.extension?.status === 'asked';
  // The buttons sit under the right column, the most used one filled
  // (client 2026-12-21: moved down from the top bar; the page fits the
  // window with no scroll).
  const actions = (
    <Box sx={{ display: 'flex', gap: 1.5, '& > *': { flex: 1, minHeight: tight ? 44 : 48 } }}>
      {!viewOnly && r.overdue && <Outlined onClick={() => { setMsg(`Your rental ${r.ref} ended on ${day(r.until)}. Please bring it back to ${r.returnTo || r.pickup?.place}, or ask to extend.`); setDlg('remind'); }}>Send a reminder</Outlined>}
      {!viewOnly && out && r.status !== 'return_planned' && <Outlined onClick={() => { setMsg(`Our courier collects it on ${day(r.until)}. Please do not wash or clean it.`); setDlg('end'); }}>End rental</Outlined>}
      {out && d.canWrite && <Primary onClick={() => setDlg('extend')}>{extAsked ? 'Answer the extension' : 'Extend'}</Primary>}
      {['approved', 'ready'].includes(r.status) && d.canWrite && <Outlined onClick={() => act({ action: 'cancel' }, '')}>Cancel the rental</Outlined>}
    </Box>
  );
  const hasActions = (!viewOnly && (r.overdue || (out && r.status !== 'return_planned'))) || (out && d.canWrite) || (['approved', 'ready'].includes(r.status) && d.canWrite);
  return (
    <>
      <PageHeader title={r.ref} />
      <Box ref={fitRef} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 5fr) minmax(0, 7fr)' }, gap: '20px', alignItems: 'stretch', minHeight: { lg: fitH || undefined } }}>
        <Col>
          <Card sx={tight ? { p: '14px 22px' } : undefined}>
            <CardHead title="Rental" right={<Badge strong>{rentalStatus(r)}</Badge>} />
            <Box sx={{ mt: tight ? 0.5 : 1 }}><KV rowH={tight ? 34 : 44} rows={[['Consumer', who(r)], ['Pieces', r.items.length > 1 ? `${r.items.length}, ${itemsLabel(r).toLowerCase()}` : itemsLabel(r)], ['Period', `${period(r.from, r.until)}, ${r.days} days`], ['Pick-up', r.pickup?.how === 'courier' ? `Courier${r.pickup.address ? `, ${r.pickup.address}` : ''}` : `${r.pickup?.place}${r.pickup?.time ? `, ${r.pickup.time}` : ''}`], ['Rent', `${euro(r.price)}${r.extension?.status === 'approved' ? `, ${euro(r.extension.price)} extension` : ''}`], ['Deposit', `${euro(r.deposit)}, ${r.status === 'completed' ? (r.depositKept ? `${euro(r.depositKept)} kept` : 'refunded') : 'held'}`], r.overdue ? ['Late', `${r.daysLate} days, ${euro(r.lateFee)} so far`] : null, extAsked ? ['Extension', `${r.extension.days} days asked`] : null]} /></Box>
          </Card>
          <Card grow sx={tight ? { p: '14px 22px' } : undefined}><CardHead title="Progress" /><Steps dense={tight} items={['declined', 'cancelled'].includes(r.status) ? (r.history || []).map((h) => [h.text, `${when(h.at)}, ${h.by}`, 'done']) : progress(r)} /></Card>
        </Col>
        <Col>
          <Card sx={tight ? { p: '14px 22px' } : undefined}>
            <CardHead title="Papers" />
            <Box sx={{ display: 'flex', gap: 1.5, mt: tight ? 0.75 : 1.25, flexWrap: 'wrap' }}>
              <Outlined startIcon={<DescriptionOutlinedIcon />} onClick={() => setDlg('terms')}>Rental terms</Outlined>
              <Outlined startIcon={<DrawOutlinedIcon />} disabled={!r.handover?.at} onClick={() => setDlg('record')}>Handover record</Outlined>
              <Outlined startIcon={<ImageOutlinedIcon />} disabled={!r.handover?.at} onClick={() => setDlg('record')}>Photos</Outlined>
            </Box>
          </Card>
          <Table rowH={tight ? 56 : 66} columns={[['Piece', 38], ['Place', 28], ['Condition', 17], ['Last scan', 17]]}
            rows={r.items.map((it) => { const u = (d.units || []).find((x) => x.code === it.code) || {}; return { key: it.code || it.productName, cells: [<PieceCell unit={{ ...it, image: it.image }} onClick={it.code ? () => onOpenUnit(it.code) : undefined} />, u.status === 'on_rent' ? 'With the consumer' : [u.place, u.spot].filter(Boolean).join(', ') || '–', it.conditionBack || it.conditionOut || u.condition || '–', u.lastScan?.at ? when(u.lastScan.at).replace(/^Today, /, '').replace(/ \d{4},/, ',') : '–'] }; })} />
          <Card grow sx={tight ? { p: '14px 22px' } : undefined}>
            <CardHead title={`Messages to ${r.consumer?.name || 'the consumer'}`} />
            <Box sx={{ mx: '-22px', mt: 0.5 }}>
              {[...(r.messages || []).map((m) => [m.text, m.at]), ...(r.history || []).filter((h) => ['approved', 'requested'].includes(h.status)).map((h) => [h.status === 'approved' ? 'Request confirmed' : 'We have your request', h.at])].sort((a, b) => new Date(b[1]) - new Date(a[1])).slice(0, tight ? 3 : 4).map(([t, a], n) => (
                <Box key={n} sx={{ minHeight: tight ? 38 : 44, py: 0.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, px: '22px', fontSize: tight ? 15 : 16, borderTop: n ? `1px solid ${LINE}` : 0 }}><span>{t}</span><Muted sx={{ flex: 'none', whiteSpace: 'nowrap' }}>{when(a)}</Muted></Box>
              ))}
            </Box>
          </Card>
          {hasActions && actions}
        </Col>
      </Box>

      <FormDialog open={dlg === 'extend'} title={`Extend ${r.ref}`} onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => (extAsked ? act({ action: 'decline_extend' }, '') : setDlg(''))}>{extAsked ? 'Decline' : 'Cancel'}</Outlined><Primary onClick={() => act({ action: 'extend', days, price: extPrice(days) }, 'extended')}>Extend</Primary></>}>
        <Words>{extAsked ? `${first} asks for ${r.extension.days} more days.` : `How many more days for ${first}?`}</Words>
        <Choices value={days} onChange={setDays} rowH={56} items={[2, 4, 8].map((n) => [n, `${n} days more`, `Until ${day(new Date(new Date(r.until).getTime() + n * DAY), false)}, ${euro(extPrice(n))}${extAsked && n === r.extension.days ? ', as asked' : ''}`])} />
      </FormDialog>
      {/* OK goes back to Rentals (client 2026-12-23), as after Approve. */}
      <Tell open={dlg === 'extended'} title={`${r.ref} is extended`} onClose={() => setDlg('')} text={`The new end is ${day(result?.until)}. ${first} has been told and pays ${euro(result?.extension?.price)}.`} buttons={[['OK', onBack]]} />
      <FormDialog open={dlg === 'end'} title={`Plan the return of ${r.ref}`} onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary onClick={() => act({ action: 'plan_return', how, day: dayV, message: msg }, 'planned')}>Plan the return</Primary></>}>
        <Words>The rental ends when staff have scanned the pieces at the boutique.</Words>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField select label="How" value={how} onChange={(e) => setHow(e.target.value)}>{['Courier pick-up', `At ${r.returnTo || r.pickup?.place}`].map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}</TextField>
          <TextField type="date" label="Day" InputLabelProps={{ shrink: true }} value={dayV} onChange={(e) => setDayV(e.target.value)} />
        </Box>
        <TextField label="Message to the consumer" multiline minRows={3} value={msg} onChange={(e) => setMsg(e.target.value)} />
      </FormDialog>
      <Tell open={dlg === 'planned'} title="The return is planned" onClose={() => setDlg('')} text={`It is in the staff app under Receiving. ${r.consumer?.name || 'The consumer'} has been told.`} buttons={[['OK', onBack]]} />
      <FormDialog open={dlg === 'remind'} title="Send a reminder" onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary onClick={() => act({ action: 'remind', message: msg }, 'reminded')}>Send</Primary></>}>
        <KV rows={[['To', r.consumer?.name || '–'], ['Rental', `${r.ref}, ${itemsLabel(r)}, ${r.daysLate} days late`], ['Kept from the deposit', `${euro(r.lateFee)} so far, €25 a day`]]} />
        <TextField label="Message" multiline minRows={3} value={msg} onChange={(e) => setMsg(e.target.value)} />
      </FormDialog>
      <Tell open={dlg === 'reminded'} title="Reminder sent" onClose={() => setDlg('')} text={`${r.consumer?.name || 'The consumer'} receives it in the app and by email.`} buttons={[['OK', () => setDlg('')]]} />
      {/* The whole photo shows (client 2026-12-21: it was cut to a strip). */}
      <FormDialog open={dlg === 'record'} title="Handover record" width={980} onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Close</Outlined><Primary onClick={() => { setDlg(''); window.print(); }}>Save as PDF</Primary></>}>
        {/* The details beside the photos, so the photos can be tall and
            whole (client 2026-12-21). */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
        <KV rows={[['Rental', r.ref], ['Handed over', `${when(r.handover?.at)}, ${r.pickup?.place}`], ['By', r.handover?.by || '–'], ['Received by', `${r.handover?.signedBy || r.consumer?.name}, signed`], ['Pieces', `${r.items.length} of ${r.items.length} scanned`], ['Condition', r.handover?.condition || 'Very good']]} />
        <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(2, (r.handover?.photos?.length || r.items.length))}, 1fr)`, gap: 1.5 }}>
          {(r.handover?.photos?.length ? r.handover.photos : r.items.map((i) => i.image)).slice(0, 4).map((p, i) => (
            <Box key={i}><Box component="img" alt="" src={img(p, 900)} sx={{ width: '100%', height: (r.handover?.photos?.length || r.items.length) > 2 ? 'clamp(150px, calc((100vh - 300px) / 2), 260px)' : 'clamp(240px, calc(100vh - 300px), 520px)', objectFit: 'contain', borderRadius: '12px', bgcolor: '#f5f3ef', display: 'block' }} /></Box>
          ))}
        </Box>
        </Box>
      </FormDialog>
      <FormDialog open={dlg === 'terms'} title="Rental terms" onClose={() => setDlg('')} actions={<Primary onClick={() => setDlg('')}>Close</Primary>}>
        <KV rows={[['Cleaning', 'Included, after the return'], ['Washing and alterations', 'Not allowed'], ['Owner', 'The company'], ['Damage', 'Reported within 24 hours'], ['Late return', '€25 a day from the deposit'], ['Reminder', '1 day before the end']]} />
      </FormDialog>
    </>
  );
}

export default function RentalsPage({ token, onOpenPage = () => {} }) {
  const viewOnly = useViewOnly();
  // Opened from a figure on Home: [tab, list, label], e.g. the late returns.
  const [start] = useState(() => takeRentalItem('rentalsList'));
  const [tab, setTabRaw] = useState(start?.[0] || 'requests');
  // focus: a figure clicked, the table shows just the rentals it counts
  // (client 2026-12-24); [list tab, label].
  const [focus, setFocus] = useState(start ? [start[1], start[2]] : null);
  const setTab = (t) => { setFocus(null); setTabRaw(t); };
  useBackTrail(tab, setTabRaw);
  const [sel, setSel] = useState(() => takeRentalItem('rentals'));
  useBackTrail(sel, setSel);
  const [wizard, setWizard] = useState(false);
  useBackTrail(wizard, setWizard);
  const fitList = useFitList();
  const [q, setQ] = useState('');
  const [created, setCreated] = useState(null);
  const [remind, setRemind] = useState(null);
  const [remindMsg, setRemindMsg] = useState('');
  const [sent, setSent] = useState(false);
  const rows = useKept(token, 'rentals', rentalParams(focus?.[0] || tab, q), notifyError)?.items || null;
  const summary = useKept(token, 'rentalSummary', undefined, notifyError);
  usePreloadRequests(token);
  const refresh = useRefreshRequests(token);
  useLive(refresh);
  useEffect(() => { fitList.reset(); }, [tab, q, focus]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => subscribeSocketEvent('notification', refresh), [refresh]);
  // How many rentals each list holds.
  const held = {
    requests: useKept(token, 'rentals', rentalParams('requests'))?.total,
    active: useKept(token, 'rentals', rentalParams('active'))?.total,
    due: useKept(token, 'rentals', rentalParams('due'))?.total,
    completed: useKept(token, 'rentals', rentalParams('completed'))?.total,
  };
  const openUnit = (code) => { openRentalItem('inventory', code); onOpenPage('rentalInventory'); };
  const changed = refresh;

  if (wizard) return <Wizard token={token} onClose={() => setWizard(false)} onDone={(r) => { setWizard(false); setCreated(r); changed(); }} />;
  if (sel) return <RentalView token={token} rkey={sel} onBack={() => setSel(null)} onOpenUnit={openUnit} onChanged={changed} onNext={setSel} />;

  const s = summary?.rentals || {};
  const list = fitList.slice(rows);
  // The piece as in the other tabs: its picture, name and size.
  const piece = (r) => ((r.items || []).length === 1 ? <PieceCell unit={{ ...r.items[0], code: r.items[0].productName }} /> : itemsLabel(r));
  // The super admin sees every company's rentals: whose each one is.
  const col = (columns) => (viewOnly ? [...columns, ['Company', 13]] : columns);
  const withHouse = (r, cells) => (viewOnly ? [...cells, r.house || '–'] : cells);
  const askedMore = s.extensionAsked || 0;
  const actions = (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
      <AskField value={q} onChange={setQ} placeholder="Rental, consumer" ariaLabel="Find a rental or consumer" canNavigate={false} size="small" fitPlaceholder sx={{ '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }} />
      {/* New rental hidden (client 2026-12-23): rentals start in the consumer app. */}
    </Box>
  );
  const open = (r) => setSel(r.ref);
  // A figure that lists what it counts; a second click shows all again.
  const pick = (key, label, n) => (n ? () => setFocus(focus?.[0] === key ? null : [key, label]) : undefined);
  const isOn = (key) => focus?.[0] === key;
  // The four lists as tabs on the table, with how many each holds, and the
  // page numbers.
  const listTabs = (
    <ListTabs label="Rentals" value={tab} onChange={setTab}
      items={[['requests', 'To approve', held.requests], ['active', 'Current', held.active], ['due', 'Due back', held.due], ['completed', 'Completed', held.completed]]}
      right={<TopPager compact page={fitList.page} pageSize={fitList.per} total={(rows || []).length} onChange={fitList.setPage} noun="rentals" sx={{ mb: 0 }} />} />
  );
  const focusLine = <FocusLine label={focus?.[1]} onClear={() => setFocus(null)} />;
  // The four figures over To approve and On rent.
  const mainFigures = summary && (
    <Figures>
      <Figure Icon={EventOutlinedIcon} label="To approve" value={s.requests + askedMore} sub={askedMore ? (askedMore === 1 ? '1 longer rental asked' : `${askedMore} longer rentals asked`) : s.oldestRequest ? `Oldest: ${day(s.oldestRequest, false)}` : 'None waiting'} onClick={tab !== 'requests' && s.requests + askedMore ? () => setTab('requests') : undefined} />
      <Figure Icon={CheckroomOutlinedIcon} label="On rent" value={s.onRent} sub={s.handoversToday ? `${s.handoversToday} to hand over today` : `${s.dueIn7} due in 7 days`} onClick={pick('out', 'With consumers now', s.onRent)} on={isOn('out')} />
      <Figure Icon={MoveToInboxOutlinedIcon} label="Returns today" value={s.returnsToday} sub={`${s.inspection} to check`} onClick={pick('returns_today', 'Returns today', s.returnsToday)} on={isOn('returns_today')} />
      <Figure Icon={Inventory2OutlinedIcon} label="Ready to rent" value={summary.units.available || 0} sub={`Of ${pieces(summary.units.total || 0)}`} onClick={summary.units.available ? () => { openRentalItem('inventoryStatus', ['available']); onOpenPage('rentalInventory'); } : undefined} />
    </Figures>
  );
  return (
    <>
      <PageHeader title="Requests" actions={actions} moreActions={[{ label: 'Rental settings', icon: TuneIcon, onClick: () => onOpenPage('rentalSettings') }]} />
      <RequestTabs token={token} value="rent" onChange={(k) => { if (k === 'rent') return; startRequestsAt(k); onOpenPage('serviceRequests'); }} />
      {!summary || !rows ? <Loader label="Loading rentals…" /> : (
        <Col gap="18px">
          {(tab === 'requests' || tab === 'active') && mainFigures}
          {(tab === 'requests' || tab === 'active') && focusLine}
          {tab === 'requests' && (
            <>
              <Table top={listTabs} bodyRef={fitList.ref} columns={col([['Request', 11], ['Consumer', 20], ['Piece', 30], [focus ? 'Period' : 'What they ask', 17], ['Received', 10], ['Status', 16]])}
                rows={list.map((r) => ({ key: r._id, onClick: () => open(r), cells: withHouse(r, focus ? [<Link onClick={() => open(r)}>{r.ref}</Link>, who(r), piece(r), period(r.from, r.until), day(r.createdAt, false), <Badge>{rentalStatus(r)}</Badge>]
                  : [<Link onClick={() => open(r)}>{r.ref}</Link>, who(r), piece(r), r.status === 'requested' ? period(r.from, r.until) : `${r.extension.days} more ${r.extension.days === 1 ? 'day' : 'days'}`, day(r.status === 'requested' ? r.createdAt : r.extension.at, false), <Badge strong>{r.status === 'requested' ? 'New rental' : 'Longer rental'}</Badge>]) }))}
                empty={focus ? 'None today.' : 'Nothing to approve now.'} />
            </>
          )}
          {/* Current: confirmed, to hand over and with the consumer (the
              On rent figure counts only the last). */}
          {tab === 'active' && (
            <>
            <Table top={listTabs} bodyRef={fitList.ref} columns={col([['Rental', 11], ['Consumer', 20], ['Piece', 30], ['Due back', 13], ['Deposit', 10], ['Status', 15]])}
              rows={list.map((r) => ({ key: r._id, onClick: () => open(r), cells: withHouse(r, [<Link onClick={() => open(r)}>{r.ref}</Link>, who(r), piece(r), day(r.until), euro(r.deposit), <Badge>{rentalStatus(r)}</Badge>]) }))}
              empty={focus ? 'None today.' : 'No piece is on rent now.'} />
            </>
          )}
          {tab === 'due' && (
            <>
              <Figures cols={3}>
                <Figure Icon={ScheduleIcon} label="Overdue" value={s.overdue} sub={s.oldestOverdue ? `Oldest: ${day(s.oldestOverdue, false)}` : 'None'} onClick={pick('overdue', 'Overdue', s.overdue)} on={isOn('overdue')} />
                <Figure Icon={MoveToInboxOutlinedIcon} label="Arrived today" value={s.inspection} sub="To decide" onClick={pick('inspection', 'Arrived, to decide', s.inspection)} on={isOn('inspection')} />
                <Figure Icon={EventOutlinedIcon} label="Due in 7 days" value={s.dueIn7} sub="With consumers" onClick={pick('due7', 'Due in 7 days', s.dueIn7)} on={isOn('due7')} />
              </Figures>
              {focusLine}
              <Table top={listTabs} bodyRef={fitList.ref} columns={col([['Rental', 10], ['Consumer', 18], ['Piece', 27], ['Due back', 13], ['Status', 13], ['Next step', 21]])}
                rows={list.map((r) => ({ key: r._id, onClick: () => open(r), cells: withHouse(r, [<Link onClick={() => open(r)}>{r.ref}</Link>, who(r), piece(r), day(r.until), <Badge>{rentalStatus(r)}</Badge>,
                  viewOnly ? <Outlined size="small" onClick={(e) => { e.stopPropagation(); open(r); }}>Open</Outlined> : r.overdue ? <Outlined size="small" onClick={(e) => { e.stopPropagation(); setRemindMsg(`Your rental ${r.ref} ended on ${day(r.until)}. Please bring it back to ${r.returnTo || r.pickup?.place}, or ask to extend.`); setRemind(r); }}>Send a reminder</Outlined>
                    : r.status === 'inspection' ? <Outlined size="small" onClick={(e) => { e.stopPropagation(); open(r); }}>Decide</Outlined>
                      : <Outlined size="small" onClick={(e) => { e.stopPropagation(); open(r); }}>{r.status === 'return_planned' ? 'Open' : 'Plan the return'}</Outlined>]) }))}
                empty="Nothing is due back this week." />
            </>
          )}
          {tab === 'completed' && (
            <>
              <Figures>
                <Figure Icon={CheckCircleOutlineIcon} label="Completed" value={s.completed} sub="All rentals" />
                <Figure Icon={AutoAwesomeOutlinedIcon} label="Cleaned" value={s.completed} sub="Every piece, every time" />
                <Figure Icon={ScheduleIcon} label="Back on time" value={`${s.onTime}%`} sub={`Of ${s.completed} rentals`} />
                <Figure Icon={BuildOutlinedIcon} label="In repair" value={summary.units.repair || 0} sub="After a return" onClick={summary.units.repair ? () => { openRentalItem('inventoryStatus', ['repair']); onOpenPage('rentalInventory'); } : undefined} />
              </Figures>
              <Table top={listTabs} bodyRef={fitList.ref} columns={col([['Rental', 11], ['Consumer', 19], ['Piece', 28], ['Period', 19], ['Deposit', 11], ['Condition', 11]])}
                rows={list.map((r) => ({ key: r._id, onClick: () => open(r), cells: withHouse(r, [<Link onClick={() => open(r)}>{r.ref}</Link>, who(r), piece(r), period(r.from, r.until), r.depositKept ? `${euro(r.depositKept)} kept` : 'Refunded', (r.items || []).some((i) => /stain|wine|mark/i.test(i.conditionBack || '')) ? 'Stain' : 'Good']) }))}
                empty="No completed rentals yet." />
            </>
          )}
        </Col>
      )}
      <Tell open={!!created} title="The rental is created" onClose={() => setCreated(null)}
        text={`${created?.ref} is in the staff app for handover on ${day(created?.from)}. ${created?.consumer?.name || 'The consumer'} has been told.`}
        buttons={[['OK', () => { setCreated(null); setTab('active'); }]]} />
      <FormDialog open={!!remind} title="Send a reminder" onClose={() => setRemind(null)}
        actions={<><Outlined onClick={() => setRemind(null)}>Cancel</Outlined><Primary onClick={async () => { const res = await rentalApi.rentalAction(token, remind.ref, { action: 'remind', message: remindMsg }); if (!res.ok) { notifyError(res.message); return; } setRemind(null); setSent(true); }}>Send</Primary></>}>
        {remind && <KV rows={[['To', remind.consumer?.name || '–'], ['Rental', `${remind.ref}, ${itemsLabel(remind)}, ${remind.daysLate} days late`], ['Kept from the deposit', `${euro(remind.lateFee)} so far, €25 a day`]]} />}
        <TextField label="Message" multiline minRows={3} value={remindMsg} onChange={(e) => setRemindMsg(e.target.value)} />
      </FormDialog>
      <Tell open={sent} title="Reminder sent" onClose={() => setSent(false)} text="The consumer receives it in the app and by email." buttons={[['OK', () => setSent(false)]]} />
    </>
  );
}
