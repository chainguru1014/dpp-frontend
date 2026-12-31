import useLive from '../../utils/useLive';
import React, { useCallback, useEffect, useState } from 'react';
import useViewOnly from '../auth/useViewOnly';
import { Box, IconButton, TextField } from '@mui/material';
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined';
import MoveToInboxOutlinedIcon from '@mui/icons-material/MoveToInboxOutlined';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import RecyclingIcon from '@mui/icons-material/Recycling';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import TuneIcon from '@mui/icons-material/Tune';
import CloseIcon from '@mui/icons-material/Close';
import AddIcon from '@mui/icons-material/Add';
import PageHeader from '../../components/PageHeader';
import AskField from '../../components/AskField';
import Loader from '../../components/Loader';
import TopPager from '../../components/TopPager';
import { useBackTrail } from '../../utils/pageBack';
import { notifyError } from '../../utils/feedbackBus';
import { getSizedFileUrl } from '../../helper';
import { RequestTabs, requestsKind, startRequestsAt } from './requestKinds';
import { secondLifeApi, STAGE, HOUSE_TURN, DONE, takeSecondLifeItem, openSecondLifeItem } from './secondLifeApi';
import {
  ActionBar, Badge, Card, CardHead, Col, Figure, Figures, FocusLine, FormDialog, Grid2, KV, Link, Outlined, PieceCell, Pills, Primary, Steps, Table, Tell, Words, day, euro, when, useFitList, useShrinkRows
} from '../rental/rentalUi';

// Service requests (design A38, A70 – A75, 2026-12-21): consumers' repair,
// resale and recycling requests for their own pieces. Staff take the pieces
// in with the app; here the house quotes repairs, makes final offers, gives
// pieces back and declines. Older requests sent from a product page were
// moved into this flow on 2026-12-21 (backup on the host, db-backups/).

const DONE_STAGES = DONE.join(',');
const isoDay = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const handIn = (r) => (r.handIn?.how === 'post' ? 'By post' : r.handIn?.how === 'courier' ? 'Courier' : [r.handIn?.place, r.handIn?.day ? day(r.handIn.day, false) : ''].filter(Boolean).join(', ') || '–');

