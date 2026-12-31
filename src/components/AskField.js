import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Box, CircularProgress, IconButton, InputAdornment, TextField, Tooltip, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import { Backend_URL } from '../helper';

// The microphone's circle: the same colour as the bell's circle in the top
// bar (client 2026-12-31), in every colour theme.
const MIC_BG = 'linear-gradient(rgba(255,255,255,0.16), rgba(255,255,255,0.16)), var(--y-bar-b)';

// One search / ask box for the whole admin site (client 2026-12-09, as the
// app's): type, or press the microphone and speak; the microphone inside
// the box on the right (no Send icon, client 2026-12-09: Enter sends). Typing still filters as you go.
// Enter, Send, or the end of a recording: the AI reads what was meant —
// the words to search for here, or another page to open (and search there).
// When it could not tell, a short note under the box says what to try.
//
// The admin pages the AI may open (key, name, what it is for).
export const AI_PAGES = [
  ['home', 'Home', 'the starting page: main figures and quick actions'],
  ['dashboard', 'Analytics dashboard', 'detailed figures, charts, scan trends, countries and traceability tables'],
  ['products', 'Products', 'the product list; add or edit products'],
  ['generateCode', 'Generate codes', 'QR codes, GS1 links, RFID, NFC and barcodes of a product'],
  ['lca', 'Sustainability', 'carbon footprint and life cycle of products'],
  ['itemSearch', 'Traceability', 'one product’s journey, activity and suspected copies; find an item by its code'],
  ['security', 'Suspected copies', 'codes of all products that behave like copies'],
  ['history', 'Consumer scans', 'every scan by consumers: when, where, which product'],
  ['captureHistory', 'Staff scans', 'work steps recorded by company staff'],
  ['recommendations', 'AI recommendations', 'what the AI suggests to a consumer'],
  ['serviceRequests', 'Requests', 'second life services: repair, buy back, resell, resale and recycling requests'],
  ['rentals', 'Rental requests', 'rentals to approve, on rent, due back and completed'],
  ['companies', 'Companies', 'the brand companies'],
  ['employeeAuditLog', 'Employees', 'staff of a company'],
  ['users', 'Consumers', 'consumer accounts'],
  ['notifications', 'Announcements', 'messages sent to all app users'],
];

// A search handed to another page (it reads it when it opens).
let pending = null;
export const takePendingQuery = (page) => {
  if (!pending || pending.page !== page) return null;
  const q = pending.query;
  pending = null;
  return q;
};

const voiceSupported = typeof window !== 'undefined' && !!window.MediaRecorder && !!navigator.mediaDevices?.getUserMedia;

