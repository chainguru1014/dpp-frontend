import useLive from '../../utils/useLive';
import React, { useCallback, useEffect, useState } from 'react';
import useViewOnly from '../auth/useViewOnly';
import { Box, MenuItem, TextField } from '@mui/material';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ScheduleIcon from '@mui/icons-material/Schedule';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import BarChartIcon from '@mui/icons-material/BarChart';
import AddIcon from '@mui/icons-material/Add';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import PageHeader, { BarTabs } from '../../components/PageHeader';
import AskField from '../../components/AskField';
import Loader from '../../components/Loader';
import TopPager from '../../components/TopPager';
import { useBackTrail } from '../../utils/pageBack';
import { notifyError } from '../../utils/feedbackBus';
import { rentalApi, openRentalItem, takeRentalItem } from './rentalApi';
import {
  ActionBar, Badge, Bars, Card, CardHead, Choices, Col, Figure, Figures, FormDialog, Grid2, KV, Link, Outlined, PieceCell,
  Pills, Primary, Table, Tell, Words, day, euro, when, pieces, useFitList
} from './rentalUi';

const DAY = 864e5;
const isoDay = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const batchStatus = (b) => (b.status === 'to_send' ? 'To send' : b.status === 'completed' ? 'Completed' : b.late ? 'Late' : b.notBack ? `${b.back} of ${b.total} back` : b.kind === 'repair' ? 'In repair' : b.back ? `${b.back} of ${b.total} back` : 'At the cleaner');
const csv = (rows) => rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');