function RequestView({ token, rkey, onChanged, onOpenPage }) {
  const viewOnly = useViewOnly();
  const [d, setD] = useState(null);
  const [dlg, setDlg] = useState('');
  const [quote, setQuote] = useState({ items: [{ text: '', price: '' }], readyBy: isoDay(Date.now() + 10 * 864e5) });
  const [offer, setOffer] = useState({ grade: 'Very good', flaws: [], flaw: '' });
  const [work, setWork] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  // Every row as high as the window allows, measured after each render
  // until the page has no scroll bar (client 2026-12-24).
  const [fitRef, rowH] = useShrinkRows(d ? 16 : 0, 44, 26);
  const load = useCallback(async () => {
    const res = await secondLifeApi.request(token, rkey);
    if (res.ok) {
      setD(res.data);
      const r = res.data.request;
      if (r.offer?.grade && r.offer.grade !== 'Worn') setOffer((o) => ({ ...o, grade: r.intake?.condition && r.intake.condition !== 'Worn' && res.data.grades.some((g) => g.grade === r.intake.condition) ? r.intake.condition : r.offer.grade }));
      if (r.quote?.items?.length) setWork(r.quote.items.map((i) => i.text).join(', '));
    } else notifyError(res.message);
  }, [token, rkey]);
  useLive(() => load());
  useEffect(() => { load(); }, [load]);
  if (!d) return <Loader label="Loading the request…" />;
  const r = d.request;
  const st = r.stage;
  const act = async (body, after) => {
    setBusy(true);
    const res = await secondLifeApi.action(token, r.ref, body);
    setBusy(false);
    if (!res.ok) { notifyError(res.message); return; }
    await load();
    setDlg(after || '');
    onChanged?.();
  };
  const g = (d.grades || []).find((x) => x.grade === offer.grade);
  const minus = offer.flaws.length * (d.flawDeduction ?? 100);
  const total = quote.items.reduce((n, i) => n + (Number(i.price) || 0), 0);
  // The consumer declined the repair quote: the piece goes back as it
  // was, with no repair step and nothing left to decline (client 2026-12-24).
  const noRepair = r.kind === 'repair' && r.quote?.answer === 'declined';
  const canDecline = !viewOnly && d.canWrite && !DONE.includes(st) && !noRepair;
  const actions = (
    <ActionBar>
      {canDecline && <Outlined onClick={() => setDlg('decline')}>Decline</Outlined>}
      {!viewOnly && r.kind === 'repair' && st === 'received' && <Primary disabled={busy} onClick={() => act({ action: 'send_atelier' }, 'sent')}>Send to the atelier</Primary>}
      {!viewOnly && r.kind === 'repair' && ['received', 'at_atelier'].includes(st) && <Primary onClick={() => setDlg('quote')}>Send a quote</Primary>}
      {!viewOnly && r.kind === 'repair' && st === 'in_repair' && <Primary onClick={() => setDlg('done')}>Repair done</Primary>}
      {!viewOnly && r.kind === 'resell' && ['requested', 'received'].includes(st) && <Primary onClick={() => setDlg('offer')}>Make the final offer</Primary>}
      {!viewOnly && r.kind === 'resell' && ['returning', 'offer_sent'].includes(st) && <Outlined onClick={() => setDlg('giveBack')}>Give the piece back</Outlined>}
      {!viewOnly && r.kind === 'resell' && st === 'paid' && d.piece && <Primary onClick={() => { openSecondLifeItem('preOwned', d.piece.code); onOpenPage('preOwned'); }}>List as pre-owned</Primary>}
      {r.kind === 'recycle' && d.bag && <Outlined onClick={() => { openSecondLifeItem('recycling', d.bag.ref); onOpenPage('recycling'); }}>{`Bag ${d.bag.ref}`}</Outlined>}
    </ActionBar>
  );
  const flow = r.kind === 'repair' ? ['requested', 'received', 'at_atelier', 'quote_sent', ...(noRepair ? [] : ['in_repair']), 'ready', 'collected']
    : r.kind === 'resell' ? ['requested', 'received', 'offer_sent', 'paid'] : ['requested', 'in_bag', 'sent', 'recycled'];
  const at = flow.indexOf(st);
  // A short window (1280x720): lower rows, one line per step, so the page
  // fits without a scroll bar (client 2026-12-23).
  const photoH = Math.min(180, Math.round(rowH * 4));
  // Rows at their lowest (a 1280x720 window): closer cards too.
  const short = rowH <= 30;
  const cp = short ? { p: '12px 22px' } : undefined;
  const cg = short ? '12px' : '18px';
  const steps = at < 0
    ? (r.history || []).slice().reverse().map((h, i) => [h.note || STAGE[h.stage] || '', `${when(h.at)}, ${h.by}`, i === 0 ? 'now' : 'done'])
    : flow.map((x, i) => {
      const h = (r.history || []).filter((y) => y.stage === x).pop();
      return [noRepair && x === 'quote_sent' ? 'Quote declined' : STAGE[x], h ? `${when(h.at)}${h.by ? `, ${h.by}` : ''}` : '', i < at || (i === at && DONE.includes(st)) ? 'done' : i === at ? 'now' : 'next'];
    });
  const photos = [...(r.problem?.photos || []), ...(r.intake?.photos || [])];
  return (
    <>
      <PageHeader title={`${r.ref}, ${r.contact?.name || 'Consumer'}`} />
      {/* The piece, its quote or offer and the request on the left; the
          history and the buttons on the right (client 2026-12-24). */}
      <Box ref={fitRef}><Grid2 sx={{ alignItems: 'stretch' }}>
        <Col gap={cg}>
          <Card sx={cp}>
            <CardHead title={r.productName} right={<Badge strong={HOUSE_TURN.includes(st)}>{STAGE[st] || st}</Badge>} />
            <Box sx={{ display: 'flex', gap: 2.5, mt: 1, alignItems: 'flex-start' }}>
              {r.image && <Box component="img" alt="" src={getSizedFileUrl(r.image, 360)} sx={{ width: Math.round(photoH * 0.83), height: photoH, borderRadius: '16px', objectFit: 'contain', bgcolor: '#f5f3ef', flex: 'none' }} />}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <KV rowH={rowH} rows={[
                  ['Piece', `${r.code || '–'}${r.size ? ` · ${r.size}` : ''}`],
                  ['Shop price new', euro(d.retail)],
                  ['Owner', d.piece?.owner?.name || r.contact?.name],
                  ['Earlier requests', d.earlier ? String(d.earlier) : 'None'],
                  d.materials?.length ? ['Materials', d.materials.slice(0, 2).join(', ')] : null,
                ]} />
              </Box>
            </Box>
          </Card>
          {r.kind === 'repair' && r.quote?.total > 0 && (
            <Card sx={cp}>
              <CardHead title="Quote" right={<Badge strong={!r.quote.answer}>{r.quote.answer === 'accepted' ? 'Accepted' : r.quote.answer === 'declined' ? 'Declined' : 'Consumer to reply'}</Badge>} />
              <KV rowH={rowH} rows={[...r.quote.items.map((i) => [i.text, euro(i.price)]), ['Total', euro(r.quote.total)], ['Ready by', day(r.quote.readyBy)], r.repair?.collectCode && st === 'ready' ? ['Collection code', r.repair.collectCode] : null]} />
            </Card>
          )}
          {r.kind === 'resell' && (
            <Card sx={cp}>
              <CardHead title={r.offer?.final ? 'Final offer' : 'Estimated offer'} right={r.offer?.payout ? <Badge>{r.offer.payout === 'credit' ? 'Store credit' : 'Money'}</Badge> : null} />
              <KV rowH={rowH} rows={[
                ['Consumer says', r.offer?.grade || r.problem?.kind || '–'],
                ['Estimate', `${euro(r.offer?.estimate)} credit, ${euro(r.offer?.estimateMoney)} money`],
                ...(r.offer?.flaws || []).map((f) => [f.text, `− ${euro(f.amount)}`]),
                r.offer?.final ? ['Final offer', `${euro(r.offer.final)} credit, ${euro(r.offer.finalMoney)} money`] : null,
                r.offer?.paid ? ['Paid', `${euro(r.offer.paid)}, ${day(r.offer.paidAt)}`] : null,
              ]} />
            </Card>
          )}
          {r.kind === 'recycle' && (
            <Card sx={cp}>
              <CardHead title="Recycling" />
              <KV rowH={rowH} rows={[['Bag', r.recycle?.bag || 'Not yet'], ['Weight', r.recycle?.weight ? `${r.recycle.weight} kg` : '–'], ['Voucher', r.recycle?.voucher ? `${euro(r.recycle.voucherAmount)}, ${r.recycle.voucher}` : 'When handed in'], ['Materials', (r.recycle?.materials || []).slice(0, 2).join(', ') || '–']]} />
            </Card>
          )}
          <Card sx={cp}>
            <CardHead title="Request" />
            <KV rowH={rowH} rows={[
              ['Consumer', r.contact?.name || 'Name not given'],
              ['Sent', when(r.createdAt)],
              ['Hand-in', handIn(r)],
              r.intake?.at ? ['Taken in', `${when(r.intake.at)}, ${r.intake.by}`] : null,
              r.intake?.condition ? ['Condition at hand-in', r.intake.condition] : null,
              r.repair?.atelier ? ['Atelier', `${r.repair.atelier}${r.repair.bag ? `, ${r.repair.bag}` : ''}`] : null,
            ]} />
            {(r.problem?.text || r.message) && <Words sx={{ mt: 1.5 }}>{`“${r.problem?.text || r.message}”`}</Words>}
            {photos.length > 0 && (
              <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
                {photos.slice(0, 6).map((p) => <Box key={p} component="img" alt="Photo" src={getSizedFileUrl(p, 160)} sx={{ width: 72, height: 72, borderRadius: '12px', objectFit: 'cover' }} />)}
              </Box>
            )}
          </Card>
        </Col>
        <Col gap={cg}>
          <Card sx={cp}>
            <CardHead title="History" />
            <Steps items={steps} line rowH={rowH} />
          </Card>
          {actions}
        </Col>
      </Grid2></Box>

      <FormDialog open={dlg === 'quote'} title={`Quote for ${r.contact?.name || 'the consumer'}`} onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary disabled={busy || !quote.items.some((i) => i.text.trim() && i.price !== '')} onClick={() => act({ action: 'quote', items: quote.items.filter((i) => i.text.trim()).map((i) => ({ text: i.text.trim(), price: Number(i.price) || 0 })), readyBy: new Date(quote.readyBy).toISOString() }, 'quoteSent')}>{`Send the quote, ${euro(total)}`}</Primary></>}>
        <Words>{`${r.productName}: ${r.problem?.kind ? `${r.problem.kind}. ` : ''}${r.problem?.text || ''}`}</Words>
        {quote.items.map((it, i) => (
          <Box key={i} sx={{ display: 'grid', gridTemplateColumns: '1fr 120px 40px', gap: 1.5, alignItems: 'center' }}>
            <TextField label="Work" value={it.text} onChange={(e) => setQuote({ ...quote, items: quote.items.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })} placeholder="New zip, hand-sewn" />
            <TextField label="Price, incl. VAT" value={it.price} onChange={(e) => setQuote({ ...quote, items: quote.items.map((x, j) => (j === i ? { ...x, price: e.target.value.replace(/[^\d]/g, '') } : x)) })} InputProps={{ startAdornment: '€' }} />
            {quote.items.length > 1 ? <IconButton aria-label="Remove" onClick={() => setQuote({ ...quote, items: quote.items.filter((_, j) => j !== i) })}><CloseIcon /></IconButton> : <span />}
          </Box>
        ))}
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <Outlined startIcon={<AddIcon />} onClick={() => setQuote({ ...quote, items: [...quote.items, { text: '', price: '' }] })}>Add a line</Outlined>
          <TextField type="date" label="Ready by" InputLabelProps={{ shrink: true }} value={quote.readyBy} onChange={(e) => setQuote({ ...quote, readyBy: e.target.value })} sx={{ ml: 'auto' }} />
        </Box>
        {/* EU repair information: price incl. VAT, time, 30 days valid. */}
        <Words>The consumer sees the price including VAT, the ready-by date, and that the quote is valid for 30 days. Nothing is repaired before they accept it.</Words>
      </FormDialog>
      <Tell open={dlg === 'quoteSent'} title="Quote sent" onClose={() => setDlg('')} text={`${r.contact?.name || 'The consumer'} accepts or declines it in the app.`} buttons={[['OK', () => setDlg('')]]} />
      <Tell open={dlg === 'sent'} title="Sent to the atelier" onClose={() => setDlg('')} text="Send the quote once the atelier has looked at the piece." buttons={[['OK', () => setDlg('')]]} />

      <FormDialog open={dlg === 'done'} title="Repair done" onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary disabled={busy} onClick={() => act({ action: 'repair_done', work }, 'ready')}>Ready to collect</Primary></>}>
        <TextField label="What was done" multiline minRows={2} value={work} onChange={(e) => setWork(e.target.value)} />
        <Words>It goes into the piece’s passport. The consumer gets the collection code.</Words>
      </FormDialog>
      <Tell open={dlg === 'ready'} title="Ready to collect" onClose={() => setDlg('')} text={`${r.contact?.name || 'The consumer'} gets a message with the collection code.`} buttons={[['OK', () => setDlg('')]]} />

      <FormDialog open={dlg === 'offer'} title="Final offer" width={640} onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary disabled={busy} onClick={() => act({ action: 'offer', grade: offer.grade, flaws: offer.flaws }, 'offerSent')}>Send the offer</Primary></>}>
        <Pills value={offer.grade} onChange={(grade) => setOffer({ ...offer, grade })} items={(d.grades || []).map((x) => [x.grade, x.grade])} />
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <TextField label="Mark a flaw" value={offer.flaw} onChange={(e) => setOffer({ ...offer, flaw: e.target.value })} placeholder="Small mark on the lining" sx={{ flex: 1 }} />
          <Outlined disabled={offer.flaw.trim().length < 3} onClick={() => setOffer({ ...offer, flaws: [...offer.flaws, offer.flaw.trim()], flaw: '' })}>Add</Outlined>
        </Box>
        <KV rows={[
          ['Shop price new', euro(d.retail)],
          ...offer.flaws.map((f, i) => [<Link key={f} onClick={() => setOffer({ ...offer, flaws: offer.flaws.filter((_, j) => j !== i) })}>{`${f} (remove)`}</Link>, `− ${euro(d.flawDeduction ?? 100)}`]),
          ['As store credit', euro(Math.max(0, (g?.credit || 0) - minus))],
          ['As money', euro(Math.max(0, (g?.money || 0) - minus))],
        ]} />
      </FormDialog>
      <Tell open={dlg === 'offerSent'} title="Final offer sent" onClose={() => setDlg('')} text={`${r.contact?.name || 'The consumer'} accepts it in the app, or asks for the piece back.`} buttons={[['OK', () => setDlg('')]]} />
      <Tell open={dlg === 'giveBack'} title="Give the piece back?" onClose={() => setDlg('')} text={`${r.contact?.name || 'The consumer'} collects ${r.productName} free of charge.`} buttons={[['Give it back', () => act({ action: 'give_back' }, '')], ['Cancel', () => setDlg(''), true]]} />

      <FormDialog open={dlg === 'decline'} title="Decline the request" onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary disabled={busy || reason.trim().length < 5} onClick={() => act({ action: 'decline', reason: reason.trim() }, '')}>Decline</Primary></>}>
        <TextField label="Why? The consumer reads this" multiline minRows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="We can no longer repair this leather." />
      </FormDialog>
    </>
  );
}

