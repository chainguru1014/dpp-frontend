import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import qrcode from 'qrcode';
import { Box, Button, ButtonBase, Card, CircularProgress, FormControlLabel, Checkbox, InputAdornment, Link, TextField, Typography } from '@mui/material';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import DownloadIcon from '@mui/icons-material/Download';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { Backend_URL } from '../../helper';
import { notifyError, notifySuccess } from '../../utils/feedbackBus';
import { LINKEDIN_HINT, linkedinProblem, readAsDataUrl, whatsappProblem } from './contact';

const LIGHT = { fontWeight: 300 };
const Head = ({ title, children }) => (
  <Box>
    <Typography component="h2" sx={{ fontSize: 20, ...LIGHT, color: '#1c1c1e' }}>{title}</Typography>
    <Typography sx={{ fontSize: 14.5, ...LIGHT, color: '#5f6b7a' }}>{children}</Typography>
  </Box>
);
const FIELD = { '& .MuiOutlinedInput-root': { borderRadius: '14px', minHeight: 48 } };
const errText = (e, fallback) => e?.response?.data?.message || fallback;

/** LinkedIn and WhatsApp, both optional; links open in a new tab once saved. */
export function ContactLinksCard({ me, save, cardSx, pillSx }) {
  const [linkedin, setLinkedin] = useState(me.linkedin || '');
  const [whatsapp, setWhatsapp] = useState(me.whatsapp || '');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const lp = linkedinProblem(linkedin);
  const wp = whatsappProblem(whatsapp);
  const changed = linkedin.trim() !== (me.linkedin || '') || whatsapp.trim() !== (me.whatsapp || '');
  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    if (lp || wp) return;
    setBusy(true);
    try {
      const d = await save({ linkedin: linkedin.trim(), whatsapp: whatsapp.trim() });
      setLinkedin(d.linkedin || ''); setWhatsapp(d.whatsapp || ''); setTried(false);
      notifySuccess('Your contact links are saved.');
    } catch (err) {
      notifyError(errText(err, 'Your contact links could not be saved. Please try again.'));
    } finally { setBusy(false); }
  };
  const open = (href, text) => (
    <Link href={href} target="_blank" rel="noopener noreferrer" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: 14.5, ...LIGHT, wordBreak: 'break-all' }}>{text}<OpenInNewIcon sx={{ fontSize: 15 }} /></Link>
  );
  return (
    <Card component="form" noValidate onSubmit={submit} sx={{ ...cardSx, p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Head title="Contact links">Both are optional. Only the link is stored, never your job history. Clear a field to remove it.</Head>
      <Box>
        <TextField fullWidth size="small" label="LinkedIn URL (optional)" placeholder={LINKEDIN_HINT} value={linkedin} onChange={(e) => setLinkedin(e.target.value)} type="url" autoComplete="off"
          error={tried && !!lp} helperText={tried ? lp : ''} InputLabelProps={{ shrink: true }}
          InputProps={{ startAdornment: <InputAdornment position="start"><LinkedInIcon sx={{ color: '#1b4f72' }} /></InputAdornment> }} sx={FIELD} />
        {!!me.linkedin && open(me.linkedin, 'Open LinkedIn profile')}
      </Box>
      <Box>
        <TextField fullWidth size="small" label="WhatsApp (optional)" placeholder="+31612345678" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} type="tel" autoComplete="off"
          error={tried && !!wp} helperText={(tried && wp) || 'With the country code, for example +31612345678 or +819012345678.'} InputLabelProps={{ shrink: true }}
          InputProps={{ startAdornment: <InputAdornment position="start"><WhatsAppIcon sx={{ color: '#1b4f72' }} /></InputAdornment> }} sx={FIELD} />
        {!!me.whatsappUrl && open(me.whatsappUrl, 'Open WhatsApp chat')}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button type="submit" variant="contained" disabled={busy || !changed} startIcon={busy ? <CircularProgress size={18} sx={{ color: 'inherit' }} /> : null} sx={pillSx}>{busy ? 'Saving…' : 'Save contact links'}</Button>
      </Box>
    </Card>
  );
}

const MODES = [['', 'No card'], ['auto', 'Make it for me'], ['upload', 'Use my own file']];
// A QR code holds the whole card up to this size; a bigger one holds a link.
const QR_TEXT_LIMIT = 700;