export default function AskField({
  value, onChange, onSubmit, placeholder = 'Search', page, hint = '', ariaLabel, id, sx, size,
  // false: only search here (no page changes), e.g. inside a dialog.
  canNavigate = true,
  // The search icon at the start (off when the box has its own title).
  startIcon = true,
  // As wide as its placeholder needs on this screen, and no wider (client
  // 2026-12-09: the hint shows in full, no empty space after it).
  fitPlaceholder = false,
  // A list's filters from one request (client 2026-12-10, as the app's scan
  // history): filterFields [{ key, label, type: 'daterange' | 'choice' |
  // 'text', options?: [{ key, label }], hint? }]; onFilters(filters, words)
  // gets { from, to, <choice key>: option key or '', <text key>: words }.
  filterFields = null,
  onFilters,
}) {
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const [fitW, setFitW] = useState(0);
  useLayoutEffect(() => {
    if (!fitPlaceholder) { setFitW(0); return undefined; }
    const measure = () => {
      const inp = inputRef.current;
      const root = rootRef.current;
      if (!inp || !root) return;
      const cs = window.getComputedStyle(inp);
      const ctx = (measure.c || (measure.c = document.createElement('canvas'))).getContext('2d');
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const text = ctx.measureText(placeholder || '').width;
      const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      const chrome = root.offsetWidth - inp.offsetWidth;
      const w = Math.ceil(text + pad + chrome + 6);
      setFitW((old) => (Math.abs(old - w) > 1 ? w : old));
    };
    measure();
    if (document.fonts?.ready) document.fonts.ready.then(measure).catch(() => {});
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [fitPlaceholder, placeholder]);
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState('idle');
  const [note, setNote] = useState('');
  const recorderRef = useRef(null);
  const noteTimer = useRef(null);
  const show = (text) => {
    setNote(text);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(''), 7000);
  };
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  // A search handed over from another page's box.
  useEffect(() => {
    const q = page ? takePendingQuery(page) : null;
    if (q != null) { onChange?.(q); onSubmit?.(q); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const submit = async (raw) => {
    const text = String(raw ?? value ?? '').trim();
    if (!text) { show('Type or say what you are looking for, for example a product, a company or a country.'); return; }
    if (text.length < 2 || busy) return;
    setNote('');
    setBusy(true);
    if (filterFields && onFilters) {
      const d = new Date();
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const textKey = (filterFields.find((f) => f.type === 'text') || {}).key;
      try {
        const { data } = await axios.post(`${Backend_URL}chat/interpret`, { text, kind: 'filters', today, choices: { fields: filterFields } });
        const r = data?.data || {};
        if (r.understood === false) {
          show(`Not sure which entries “${text}” means. Try for example “last week”, “consumers in Germany” or “failed checks”.`);
        } else {
          onFilters(r, text);
        }
      } catch (e) {
        // The AI is not reachable: search the words as they are.
        onFilters(textKey ? { [textKey]: text } : {}, text);
      } finally {
        setBusy(false);
      }
      return;
    }
    try {
      const { data } = await axios.post(`${Backend_URL}chat/interpret`, {
        text,
        kind: 'admin',
        choices: { page: page || '', hint, pages: canNavigate ? AI_PAGES.map(([k, n, w]) => ({ key: k, name: n, for: w })) : [] },
      });
      const r = data?.data || {};
      if (r.understood === false) {
        onChange?.(text);
        show(`Not sure what to look for with “${text}”. Try a product, company, person or country name — for example “wool coat” or “scans in Germany”.`);
        return;
      }
      const query = typeof r.query === 'string' ? r.query.trim() : text;
      const target = canNavigate && r.page && AI_PAGES.some(([k]) => k === r.page) ? r.page : page;
      if (target && page && target !== page) {
        pending = { page: target, query };
        window.dispatchEvent(new CustomEvent('dpp-ai-go', { detail: { page: target, query } }));
        return;
      }
      onChange?.(query);
      onSubmit?.(query);
    } catch (e) {
      // The AI is not reachable: search the words as they are.
      onChange?.(text);
      onSubmit?.(text);
    } finally {
      setBusy(false);
    }
  };

  const transcribe = async (blob) => {
    setVoice('transcribing');
    try {
      const body = new FormData();
      const ext = blob.type.includes('mp4') ? 'mp4' : blob.type.includes('ogg') ? 'ogg' : 'webm';
      body.append('audio', blob, `speech.${ext}`);
      const lang = String(navigator.language || '').slice(0, 2).toLowerCase();
      if (lang) body.append('language', lang);
      const { data } = await axios.post(`${Backend_URL}chat/transcribe`, body);
      const text = String(data?.text || '').trim();
      if (!text) show('We couldn’t hear anything. Please try again a little closer to the microphone, or type instead.');
      else { onChange?.(text); submit(text); }
    } catch (e) {
      show('Voice isn’t available right now. Please type instead.');
    } finally {
      setVoice('idle');
    }
  };

  const toggleVoice = async () => {
    if (voice === 'recording') { recorderRef.current?.stop(); return; }
    if (voice !== 'idle') return;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      show('The microphone is blocked. Please allow it in your browser, or type instead.');
      return;
    }
    const chunks = [];
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      if (blob.size) transcribe(blob);
      else setVoice('idle');
    };
    recorderRef.current = recorder;
    recorder.start();
    setVoice('recording');
  };

  // 32 on every screen size, inside the 42 box (the theme's small-screen
  // padding made it 40 and it touched the outline; 2026-12-11).
  const iconBtn = { '&&': { width: 32, height: 32, minWidth: 32, p: 0, boxSizing: 'border-box' } };
  return (
    // ask-field: the top bar puts a search box last, left of the bell.
    <Box ref={rootRef} className="ask-field" sx={{ position: 'relative', ...sx, ...(fitPlaceholder && fitW ? { width: fitW, maxWidth: 'none' } : {}) }}>
      <TextField
        id={id}
        inputRef={inputRef}
        fullWidth
        size={size}
        value={value ?? ''}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
        placeholder={voice === 'recording' ? 'Listening… press stop when you are done.' : voice === 'transcribing' ? 'Turning your words into text…' : placeholder}
        inputProps={{ 'aria-label': ariaLabel || placeholder }}
        sx={{ bgcolor: 'background.paper', borderRadius: '999px', '& .MuiOutlinedInput-root': { borderRadius: '999px', pr: 0.75 }, '& .MuiOutlinedInput-notchedOutline, & .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#1b4f72', borderWidth: '1.5px' }, '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#1b4f72', borderWidth: '2px' } }}
        InputProps={{
          startAdornment: startIcon ? <InputAdornment position="start"><SearchIcon sx={{ color: '#1b4f72' }} /></InputAdornment> : undefined,
          endAdornment: (
            <InputAdornment position="end" sx={{ gap: 0.5, ml: 0.5 }}>
              {voiceSupported && (
                <Tooltip title={voice === 'recording' ? 'Stop and search' : 'Speak'}>
                  <span>
                    <IconButton onClick={toggleVoice} disabled={voice === 'transcribing' || busy}
                      aria-label={voice === 'recording' ? 'Stop recording and search' : 'Say what you are looking for'}
                      sx={{ ...iconBtn, color: '#fff', background: voice === 'recording' ? '#123a56' : MIC_BG, '&:hover': { background: '#123a56' }, '&.Mui-disabled': { color: '#fff', background: MIC_BG, opacity: 0.6 } }}>
                      {voice === 'transcribing' ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : voice === 'recording' ? <StopIcon fontSize="small" /> : <MicIcon fontSize="small" />}
                    </IconButton>
                  </span>
                </Tooltip>
              )}
            </InputAdornment>
          ),
        }}
      />
      {!!note && (
        <Box role="status" aria-live="polite" onClick={() => setNote('')}
          sx={{ position: 'absolute', zIndex: 20, left: 12, right: 12, top: 'calc(100% + 6px)', px: 1.75, py: 1, borderRadius: '14px', bgcolor: '#fff', border: '1px solid #c9d6e4', boxShadow: '0 8px 24px rgba(31,51,97,0.16)', cursor: 'pointer' }}>
          <Typography sx={{ fontSize: 14, color: '#16324a', lineHeight: 1.45 }}>{note}</Typography>
        </Box>
      )}
    </Box>
  );
}