export default function SecondLifeRequestsPage({ token, showCompany, onOpenPage, onOpenProducts }) {
  // The tab last seen here, so Back from Rent returns to it.
  const [kind, setKind] = useState(requestsKind);
  useEffect(() => { startRequestsAt(kind); }, [kind]);
  useBackTrail(kind, setKind);
  const [seg, setSeg] = useState('todo');
  useBackTrail(seg, setSeg);
  const [sel, setSel] = useState(() => takeSecondLifeItem('requests'));
  useBackTrail(sel, setSel);
  const [q, setQ] = useState('');
  // focus: a figure clicked, the table lists just what it counts (client
  // 2026-12-24: "In the open bag 0" opened a page full of bags); [stages, label].
  const [focus, setFocus] = useState(null);
  useEffect(() => { setFocus(null); }, [kind, seg]);
  const [data, setData] = useState(null);
  const [summary, setSummary] = useState(null);
  const fitList = useFitList();
  const load = useCallback(async () => {
    const [res, sum] = await Promise.all([
      secondLifeApi.requests(token, { kind, ...(focus ? { stage: focus[0].join(',') } : seg === 'todo' ? { open: true } : { stage: DONE_STAGES }), q: q || undefined, limit: 100 }),
      secondLifeApi.summary(token),
    ]);
    if (res.ok) setData(res.data); else notifyError(res.message);
    if (sum.ok) setSummary(sum.data);
  }, [token, kind, seg, q, focus]);
  useLive(() => load());
  useEffect(() => { setData(null); fitList.reset(); load(); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  if (sel) return <RequestView token={token} rkey={sel} onChanged={load} onOpenPage={onOpenPage} />;

  const c = data?.counts?.[kind] || {};
  const n = (...st) => st.reduce((s, x) => s + (c[x] || 0), 0);
  // Each figure: [icon, label, value, line, stages it counts].
  const figures = kind === 'repair' ? [
    [MoveToInboxOutlinedIcon, 'To hand in', n('requested'), 'Not handed in yet', ['requested']],
    [ReceiptLongOutlinedIcon, 'To quote', n('received', 'at_atelier'), 'Waiting for a quote', ['received', 'at_atelier']],
    [ScheduleIcon, 'Quote sent', n('quote_sent'), 'Consumer to reply', ['quote_sent']],
    [BuildOutlinedIcon, 'In repair', n('in_repair', 'ready'), `${n('ready')} ready to collect`, ['in_repair', 'ready']],
  ] : kind === 'resell' ? [
    [MoveToInboxOutlinedIcon, 'To hand in', n('requested'), 'Not handed in yet', ['requested']],
    [ReceiptLongOutlinedIcon, 'To check and offer', n('received'), 'Handed in', ['received']],
    [ScheduleIcon, 'Final offer', n('offer_sent', 'returning'), `${n('returning')} to give back`, ['offer_sent', 'returning']],
    // Resale inventory's "To list" tab shows exactly these pieces.
    [LocalOfferOutlinedIcon, 'To list for resale', summary?.preOwned?.toList || 0, `${summary?.preOwned?.listed || 0} listed`, () => onOpenPage('preOwned')],
  ] : [
    [MoveToInboxOutlinedIcon, 'To hand in', n('requested'), 'Boutique or post', ['requested']],
    // The pieces handed in and waiting in a bag (client 2026-12-24: the
    // card said 0 and opened every bag); the open bag's fill on the line.
    [RecyclingIcon, 'In the open bag', n('received'), summary?.bag ? `${summary.bag.ref}: ${summary.bag.pieces} of ${summary.bag.capacity}, ${summary.bag.kg} kg` : 'No open bag', ['received']],
    [ScheduleIcon, 'Sent to recycle', n('sent'), summary?.bag?.partner || 'Recycling partner', ['sent']],
    [CheckCircleOutlineIcon, 'Recycled', n('recycled'), 'With a certificate', ['recycled']],
  ];
  const items = data?.items || [];
  const actions = (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
      <AskField value={q} onChange={setQ} placeholder="Request, piece, consumer" ariaLabel="Find a request" canNavigate={false} size="small" fitPlaceholder sx={{ '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }} />
    </Box>
  );
  const more = [
    { label: 'Settings for repair, buy back and recycling', icon: TuneIcon, onClick: () => onOpenPage('secondLifeSettings') },
  ];
  return (
    <>
      <PageHeader title="Requests" actions={actions} moreActions={more} />
      {/* Rent is its own page behind the same tabs (client 2026-12-31). */}
      <RequestTabs token={token} value={kind} onChange={(k) => { if (k === 'rent') { onOpenPage('rentals'); return; } setKind(k); setSeg('todo'); }} />
      <Col gap="18px">
        <Figures>{figures.map(([Icon, label, value, sub, what]) => {
          const on = Array.isArray(what) && focus?.[1] === label;
          const onClick = typeof what === 'function' ? (value ? what : undefined) : value ? () => setFocus(on ? null : [what, label]) : undefined;
          return <Figure key={label} Icon={Icon} label={label} value={value} sub={sub} onClick={onClick} on={on} />;
        })}</Figures>
        <FocusLine label={focus?.[1]} onClear={() => setFocus(null)} />
        {/* To do / Completed and the count on one line (client 2026-12-24). */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Pills value={seg} onChange={setSeg} items={[['todo', 'To do'], ['done', 'Completed']]} />
          {data && <TopPager page={fitList.page} pageSize={fitList.per} total={items.length} onChange={fitList.setPage} noun="requests" sx={{ mb: 0, ml: 'auto' }} />}
        </Box>
        {!data ? <Loader label="Loading requests…" /> : (
          <>
            <Table bodyRef={fitList.ref} rowH={62} columns={showCompany ? [['Request', 10], ['Consumer', 15], ['Piece', 26], ['Hand-in', 17], ['Updated', 9], ['Status', 17], ['Company', 17]] : [['Request', 11], ['Consumer', 17], ['Piece', 30], ['Hand-in', 18], ['Updated', 12], ['Status', 16]]}
              rows={fitList.slice(items).map((r) => ({
                key: r._id, onClick: () => setSel(r.ref),
                cells: [<Link onClick={() => setSel(r.ref)}>{r.ref}</Link>, r.contact?.name || 'Name not given', <PieceCell unit={{ ...r, code: r.productName || r.code }} />, handIn(r), day(r.updatedAt, false), <Badge strong={HOUSE_TURN.includes(r.stage)}>{STAGE[r.stage] || r.stage}</Badge>].concat(showCompany ? [r.house || '–'] : []),
              }))}
              empty={seg === 'todo' ? 'Nothing to do now.' : 'No completed requests yet.'} />
          </>
        )}
      </Col>
    </>
  );
}