/** Contact card (vCard): made from the profile or their own .vcf; optional. */
export function VcardCard({ me, save, reflect, cardSx, pillSx }) {
  const v = me.vcard || {};
  const [mode, setMode] = useState(v.mode || '');
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState(null); // { src, link }
  const fileInput = useRef(null);
  useEffect(() => { setMode(v.mode || ''); }, [v.mode]);

  const run = async (job, fallback) => {
    setBusy(true);
    try { return await job(); } catch (e) { notifyError(errText(e, fallback)); return null; } finally { setBusy(false); }
  };
  const FAIL = 'Your contact card could not be saved. Please try again.';
  const choose = (m) => {
    if (m === (v.mode || '')) { setMode(m); return; }
    if (m === 'upload' && !v.fileName) { setMode('upload'); return; }
    if (!m) { run(async () => { const r = await axios.delete(`${Backend_URL}auth/my-vcard`); reflect(r.data.data); notifySuccess('Your contact card is removed.'); }, FAIL); return; }
    run(() => save({ vcard: { mode: m, phone: !!v.phone, linkedin: !!v.linkedin } }), FAIL);
  };
  const include = (key, on) => run(() => save({ vcard: { mode: 'auto', phone: !!v.phone, linkedin: !!v.linkedin, [key]: on } }), FAIL);
  const upload = (file) => run(async () => {
    const r = await axios.post(`${Backend_URL}auth/my-vcard`, { file: await readAsDataUrl(file), fileName: file.name });
    reflect(r.data.data);
    notifySuccess('Your contact card is uploaded.');
  }, 'Your contact card could not be uploaded. Please try again.');
  const download = () => run(async () => {
    const r = await axios.get(`${Backend_URL}auth/my-vcard`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([r.data], { type: 'text/vcard' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = /filename="([^"]+)"/.exec(r.headers['content-disposition'] || '')?.[1] || `${(me.name || 'contact').trim().replace(/\s+/g, '-')}.vcf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }, 'Your contact card could not be downloaded. Please try again.');

  // The QR code: made again when the card changes, and every four minutes
  // when it holds a link (links stop working after five).
  const active = !!v.mode;
  useEffect(() => {
    setQr(null);
    if (!active) return undefined;
    let alive = true;
    let timer;
    const make = async () => {
      try {
        const text = (await axios.get(`${Backend_URL}auth/my-vcard?for=qr`, { responseType: 'text', transformResponse: (x) => x })).data;
        const link = new Blob([text]).size > QR_TEXT_LIMIT;
        const value = link ? (await axios.get(`${Backend_URL}auth/my-vcard/link`)).data.data.url : text;
        const src = await qrcode.toDataURL([{ data: new TextEncoder().encode(value), mode: 'byte' }], { errorCorrectionLevel: 'M', margin: 1, width: 440 });
        if (!alive) return;
        setQr({ src, link });
        if (link) timer = setTimeout(make, 4 * 60 * 1000);
      } catch (e) { if (alive) setQr({ src: '' }); }
    };
    make();
    return () => { alive = false; clearTimeout(timer); };
  }, [active, v.mode, v.phone, v.linkedin, v.fileName, me.name, me.linkedin, me.whatsapp]);

  const check = (key, label, has, missing) => (
    <FormControlLabel sx={{ m: 0 }} control={<Checkbox size="small" checked={!!v[key] && has} disabled={busy || !has} onChange={(e) => include(key, e.target.checked)} />}
      label={<Typography sx={{ fontSize: 14.5, ...LIGHT }}>{label}{!has && <Box component="span" sx={{ color: '#5f6b7a' }}>{` (${missing})`}</Box>}</Typography>} />
  );
  return (
    <Card sx={{ ...cardSx, p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Head title="Contact card (vCard)">Optional. A digital business card that others can save to their phone’s contacts.</Head>
      <Box role="radiogroup" aria-label="Contact card" sx={{ display: 'flex', p: 0.5, borderRadius: '999px', bgcolor: '#e8f1fa' }}>
        {MODES.map(([m, label]) => (
          <ButtonBase key={m || 'none'} role="radio" aria-checked={mode === m} disabled={busy} onClick={() => choose(m)}
            sx={{ flex: 1, minHeight: 40, px: 1, borderRadius: '999px', fontFamily: 'inherit', fontSize: 14.5, color: mode === m ? '#fff' : '#1b4f72', backgroundImage: mode === m ? 'linear-gradient(135deg,#2a78bd,#1b4f72)' : 'none' }}>{label}</ButtonBase>
        ))}
      </Box>
      {mode === 'auto' && (
        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
          <Typography sx={{ fontSize: 14.5, ...LIGHT, color: '#5f6b7a', mb: 0.5 }}>Always on the card: name, company and email. Add if you like:</Typography>
          {check('phone', 'WhatsApp number', !!me.whatsapp, 'save it under Contact links first')}
          {check('linkedin', 'LinkedIn link', !!me.linkedin, 'save it under Contact links first')}
        </Box>
      )}
      {mode === 'upload' && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <Button variant="outlined" startIcon={<UploadFileIcon />} disabled={busy} onClick={() => fileInput.current?.click()} sx={pillSx}>{v.fileName ? 'Replace the file' : 'Choose a .vcf file'}</Button>
          <Typography sx={{ fontSize: 14.5, ...LIGHT, color: '#5f6b7a' }}>{v.fileName || 'One contact, up to 256 KB. It is stored privately.'}</Typography>
          <input ref={fileInput} type="file" accept=".vcf,text/vcard,text/x-vcard" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
        </Box>
      )}
      {active && mode === v.mode && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: 'wrap' }}>
          <Box sx={{ width: 148, height: 148, flex: 'none', borderRadius: '14px', border: '1px solid #dfe5ec', bgcolor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {!qr ? <CircularProgress size={24} /> : qr.src ? <Box component="img" src={qr.src} alt="QR code of your contact card" sx={{ width: 140, height: 140 }} /> : <Typography sx={{ fontSize: 13, p: 1, textAlign: 'center', color: '#5f6b7a' }}>The QR code could not be made.</Typography>}
          </Box>
          <Box sx={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: 1.25, alignItems: 'flex-start' }}>
            <Typography sx={{ fontSize: 14.5, ...LIGHT, color: '#5f6b7a' }}>
              Scan it with a phone’s camera to add the contact.{qr?.link ? ' The code renews itself every few minutes while this page is open.' : ''}
            </Typography>
            <Button variant="contained" startIcon={<DownloadIcon />} disabled={busy} onClick={download} sx={pillSx}>Download contact (vCard)</Button>
          </Box>
        </Box>
      )}
    </Card>
  );
}