function BatchView({ token, bkey, onOpenUnit, onChanged }) {
  const viewOnly = useViewOnly();
  const [b, setB] = useState(null);
  const [dlg, setDlg] = useState('');
  const [item, setItem] = useState(null);
  const [choice, setChoice] = useState('wait');
  const [backPage, setBackPage] = useState(1);
  const load = useCallback(async () => {
    const res = await rentalApi.batch(token, bkey);
    if (res.ok) setB(res.data); else notifyError(res.message);
  }, [token, bkey]);
  useLive(() => load());
  useEffect(() => { load(); }, [load]);
  if (!b) return <Loader label="Loading the batch…" />;
  const act = async (body, after) => {
    const res = await rentalApi.batchAction(token, b.ref, body);
    if (!res.ok) { notifyError(res.message); return; }
    setB(res.data); setDlg(after || ''); onChanged?.();
  };
  const notBack = b.items.filter((i) => i.result !== 'back');
  const back = b.items.filter((i) => i.result === 'back');
  const report = () => {
    const rows = [['Batch', 'Partner', 'Piece', 'Product', 'Size', 'Sent for', 'Result', 'Scanned'], ...b.items.map((i) => [b.ref, b.partner, i.code, i.productName, i.size, i.reason, i.result === 'back' ? 'Clean' : 'Not back', i.scannedAt ? when(i.scannedAt) : ''])];
    const url = URL.createObjectURL(new Blob([csv(rows)], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = `${b.ref}.csv`; a.click();
  };
  // The main button bottom right; Save the list at the top right of the
  // list, beside its count (client 2026-12-24).
  const actions = (
    <ActionBar>
      {!viewOnly && b.status === 'sent' && notBack.length > 0 && <Primary onClick={() => act({ action: 'scan_back', codes: notBack.filter((i) => i.result !== 'not_back' && !['repair', 'retire'].includes(i.decision)).map((i) => i.code) })}>Mark as back</Primary>}
    </ActionBar>
  );

  return (
    <>
      <PageHeader title={`${b.ref}, ${b.partner.split(',')[0]}`} />
      <Col gap="18px">
        <Figures>
          <Figure Icon={CheckCircleOutlineIcon} label="Back" value={back.length} sub="Clean and checked" />
          <Figure Icon={ErrorOutlineIcon} label="Not back" value={notBack.length} sub={notBack.length ? 'Please decide' : 'All back'} />
          <Figure Icon={PersonOutlineIcon} label={b.status === 'to_send' ? 'Pick-up' : 'Received by'} value={<span style={{ fontSize: 22 }}>{b.status === 'to_send' ? when(b.pickupAt).split(', ').pop() : (back[0]?.scannedBy || b.sentBy || '–')}</span>} sub={b.status === 'to_send' ? day(b.pickupAt) : 'RFID'} />
          <Figure Icon={ScheduleIcon} label={b.status === 'completed' ? 'Completed' : 'Back by'} value={<span style={{ fontSize: 22 }}>{day(b.status === 'completed' ? b.completedAt : b.backBy, false)}</span>} sub={b.from} />
        </Figures>
        {/* More room for the table, and a Next column wide enough for its
            button at every laptop size (client 2026-12-24: Decide was cut). */}
        <Grid2 cols="minmax(0, 8fr) minmax(0, 4fr)" sx={{ alignItems: 'stretch' }}>
          <Col>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 2, minHeight: 40 }}>
              {!notBack.length && back.length > 0 && <TopPager page={backPage} pageSize={4} total={back.length} onChange={setBackPage} noun="pieces" sx={{ mb: 0 }} />}
              <Outlined startIcon={<FileDownloadOutlinedIcon />} onClick={report}>Save the list</Outlined>
            </Box>
            {notBack.length > 0 && (
              <Table rowH={66} columns={[[b.status === 'to_send' ? 'To send' : 'Not back', 32], ['Sent for', 26], ['Cleaner says', 18], ['Next', 24]]}
                rows={notBack.map((i) => ({ key: i.code, cells: [<PieceCell unit={i} onClick={() => onOpenUnit(i.code)} />, i.reason, i.cleanerSays || '–', i.decision === 'repair' ? 'To the atelier' : i.decision === 'retire' ? 'Retired' : b.status === 'sent' && !viewOnly ? <Outlined size="small" sx={{ minWidth: 0, px: 2.5, whiteSpace: 'nowrap', maxWidth: '100%' }} onClick={() => { setItem(i); setChoice('wait'); setDlg('decide'); }}>Decide</Outlined> : '–'] }))} />
            )}
            {back.length > 0 && (
              <>
                {notBack.length > 0 && <TopPager page={backPage} pageSize={4} total={back.length} onChange={setBackPage} noun="pieces" sx={{ mb: 0 }} />}
                <Table rowH={70} columns={[['Back', 32], ['Sent for', 26], ['Result', 18], ['Scanned', 24]]}
                  rows={back.slice((Math.min(backPage, Math.ceil(back.length / 4)) - 1) * 4, Math.min(backPage, Math.ceil(back.length / 4)) * 4).map((i) => ({ key: i.code, cells: [<PieceCell unit={i} onClick={() => onOpenUnit(i.code)} />, i.reason, 'Clean', i.scannedAt ? when(i.scannedAt).replace(/^Today, /, '') : '–'] }))} />
              </>
            )}
          </Col>
          <Col>
          <Card>
            <CardHead title={b.kind === 'repair' ? 'Repair partner' : 'Cleaning partner'} />
            <Box sx={{ mt: 1 }}><KV rows={[['Partner', b.partner], ['Sent', b.sentAt ? `${day(b.sentAt)}, ${pieces(b.total)}` : 'Not yet'], ['Cost', `${euro(b.cost)}, ${euro(b.costEach)} a piece`], ['Note', b.note || '–']]} /></Box>
          </Card>
          {actions}
          </Col>
        </Grid2>
      </Col>
      <FormDialog open={dlg === 'decide'} title={`${item?.code} is not back`} onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary onClick={() => act(choice === 'wait' ? { action: 'not_back', code: item.code, reason: item.cleanerSays || 'Needs more time' } : { action: 'decide', code: item.code, choice }, 'saved')}>Save</Primary></>}>
        <KV rows={[['Sent', `${day(b.sentAt)}, ${b.ref}`], ['Cleaner says', item?.cleanerSays || '–']]} />
        <Choices value={choice} onChange={setChoice} rowH={54} items={[['wait', 'Wait 2 days', 'It comes in the next delivery'], ['repair', 'Send it to the atelier for repair', 'If the stain cannot be removed'], ['retire', 'Retire it', 'It can no longer be rented']]} />
      </FormDialog>
      <Tell open={dlg === 'saved'} title={choice === 'wait' ? `We wait for ${item?.code}` : choice === 'repair' ? `${item?.code} goes to the atelier` : `${item?.code} is retired`} onClose={() => setDlg('')}
        text={choice === 'wait' ? 'You receive a message when staff scan it at the boutique.' : choice === 'repair' ? 'It now shows as Repair in Rental inventory.' : 'It can no longer be rented. It now shows as Retired in Rental pieces.'} buttons={[['OK', () => setDlg('')]]} />
    </>
  );
}

