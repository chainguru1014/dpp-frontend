import React, { useEffect, useState } from 'react';
import { Box, MenuItem, TextField } from '@mui/material';
import PageHeader from '../../components/PageHeader';
import Loader from '../../components/Loader';
import { notifyError } from '../../utils/feedbackBus';
import { rentalApi } from './rentalApi';
import { Card, CardHead, Choices, Col, Grid2, Primary, Table, Tell, LINE } from './rentalUi';

// Rental settings (design A33): prices per piece, cleaning partners, rules,
// fees and which messages the house receives.
export default function RentalSettingsPage({ token }) {
  const [s, setS] = useState(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { rentalApi.settings(token).then((r) => { if (r.ok) setS(r.data); else notifyError(r.message); }); }, [token]);
  if (!s) return <><PageHeader title="Rental settings" /><Loader label="Loading the settings…" /></>;
  const canWrite = !!s.canWrite;
  const save = async () => {
    const res = await rentalApi.saveSettings(token, { prices: s.prices, partners: s.partners, fees: s.fees, rules: s.rules, messages: s.messages, places: s.places });
    if (!res.ok) { notifyError(res.message); return; }
    setSaved(true);
  };
  const setPrice = (i, k, v) => setS({ ...s, prices: s.prices.map((p, j) => (j === i ? { ...p, [k]: Number(String(v).replace(/[^\d]/g, '')) || 0 } : p)) });
  const num = (v) => Number(String(v).replace(/[^\d]/g, '')) || 0;
  const cell = (i, k) => <TextField size="small" value={s.prices[i][k]} disabled={!canWrite} onChange={(e) => setPrice(i, k, e.target.value)} InputProps={{ startAdornment: '€' }} sx={{ width: '100%', maxWidth: 100, '& .MuiOutlinedInput-root': { height: 38, minHeight: 38 } }} />;
  const cleaners = (s.partners || []).filter((p) => p.kind === 'cleaning');
  const ruleKeys = [['cleanEvery', 'Clean every piece after every rental', 'It cannot be rented before'], ['photos', 'Photos at handover and return', 'Front, back and label'], ['retireAfter30', 'Retire a piece after 30 rentals', 'Or sell it as pre-owned']];
  const msgKeys = [['dayBefore', '1 day before the end of a rental'], ['late', 'When a return is late'], ['notBack', 'When a piece is not back from the cleaner'], ['extend', 'When a consumer asks to extend'], ['buy', 'When a consumer wants to buy the piece'], ['fewFree', 'When fewer than 2 pieces of a size are free']];
  const onKeys = (obj, keys) => keys.filter(([k]) => obj?.[k]).map(([k]) => k);
  const setKeys = (field, keys) => (list) => setS({ ...s, [field]: Object.fromEntries(keys.map(([k]) => [k, list.includes(k)])) });
  return (
    <>
      <PageHeader title="Rental settings" actions={canWrite ? <Primary onClick={save}>Save</Primary> : null} />
      <Grid2 cols="1fr 1fr">
        <Col>
          <Card>
            <CardHead title="Price per piece" />
            <Box sx={{ mt: 0.75 }}>
              <Table nested rowH={52} columns={[['Piece', 40], ['4 days', 20], ['8 days', 20], ['Deposit', 20]]}
                rows={(s.prices || []).map((p, i) => ({ key: p.product_id, cells: [p.name, cell(i, 'p4'), cell(i, 'p8'), cell(i, 'deposit')] }))} />
            </Box>
          </Card>
          <Card>
            <CardHead title="Cleaning and care" />
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.75, my: 1.25 }}>
              {cleaners.slice(0, 2).map((p, i) => (
                <TextField key={i} select label={`Cleaning partner, ${p.city}`} value={p.name} disabled={!canWrite} onChange={() => {}}>
                  <MenuItem value={p.name}>{p.name}</MenuItem>
                </TextField>
              ))}
            </Box>
            <Choices multi rowH={58} value={onKeys(s.rules, ruleKeys)} onChange={canWrite ? setKeys('rules', ruleKeys) : () => {}} items={ruleKeys} />
          </Card>
        </Col>
        <Col>
          <Card>
            <CardHead title="Fees" />
            <Box sx={{ mx: '-22px', mt: 0.75 }}>
              {[['late', 'Late return, a day'], ['stain', 'Stain treatment'], ['courier', 'Courier, each way'], ['cleaning', 'Cleaning cost a piece']].map(([k, label], i) => (
                <Box key={k} sx={{ minHeight: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: '22px', fontSize: 16, borderTop: i ? `1px solid ${LINE}` : 0 }}>
                  <span>{label}</span>
                  <TextField size="small" value={s.fees?.[k] ?? 0} disabled={!canWrite} onChange={(e) => setS({ ...s, fees: { ...s.fees, [k]: num(e.target.value) } })} InputProps={{ startAdornment: '€' }} sx={{ width: 110, '& .MuiOutlinedInput-root': { height: 38, minHeight: 38 } }} />
                </Box>
              ))}
              <Box sx={{ minHeight: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: '22px', fontSize: 16, borderTop: `1px solid ${LINE}`, color: '#5f6b7a' }}><span>Small marks from wearing</span><span>Free</span></Box>
            </Box>
          </Card>
          <Card>
            <CardHead title="Messages" />
            <Box sx={{ mt: 1.25 }}><Choices multi rowH={50} value={onKeys(s.messages, msgKeys)} onChange={canWrite ? setKeys('messages', msgKeys) : () => {}} items={msgKeys} /></Box>
          </Card>
        </Col>
      </Grid2>
      <Tell open={saved} title="Settings saved" onClose={() => setSaved(false)} text="They apply to new rentals. Rentals that have started keep their terms." buttons={[['OK', () => setSaved(false)]]} />
    </>
  );
}
