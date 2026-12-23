import React, { useEffect, useState } from 'react';
import { Box, TextField } from '@mui/material';
import PageHeader from '../../components/PageHeader';
import Loader from '../../components/Loader';
import { notifyError } from '../../utils/feedbackBus';
import { secondLifeApi } from './secondLifeApi';
import { Card, CardHead, Choices, Col, Grid2, LINE, MUTED, Primary, Table, Tell } from '../rental/rentalUi';

// Second life settings (design A79): repair, resale prices by grade,
// recycling vouchers and partner, and which messages consumers get.
const num = (v) => Number(String(v).replace(/[^\d.]/g, '')) || 0;
const small = { '& .MuiOutlinedInput-root': { height: 38, minHeight: 38 } };

export default function SecondLifeSettingsPage({ token }) {
  const [s, setS] = useState(null);
  const [canWrite, setCanWrite] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    secondLifeApi.settings(token).then((r) => {
      if (r.ok) { setS(r.data.secondLife); setCanWrite(!!r.data.canWrite); } else notifyError(r.message);
    });
  }, [token]);
  if (!s) return <><PageHeader title="Second life settings" /><Loader label="Loading the settings…" /></>;
  const set = (part, key, value) => setS({ ...s, [part]: { ...s[part], [key]: value } });
  const setGrade = (i, key, value) => set('resale', 'grades', s.resale.grades.map((g, j) => (j === i ? { ...g, [key]: num(value) } : g)));
  const save = async () => {
    const res = await secondLifeApi.saveSettings(token, { secondLife: s });
    if (!res.ok) { notifyError(res.message); return; }
    setS(res.data.secondLife);
    setSaved(true);
  };
  const row = (label, field) => (
    <Box sx={{ minHeight: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, px: '22px', fontSize: 16, borderTop: `1px solid ${LINE}` }}>
      <span>{label}</span>{field}
    </Box>
  );
  const on = (obj, keys) => keys.filter(([k]) => obj?.[k]).map(([k]) => k);
  const msgKeys = [['quote', 'When a repair quote is ready'], ['offer', 'When the final buy-back offer is ready'], ['ready', 'When a repaired piece is ready to collect'], ['voucher', 'When a recycling voucher is given']];
  const serviceKeys = [['repair', 'Repair'], ['resale', 'Buy back'], ['recycle', 'Recycle']];
  return (
    <>
      <PageHeader title="Second life settings" actions={canWrite ? <Primary onClick={save}>Save</Primary> : null} />
      <Grid2 cols="1fr 1fr">
        <Col>
          <Card>
            <CardHead title="Buy back: what the company pays" />
            <Box sx={{ mt: 0.75 }}>
              <Table nested rowH={52} columns={[['Condition', 34], ['Store credit', 22], ['Money', 22], ['Pre-owned', 22]]}
                rows={(s.resale?.grades || []).map((g, i) => ({ key: g.name, cells: [g.name, ...['credit', 'money', 'listing'].map((k) => <TextField key={k} size="small" value={g[k]} disabled={!canWrite} onChange={(e) => setGrade(i, k, e.target.value)} InputProps={{ endAdornment: '%' }} sx={{ width: '100%', maxWidth: 96, ...small }} />)] }))} />
            </Box>
            <Box sx={{ mx: '-22px', mt: 1.5 }}>
              {row('Each flaw takes off', <TextField size="small" value={s.resale?.flawDeduction ?? 100} disabled={!canWrite} onChange={(e) => set('resale', 'flawDeduction', num(e.target.value))} InputProps={{ startAdornment: '€' }} sx={{ width: 110, ...small }} />)}
            </Box>
            <Box component="p" sx={{ fontSize: 14, color: MUTED, m: '12px 0 0' }}>Percentages of the shop price new. Worn pieces are not bought back: the consumer is offered recycling instead.</Box>
          </Card>
          <Card>
            <CardHead title="Services offered" />
            <Box sx={{ mt: 1.25 }}>
              <Choices multi rowH={50} value={serviceKeys.filter(([k]) => s[k]?.enabled !== false).map(([k]) => k)} items={serviceKeys}
                onChange={canWrite ? (list) => setS({ ...s, ...Object.fromEntries(serviceKeys.map(([k]) => [k, { ...s[k], enabled: list.includes(k) }])) }) : () => {}} />
            </Box>
          </Card>
        </Col>
        <Col>
          <Card>
            <CardHead title="Repair" />
            <Box sx={{ mx: '-22px', mt: 0.75 }}>
              {row('Atelier', <TextField size="small" value={s.repair?.atelier || ''} disabled={!canWrite} onChange={(e) => set('repair', 'atelier', e.target.value)} sx={{ width: 260, ...small }} />)}
              {row('Quote within, days', <TextField size="small" value={s.repair?.quoteWithinDays ?? 2} disabled={!canWrite} onChange={(e) => set('repair', 'quoteWithinDays', num(e.target.value))} sx={{ width: 110, ...small }} />)}
              {row('Repair takes, days', <TextField size="small" value={s.repair?.readyDays ?? 10} disabled={!canWrite} onChange={(e) => set('repair', 'readyDays', num(e.target.value))} sx={{ width: 110, ...small }} />)}
            </Box>
            <Box sx={{ mt: 1.25 }}><Choices multi rowH={50} value={s.repair?.courier ? ['courier'] : []} onChange={canWrite ? (l) => set('repair', 'courier', l.includes('courier')) : () => {}} items={[['courier', 'A courier can collect the piece']]} /></Box>
          </Card>
          <Card>
            <CardHead title="Recycle" />
            <Box sx={{ mx: '-22px', mt: 0.75 }}>
              {row('Voucher a piece', <TextField size="small" value={s.recycle?.voucher ?? 50} disabled={!canWrite} onChange={(e) => set('recycle', 'voucher', num(e.target.value))} InputProps={{ startAdornment: '€' }} sx={{ width: 110, ...small }} />)}
              {row('Vouchers a year, each consumer', <TextField size="small" value={s.recycle?.perYear ?? 3} disabled={!canWrite} onChange={(e) => set('recycle', 'perYear', num(e.target.value))} sx={{ width: 110, ...small }} />)}
              {row('Recycling partner', <TextField size="small" value={s.recycle?.partner || ''} disabled={!canWrite} onChange={(e) => set('recycle', 'partner', e.target.value)} sx={{ width: 260, ...small }} />)}
              {row('Pieces a bag', <TextField size="small" value={s.recycle?.bagSize ?? 25} disabled={!canWrite} onChange={(e) => set('recycle', 'bagSize', num(e.target.value))} sx={{ width: 110, ...small }} />)}
            </Box>
          </Card>
          <Card>
            <CardHead title="Messages to consumers" />
            <Box sx={{ mt: 1.25 }}><Choices multi rowH={50} value={on(s.messages, msgKeys)} onChange={canWrite ? (l) => setS({ ...s, messages: Object.fromEntries(msgKeys.map(([k]) => [k, l.includes(k)])) }) : () => {}} items={msgKeys} /></Box>
          </Card>
        </Col>
      </Grid2>
      <Tell open={saved} title="Settings saved" onClose={() => setSaved(false)} text="They apply to new requests. Offers and quotes already sent keep their amounts." buttons={[['OK', () => setSaved(false)]]} />
    </>
  );
}