export default function CleaningPage({ token, onOpenPage = () => {} }) {
  const viewOnly = useViewOnly();
  const [tab, setTab] = useState('todo');
  useBackTrail(tab, setTab);
  const [sel, setSel] = useState(() => takeRentalItem('cleaning'));
  useBackTrail(sel, setSel);
  const [data, setData] = useState(null);
  const [summary, setSummary] = useState(null);
  const fitList = useFitList();
  const [q, setQ] = useState('');
  const [dlg, setDlg] = useState('');
  const [form, setForm] = useState({ partner: '', from: 'Milano Boutique', pickup: isoDay(Date.now()), back: isoDay(Date.now() + 3 * DAY), which: 'all', note: '' });
  const [made, setMade] = useState(null);
  const [rep, setRep] = useState({ period: 'month', partner: 'all', as: 'csv' });
  const load = useCallback(async () => {
    const res = await rentalApi.batches(token, { tab: tab === 'done' ? 'done' : 'todo', limit: 200 });
    if (res.ok) setData(res.data); else notifyError(res.message);
  }, [token, tab]);
  useLive(() => load());
  useEffect(() => { setData(null); fitList.reset(); load(); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { rentalApi.summary(token).then((r) => { if (r.ok) setSummary(r.data); }); }, [token, data]);
  const openUnit = (code) => { openRentalItem('inventory', code); onOpenPage('rentalInventory'); };
  if (sel) return <BatchView token={token} bkey={sel} onOpenUnit={openUnit} onChanged={load} />;

  const items = (data?.items || []).filter((b) => !q || `${b.ref} ${b.partner} ${b.items.map((i) => i.code).join(' ')}`.toLowerCase().includes(q.toLowerCase()));
  // Each partner once: the Yometel admin sees every company's partners,
  // and the same cleaner can work for several houses.
  const partnersOnce = (data?.partners || []).filter((p, n, all) => all.findIndex((x) => x.name === p.name) === n);
  const u = summary?.units || {};
  const waiting = (data?.waiting || []).filter((w) => w.status === 'cleaning' && (!form.from || w.place === form.from));
  const create = async () => {
    const res = await rentalApi.createBatch(token, { kind: 'cleaning', partner: form.partner || data?.partners?.[0]?.name, from: form.from, pickupAt: form.pickup, backBy: form.back, note: form.note });
    if (!res.ok) { notifyError(res.message); return; }
    setMade(res.data); setDlg('made'); load();
  };
  const saveReport = async () => {
    const res = await rentalApi.batches(token, { tab: 'done', limit: 200 });
    const all = [...(res.ok ? res.data.items : []), ...(data?.items || [])].filter((b) => rep.partner === 'all' || b.partner === rep.partner);
    const rows = [['Batch', 'Partner', 'Kind', 'Sent', 'Back', 'Pieces', 'Cost'], ...all.map((b) => [b.ref, b.partner, b.kind, day(b.sentAt), day(b.completedAt), b.total, b.cost])];
    const url = URL.createObjectURL(new Blob([csv(rows)], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'care-report.csv'; a.click();
    setDlg('reportReady');
  };
  const actions = (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
      <AskField value={q} onChange={setQ} placeholder="Batch, piece" ariaLabel="Find a batch or piece" canNavigate={false} size="small" fitPlaceholder sx={{ '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }} />
      {!viewOnly && <Primary startIcon={<AddIcon />} onClick={() => { setForm((f) => ({ ...f, partner: f.partner || data?.partners?.find((p) => p.kind === 'cleaning')?.name || '' })); setDlg('new'); }}>New batch</Primary>}
    </Box>
  );
  const done = tab === 'done';
  return (
    <>
      <PageHeader title="Rental care" actions={actions} />
      <BarTabs dense value={tab} onChange={setTab} label="Rental care" tabs={[['todo', 'To do'], ['done', 'Completed']]} />
      {!data ? <Loader label="Loading batches…" /> : (
        <Col gap="18px">
          {!done ? (
            <Figures>
              <Figure Icon={AutoAwesomeOutlinedIcon} label="In cleaning" value={u.cleaning || 0} sub={`${(data.partners || []).filter((p) => p.kind === 'cleaning').length} cleaners`} />
              <Figure Icon={BuildOutlinedIcon} label="In repair" value={u.repair || 0} sub={(() => { const n = (data.partners || []).filter((p) => p.kind === 'repair').length; return n === 1 ? '1 atelier' : `${n} ateliers`; })()} />
              <Figure Icon={ErrorOutlineIcon} label="Not back" value={summary?.batches?.notBack || 0} sub={`${summary?.batches?.late || 0} late`} />
              <Figure Icon={ScheduleIcon} label="Waiting" value={(data.waiting || []).length} sub="For the next batch" onClick={() => setDlg('new')} />
            </Figures>
          ) : (
            <Figures>
              <Figure Icon={CheckCircleOutlineIcon} label="Batches completed" value={data.total} sub="All time" />
              <Figure Icon={AutoAwesomeOutlinedIcon} label="Pieces cleaned" value={items.filter((b) => b.kind === 'cleaning').reduce((n, b) => n + b.back, 0)} sub="Every return" />
              <Figure Icon={BuildOutlinedIcon} label="Pieces repaired" value={items.filter((b) => b.kind === 'repair').reduce((n, b) => n + b.back, 0)} sub="Seams, hooks, zips" />
              <Figure Icon={BarChartIcon} label="Cost a piece" value={euro(items[0]?.costEach || 19)} sub="Cleaning, on average" onClick={() => onOpenPage('rentalSettings')} />
            </Figures>
          )}
          {/* The table and, beside it, where the pieces are and how often they
              come back on time: the table gets the window's whole height
              (user, 2026-12-21: no page scroll on small laptops). */}
          {/* The count above both, so the table and the partners card start
              on one line and end on one line (client 2026-12-24: not balanced). */}
          <TopPager page={fitList.page} pageSize={fitList.per} total={items.length} onChange={fitList.setPage} noun="batches" sx={{ mb: '-6px' }} />
          <Grid2 cols={done ? '1fr' : 'minmax(0, 7fr) minmax(0, 4fr)'} sx={{ alignItems: 'stretch' }}>
            <Col>
            <Table bodyRef={fitList.ref} rowH={60} columns={[['Batch', 11], ['Partner', 27], ['Pieces', 10], ['Sent', 17], ['Back', 11], [done ? 'Cost' : 'Status', 24]]}
              rows={fitList.slice(items).map((b) => ({ key: b._id, onClick: () => setSel(b.ref), cells: [<Link onClick={() => setSel(b.ref)}>{b.ref}</Link>, b.partner, done ? `${b.back} of ${b.total}` : b.total, b.sentAt ? day(b.sentAt, false) : `Today, ${when(b.pickupAt).split(', ').pop()}`, day(done ? b.completedAt : b.backBy, false), done ? euro(b.cost) : <Badge strong={b.late || b.status === 'to_send' || b.notBack > 0}>{batchStatus(b)}</Badge>] }))}
              empty={done ? 'No completed batches yet.' : 'Nothing to clean or repair now.'} />
            </Col>
            {!done && (
              <Card sx={{ height: '100%' }}>
                <CardHead title="Cleaning partners" right={<Outlined startIcon={<FileDownloadOutlinedIcon />} onClick={() => setDlg('report')}>Care report</Outlined>} />
                {/* Each partner: pieces out and how often they come back on
                    time, as a bar, spread over the card's height. */}
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', py: 1 }}>
                  {partnersOnce.filter((p) => items.some((b) => b.partner === p.name)).map((p) => {
                    const mine = items.filter((b) => b.partner === p.name);
                    const out = mine.reduce((n, b) => n + b.total - b.back, 0);
                    const pct = Math.round((100 * mine.filter((b) => !b.late).length) / mine.length);
                    return <Bars key={p.name} items={[[p.name, pct, 100, `${pieces(out)} out, ${pct}% of batches on time`]]} />;
                  })}
                </Box>
              </Card>
            )}
          </Grid2>
        </Col>
      )}
      <FormDialog open={dlg === 'new'} title="New cleaning batch" onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary disabled={!waiting.length} onClick={create}>Send to staff</Primary></>}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField select label="Partner" value={form.partner} onChange={(e) => setForm({ ...form, partner: e.target.value })}>{(data?.partners || []).filter((p) => p.kind === 'cleaning').map((p) => <MenuItem key={p.name} value={p.name}>{p.name}</MenuItem>)}</TextField>
          <TextField type="date" label="Pick-up" InputLabelProps={{ shrink: true }} value={form.pickup} onChange={(e) => setForm({ ...form, pickup: e.target.value })} />
          <TextField type="date" label="Back by" InputLabelProps={{ shrink: true }} value={form.back} onChange={(e) => setForm({ ...form, back: e.target.value })} />
          <TextField select label="From" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })}>{(data?.places || ['Milano Boutique']).map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}</TextField>
        </Box>
        <Choices value={form.which} onChange={(which) => setForm({ ...form, which })} rowH={58} items={[['all', 'All pieces that are waiting', pieces(waiting.length)]]} />
        <TextField label="Note for the cleaner" multiline minRows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Silk lamé by hand only." />
      </FormDialog>
      <Tell open={dlg === 'made'} title={`${made?.ref} is ready`} onClose={() => setDlg('')} text={`Staff scan the ${pieces(made?.total || 0)} into the bag. ${made?.partner} can collect them.`} buttons={[['OK', () => setDlg('')]]} />
      <FormDialog open={dlg === 'report'} title="Care report" onClose={() => setDlg('')}
        actions={<><Outlined onClick={() => setDlg('')}>Cancel</Outlined><Primary onClick={saveReport}>Create the report</Primary></>}>
        <Words>It lists every batch with its partner, pieces and costs. It also fills the care part of each Digital Product Passport.</Words>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField select label="Period" value={rep.period} onChange={(e) => setRep({ ...rep, period: e.target.value })}><MenuItem value="month">This month</MenuItem><MenuItem value="all">Since the start</MenuItem></TextField>
          <TextField select label="Partner" value={rep.partner} onChange={(e) => setRep({ ...rep, partner: e.target.value })}><MenuItem value="all">All partners</MenuItem>{(data?.partners || []).map((p) => <MenuItem key={p.name} value={p.name}>{p.name}</MenuItem>)}</TextField>
        </Box>
        <Pills value={rep.as} onChange={(as) => setRep({ ...rep, as })} items={[['csv', 'CSV'], ['xls', 'Excel']]} />
      </FormDialog>
      <Tell open={dlg === 'reportReady'} title="The report is ready" onClose={() => setDlg('')} text="It is saved in your downloads." buttons={[['OK', () => setDlg('')]]} />
    </>
  );
}

