import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Avatar, Box, InputAdornment, Button, ButtonBase, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Pagination, TextField, Tooltip, Typography } from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';
import SendIcon from '@mui/icons-material/Send';
import CloseIcon from '@mui/icons-material/Close';
import CheckIcon from '@mui/icons-material/Check';
import axios from 'axios';
import { Backend_URL, getFileUrl, getProductsByUser } from '../../helper';
import { notifyError } from '../../utils/feedbackBus';
import PageHeader from '../../components/PageHeader';
import ProductPreviewDialog from '../products/ProductPreviewDialog';
import { useRoomHeight } from '../../hooks/useFitRows';
import useSmallLaptop from '../../hooks/useSmallLaptop';

// Consumer Preview (staff and super admin): what consumers get, on one page.
// The consumer says what they want in one box (typed, or recorded with the
// microphone), or taps choices; the picks below update at once, each with a
// match score and the reason, and questions get an answer from the product
// assistant in the same place. The choices come from the real catalogue
// (its categories, colours, materials and prices), so they always fit it.

const PICKS_PAGE = 8;
const cap = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
const textOf = (p) => [p.name, p.model, p.detail, p.productType, p.color, p.itemCategory,
  ...(p.materialSize?.materials || []).map((m) => m.material), p.detailFacts?.material].filter(Boolean).join(' ').toLowerCase();
const priceText = (p) => (p.price ? new Intl.NumberFormat('en-IE', { style: 'currency', currency: p.currency || 'EUR', maximumFractionDigits: 0 }).format(p.price) : '');

// Colours (client 2026-12-24): the shades people name first, then the standard
// colours. [key, name, swatch, colour names in the catalogue that are it,
// its family: a near match]. Swatches in CAPITALS: a colour theme never
// changes them.
const COLOURS = [
  ['white', 'White', '#FFFFFF', /white|cream|ivory|ecru/, /white|cream|ivory|ecru/],
  ['darkgrey', 'Dark grey', '#4B4F56', /charcoal|slate|anthracite|dark gr[ae]y/, /gr[ae]y|charcoal/],
  ['lightgrey', 'Light grey', '#CFD3D8', /(pale|light|dove) gr[ae]y|silver/, /gr[ae]y|silver/],
  ['black', 'Black', '#1C1C1E', /black/, /black|charcoal/],
  ['darkblack', 'Dark black', '#000000', /jet|black/, /black/],
  ['lightblack', 'Light black', '#3A3D42', /charcoal|(washed|soft|light) black/, /black|charcoal/],
  ['navy', 'Navy blue', '#1B2A4E', /navy|midnight|indigo/, /blue|navy|indigo/],
  ['lightblue', 'Light blue', '#9CC7EC', /(light|pale|sky|baby) blue|\bsky\b/, /blue/],
  ['green', 'Green', '#3F8F4F', /green|olive/, /green|olive|khaki/],
  ['darkgreen', 'Dark green', '#1F4D36', /(bottle|forest|dark) green|olive/, /green|olive/],
  ['lightgreen', 'Light green', '#A9D8A4', /(light|pale|mint|sage) green|\bmint\b|\bsage\b/, /green/],
  ['brown', 'Brown', '#7A4F2E', /brown|rust|cognac|chocolate/, /brown|rust|cognac|chocolate|camel/],
  ['darkbrown', 'Dark brown', '#4A2E1C', /dark brown|chocolate|espresso/, /brown|chocolate/],
  ['lightbrown', 'Light brown', '#B98B5E', /light brown|camel|caramel|\btan\b|taupe/, /brown|camel|\btan\b|taupe|sand/],
  ['beige', 'Beige', '#D9C7A7', /beige|sand|honey|khaki|oatmeal|taupe|camel/, /beige|sand|cream|oatmeal|taupe|camel/],
  ['blue', 'Blue', '#1F6FD6', /blue|denim/, /blue|navy|indigo/],
  ['cyan', 'Cyan', '#35C2DC', /cyan|teal|turquoise|aqua/, /cyan|teal|turquoise|aqua/],
  ['purple', 'Purple', '#7E4FB3', /purple|plum|lilac|violet|lavender/, /purple|plum|lilac|violet/],
  ['magenta', 'Magenta', '#D6338A', /magenta|fuchsia/, /magenta|fuchsia|pink|blush/],
  ['red', 'Red', '#D0312D', /\bred\b|burgundy|crimson/, /\bred\b|burgundy|crimson|rust/],
  ['orange', 'Orange', '#F28C28', /orange|apricot|rust/, /orange|apricot|rust/],
  ['yellow', 'Yellow', '#F4CE2B', /yellow|mustard|\bgold\b/, /yellow|mustard|\bgold\b/],
];
// Who it is for (client 2026-12-24).
const GENDERS = [['female', 'Female'], ['male', 'Male']];
const AGES = [['baby', 'Baby'], ['infant', 'Infant'], ['kids', 'Kids'], ['10', '10'], ['15', '15'], ['20', '20'], ['25', '25'], ['30', '30'], ['35', '35'], ['40', '40'], ['50', '50'], ['60', '60'], ['60+', 'Above 60']];
const CHILD = ['baby', 'infant', 'kids', '10'];
const BODIES = [['slim', 'Slim', /fitted|slim|corset|tailored|cropped|crew-neck/], ['regular', 'Regular', null], ['full', 'Plus', /relaxed|oversized|wide-leg|longline|wrap|loose|straight|overshirt|overcoat/], ['plus', 'Extra plus', /relaxed|oversized|wide-leg|longline|wrap|loose|overcoat/]];
// The styles each age usually asks for first: a small plus, never a must.
const AGE_STYLE = { 15: /denim|jeans|biker|knit|shirt/, 20: /denim|jeans|biker|knit|shirt/, 25: /denim|jeans|leather|knit|shirt/, 30: /blazer|leather|dress|shirt|trench/, 35: /blazer|suit|dress|trench|coat/, 40: /blazer|suit|coat|trench|dress/, 50: /coat|suit|cashmere|wool|blouse/, 60: /coat|cashmere|wool|knit|blouse/, '60+': /coat|cashmere|wool|knit|blouse/ };
const madeFor = (p) => {
  const t = `${p.productType || ''} ${p.name || ''}`.toLowerCase();
  if (/\bwom[ae]n|\bladies|\bdress\b(?! shirt| watch| shoe)|\bgown|\bblouse|\bskirt/.test(t)) return 'female';
  if (/\bm[ae]n['’]?s?\b/.test(t)) return 'male';
  return '';
};
const forChildren = (p) => /\b(kid|child|children|baby|babies|infant|toddler|boys?|girls?)('?s)?\b/.test(`${p.productType || ''} ${p.name || ''} ${p.itemCategory || ''}`.toLowerCase());
/** Products this person can wear: not the other gender's, and right for the age. */
const suits = (p, prefs) => {
  const g = madeFor(p);
  if (prefs.gender.length && g && !prefs.gender.includes(g)) return false;
  if (!prefs.age.length) return true;
  return forChildren(p) ? prefs.age.some((a) => CHILD.includes(a)) : prefs.age.some((a) => !CHILD.includes(a));
};
const MATERIALS = ['wool', 'cashmere', 'cotton', 'linen', 'denim', 'suede', 'leather', 'silk'];
const STYLES = [
  ['warm', 'Warm', /wool|cashmere|coat|sweater|knit|scarf|lambswool/],
  ['light', 'Light', /linen|summer|cotton shirt|t-shirt/],
  ['casual', 'Casual', /denim|jeans|sweater|shirt|bomber/],
  ['smart', 'Smart', /blazer|trench|tweed|coat|tailored/],
];
const BUDGETS = [[0, 150, 'Under €150'], [150, 400, '€150–400'], [400, 700, '€400–700'], [700, 1e9, '€700+']];
// Words that say nothing about the product.
const STOP = new Set(['and', 'the', 'for', 'with', 'from', 'made', 'something', 'want', 'need', 'looking', 'show', 'like', 'some', 'what', 'this', 'that', 'under', 'over', 'less', 'than', 'about', 'euro', 'euros', 'please', 'have', 'does', 'into', 'your', 'mine']);

// max: a price said in words ("under 700"), one chip "Up to €700".
const EMPTY = { gender: [], age: [], body: [], category: [], colour: [], material: [], style: [], budget: [], words: [], max: [] };

// The choices, from the products on hand.
function optionsFrom(products) {
  const texts = products.map((p) => ({ p, t: textOf(p) }));
  const cats = [...new Set(products.map((p) => String(p.itemCategory || '').toLowerCase()).filter(Boolean))].sort();
  return [
    { key: 'gender', label: 'For', options: GENDERS },
    { key: 'body', label: 'Body type', options: BODIES.map(([k, l]) => [k, l]) },
    { key: 'age', label: 'Age', options: AGES },
    { key: 'colour', label: 'Colours', options: COLOURS.map(([k, l]) => [k, l]) },
    { key: 'category', label: 'Category', options: cats.map((c) => [c, cap(c)]) },
    { key: 'material', label: 'Material', options: MATERIALS.filter((m) => texts.some((x) => x.t.includes(m))).map((m) => [m, cap(m)]) },
    { key: 'style', label: 'Style', options: STYLES.filter(([, , re]) => texts.some((x) => re.test(x.t))).map(([k, l]) => [k, l]) },
    { key: 'budget', label: 'Budget', options: BUDGETS.filter(([lo, hi]) => products.some((p) => p.price >= lo && p.price < hi)).map(([lo, hi, l]) => [`${lo}-${hi}`, l]) },
  ].filter((g) => g.options.length > 0);
}

// Score one product against the choices (0-100) and say why.
function scoreProduct(p, prefs) {
  const txt = textOf(p);
  const colour = String(p.color || '').toLowerCase();
  let score = 45;
  const why = [];
  if (prefs.category.length) {
    if (prefs.category.includes(String(p.itemCategory || '').toLowerCase())) { score += 20; why.push(p.productType || cap(p.itemCategory)); } else score -= 25;
  }
  if (prefs.colour.length) {
    const wanted = COLOURS.filter(([k]) => prefs.colour.includes(k));
    if (wanted.some(([, , , exact]) => exact.test(colour))) { score += 16; why.push(colour); } else if (wanted.some(([, , , , near]) => near.test(colour))) { score += 8; why.push(colour); } else score -= 12;
  }
  if (prefs.gender.length && madeFor(p)) { score += 6; why.push(madeFor(p) === 'female' ? 'for women' : 'for men'); }
  if (prefs.body.length && BODIES.some(([k, , cut]) => prefs.body.includes(k) && cut && cut.test(txt))) { score += 8; why.push('a cut that suits'); }
  if (prefs.age.some((a) => AGE_STYLE[a] && AGE_STYLE[a].test(txt))) score += 5;
  prefs.material.forEach((m) => { if (txt.includes(m)) { score += 12; why.push(m); } });
  prefs.style.forEach((s) => { const st = STYLES.find(([k]) => k === s); if (st && st[2].test(txt)) { score += 9; why.push(st[1].toLowerCase()); } });
  prefs.words.forEach((w) => { if (txt.includes(w)) { score += 10; why.push(w); } });
  if (prefs.budget.length || prefs.max.length) {
    const inBracket = !prefs.budget.length || prefs.budget.some((b) => { const [lo, hi] = b.split('-').map(Number); return p.price >= lo && p.price < hi; });
    const underMax = !prefs.max.length || p.price <= Math.min(...prefs.max);
    if (inBracket && underMax) { score += 12; why.push('in budget'); } else score -= 15;
  }
  return { score: Math.max(5, Math.min(98, score)), why: [...new Set(why)].slice(0, 3) };
}

// What a sentence asks for, as choices ("a warm wool coat under 700").
function prefsFromText(text, groups, products) {
  const t = ` ${text.toLowerCase()} `;
  const out = { gender: [], age: [], body: [], category: [], colour: [], material: [], style: [], budget: [], words: [], max: [] };
  if (/\bwom[ae]n|\bfemale|\blad(y|ies)\b|\bwife\b|\bher\b/.test(t)) out.gender.push('female');
  if (/\bm[ae]n\b|\bm[ae]n['’]s\b|\bmale\b|\bhusband\b|\bhim\b/.test(t)) out.gender.push('male');
  // "dark green" is that shade only, not also "green".
  let left = t;
  [...COLOURS].sort((a, b) => b[1].length - a[1].length).forEach(([k, l]) => {
    const re = new RegExp(`\\b${l.toLowerCase().replace('grey', 'gr[ae]y')}\\b`);
    if (re.test(left)) { out.colour.push(k); left = left.replace(re, ' '); }
  });
  if (/\bnavy\b/.test(left)) out.colour.push('navy');
  if (/\bgr[ae]y\b/.test(left)) out.colour.push('darkgrey', 'lightgrey');
  if (/\b(cream|ivory)\b/.test(left)) out.colour.push('white');
  if (/\b(camel|sand)\b/.test(left)) out.colour.push('beige');
  if (/\bpink\b/.test(left)) out.colour.push('magenta');
  groups.forEach((g) => g.options.forEach(([k, label]) => {
    if (['budget', 'colour', 'gender', 'age', 'body'].includes(g.key)) return;
    const word = label.toLowerCase();
    if (t.includes(word) || t.includes(word.replace(/s$/, '')) || t.includes(k)) out[g.key].push(k);
  }));
  const num = t.match(/(?:€\s*)?(\d[\d,.]*)\s*(k|thousand)?/);
  if (num && /under|below|less|max|up to|cheaper|budget/.test(t)) {
    let v = Number(num[1].replace(/,/g, ''));
    if (num[2]) v *= 1000;
    if (v > 0) out.max.push(v);
  }
  // Any other word the catalogue knows ("jacket", "scarf", "trench").
  const known = products.map(textOf).join(' ');
  // (words that are a choice themselves are handled above)
  const taken = new Set(groups.flatMap((g) => g.options.flatMap(([k, label]) => [k, label.toLowerCase(), label.toLowerCase().replace(/s$/, '')])));
  t.split(/[^a-zÀ-ɏ]+/).forEach((w) => {
    const stem = w.replace(/(es|s)$/, '');
    if (stem.length < 4 || STOP.has(w) || taken.has(w) || taken.has(stem) || COLOURS.some(([, , , re]) => re.test(w)) || /^(women|men|female|male|lady|ladies)$/.test(w)) return;
    if (new RegExp(`\\b${stem}`).test(known)) out.words.push(stem);
  });
  out.words = [...new Set(out.words)];
  return out;
}

// A question, rather than a wish (it goes to the assistant too).
const isQuestion = (text) => /\?\s*$/.test(text) || /^(what|how|where|is|are|can|does|do|why|which|who|when)\b/i.test(text.trim());

// Examples that this catalogue can really answer: a budget, a material and a
// question about one of its products.
function examplesFrom(products) {
  const priced = products.filter((p) => p.price > 0);
  const kinds = [['coat', /\bcoat|overcoat/i], ['jacket', /jacket|blazer/i], ['dress', /dress|gown/i], ['shirt', /shirt/i], ['trousers', /trousers|jeans/i]];
  const kind = kinds.map(([word, re]) => [word, priced.filter((p) => re.test(p.name || ''))]).find(([, l]) => l.length);
  const materials = ['silk', 'cashmere', 'denim', 'linen', 'leather', 'wool'];
  const words = (p) => [p.name, p.detailFacts?.material, ...(p.materialSize?.materials || []).map((m) => m.material)].join(' ').toLowerCase();
  const material = materials.find((m) => products.some((p) => words(p).includes(m)));
  const named = priced.find((p) => (p.name || '').length <= 30) || products[0];
  return [
    kind && `${kind[0] === 'trousers' ? 'Trousers' : `A ${kind[0]}`} under €${((Math.floor(Math.min(...kind[1].map((p) => p.price)) / 100) + 1) * 100).toLocaleString('en-GB')}`,
    material && `Something in ${material}`,
    named && `What is the ${named.name} made of?`,
  ].filter(Boolean);
}

// onSelectProduct: a pick chosen here becomes the product selected on the
// Products page (client 2026-11-26); selectedId marks it in the picks.
// onViewProduct: consumers — a pick opens the product's own page (as My
// Products) instead of the passport preview window.
export default function ShopperPreviewPage({ company, onSelectProduct, selectedId, onViewProduct }) {
  // Opened by a consumer (Recommendations): "you" instead of "the consumer".
  const forShopper = !!onViewProduct;
  // Small laptops: the whole page on one screen, no scrolling — the two steps
  // side by side, smaller choices (client 2026-12-05).
  const small = useSmallLaptop();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [prefs, setPrefs] = useState(EMPTY);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [aiNote, setAiNote] = useState(null);
  const [asking, setAsking] = useState(false);
  const [viewing, setViewing] = useState(null);
  // The picks open in a window once the consumer has said what they want (a
  // wish recorded or sent, or choices confirmed with Show picks).
  const [shown, setShown] = useState(false);
  // The picks eight at a time (client 2026-12-03).
  const [pickPage, setPickPage] = useState(1);
  const inputRef = useRef(null);
  const threadRef = useRef(null);

  // Voice: record with the microphone, then speech-to-text on the server
  // (/chat/transcribe); the words are sent as if typed.
  const [voice, setVoice] = useState('idle'); // idle | recording | transcribing
  const recorderRef = useRef(null);
  const voiceSupported = typeof window !== 'undefined' && !!window.MediaRecorder && !!navigator.mediaDevices?.getUserMedia;

  useEffect(() => {
    let alive = true;
    (forShopper
      ? axios.get(`${Backend_URL}product/catalog`).then((r) => r.data?.data || [])
      : getProductsByUser())
      .then((list) => { if (alive) setProducts((Array.isArray(list) ? list : []).filter((p) => !p.is_deleted)); })
      .catch(() => { if (alive) setProducts([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [forShopper]);

  // Never leave the microphone on after leaving the page.
  useEffect(() => () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.onstop = null;
      rec.stop();
      rec.stream.getTracks().forEach((track) => track.stop());
    }
  }, []);

  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [messages, asking]);

  const groups = useMemo(() => optionsFrom(products), [products]);
  const examples = useMemo(() => examplesFrom(products), [products]);
  const results = useMemo(() => {
    // A kind of piece was asked for ("coat"): only those, when there are any.
    const named = prefs.words.length ? products.filter((p) => prefs.words.some((w) => new RegExp(`\\b\\w*${w}`).test(`${p.name || ''} ${p.productType || ''}`.toLowerCase()))) : [];
    return (named.length ? named : products)
    .filter((p) => suits(p, prefs))
    .map((p) => ({ p, ...scoreProduct(p, prefs) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 9);
  }, [products, prefs]);
  useEffect(() => { setPickPage(1); }, [results]);
  const chosen = [
    ...groups.flatMap((g) => g.options.filter(([k]) => prefs[g.key].includes(k)).map(([k, label]) => ({ group: g.key, k, label }))),
    ...prefs.words.map((w) => ({ group: 'words', k: w, label: `“${w}”` })),
    ...prefs.max.map((v) => ({ group: 'max', k: v, label: `Up to €${v.toLocaleString('en-IE')}` })),
  ];

  const toggle = (group, key) => setPrefs((cur) => {
    const has = cur[group].includes(key);
    return { ...cur, [group]: has ? cur[group].filter((k) => k !== key) : [...cur[group], key] };
  });

  // One box for everything: wishes become choices (the picks update), and
  // questions also get an answer from the assistant.
  const send = async (raw) => {
    const text = String(raw ?? input).trim();
    if (!text || asking) return;
    setInput('');
    setAiNote(null);
    const got = prefsFromText(text, groups, products);
    const added = Object.values(got).reduce((n, v) => n + v.length, 0);
    if (added && !isQuestion(text)) setShown(true);
    if (added) setPrefs((cur) => Object.fromEntries(Object.keys(cur).map((k) => [k, k === 'max' && got.max.length ? got.max : [...new Set([...cur[k], ...got[k]])]])));
    const history = messages.map((m) => ({ role: m.role, content: m.text }));
    setMessages((m) => [...m, { role: 'user', text }]);
    if (added && !isQuestion(text)) {
      setMessages((m) => [...m, { role: 'assistant', text: 'Here are the picks for that. Change the choices to fine-tune them, then press Show picks again.' }]);
      return;
    }
    setAsking(true);
    try {
      const { data } = await axios.post(`${Backend_URL}chat`, { message: text, history, language: 'en' });
      const reply = data?.reply || data?.message || data?.data?.reply;
      setMessages((m) => [...m, { role: 'assistant', text: reply || 'Thanks for your question! Our team will get back to you shortly.' }]);
      // A reply that asks for more (the words were not clear): a clear note
      // with an example; otherwise the answer itself.
      const unclear = !isQuestion(text) && /incomplete|jumbled|not sure|unclear|could you|can you (please )?(provide|clarify|tell)|more details|didn.t understand|do not understand|specify/i.test(String(reply || ''));
      setAiNote(unclear
        ? { kind: 'warning', title: 'That was not enough to find products.', text: `Say or type what the consumer wants, for example “${examples[0] || 'a wool coat'}”, or tap the preferences below.` }
        : { kind: 'info', title: '', text: reply || 'Thanks for your question! Our team will get back to you shortly.' });
    } catch (e) {
      console.error('Chat request failed:', e?.response?.status, e?.response?.data?.message || e?.message);
      setMessages((m) => [...m, { role: 'assistant', text: 'Sorry, the assistant is not available right now. Please try again in a few minutes.' }]);
      setAiNote({ kind: 'error', title: 'The assistant is not available right now.', text: 'Please try again in a few minutes, or tap the preferences below.' });
    } finally {
      setAsking(false);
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
      if (!text) setAiNote({ kind: 'warning', title: 'We couldn’t hear anything.', text: 'Please try again a little closer to the microphone, or type instead.' });
      else send(text);
    } catch (e) {
      console.error('Transcription failed:', e?.response?.status, e?.response?.data?.message || e?.message);
      setAiNote({ kind: 'error', title: 'Voice isn’t available right now.', text: 'Please type instead.' });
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
      setAiNote({ kind: 'warning', title: 'The microphone is blocked.', text: 'Please allow microphone access in your browser to use your voice, or type instead.' });
      return;
    }
    const chunks = [];
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      if (blob.size) transcribe(blob);
      else setVoice('idle');
    };
    recorderRef.current = recorder;
    recorder.start();
    setVoice('recording');
  };

  const pill = (on) => ({
    borderRadius: '999px', minHeight: 34, height: 34, py: 0, px: 1.5, fontSize: '0.92rem', whiteSpace: 'nowrap',
    // Small laptops: smaller choices; '&&' beats the theme's laptop button size.
    ...(small ? { '&&': { minHeight: 28, height: 28, py: 0, px: 1.1, fontSize: '0.82rem' } } : {}),
    bgcolor: on ? 'transparent' : 'rgba(120,120,128,0.12)',
    backgroundImage: on ? 'linear-gradient(135deg,#2a78bd,#1b4f72)' : 'none',
    color: on ? '#fff' : '#1c1c1e',
    '&:hover': { bgcolor: on ? 'transparent' : 'rgba(120,120,128,0.2)' },
  });
  const card = { bgcolor: '#fff', borderRadius: '24px', boxShadow: '0 4px 18px rgba(31,51,97,0.06)' };
  const [roomRef, roomH] = useRoomHeight(24);

  // Numbered step badge.
  const step = (n) => (
    <Box sx={{ width: 30, height: 30, borderRadius: '50%', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 15, backgroundImage: 'linear-gradient(135deg,#2a78bd,#1b4f72)' }}>{n}</Box>
  );
  const who = forShopper ? 'you' : 'the consumer';
  // One group of choices as check boxes (client 2026-12-24); colours with
  // their swatch.
  const renderGroup = (g, first) => (
    <Box key={g.key} role="group" aria-label={g.label} sx={{ minWidth: 0, display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: 0.5, md: 1 } }}>
      {/* The names beside the choices, lined up, so it all fits one screen. */}
      <Typography sx={{ flex: 'none', width: { md: first ? 84 : 'auto' }, fontSize: small ? 13.5 : 15, color: '#5f6b78', lineHeight: { md: small ? '29px' : '36px' } }}>{g.label}</Typography>
      <Box sx={{ minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: small ? 0.6 : 0.8 }}>
        {g.options.map(([k, label]) => {
          const on = prefs[g.key].includes(k);
          const swatch = g.key === 'colour' ? COLOURS.find(([c]) => c === k)?.[2] : '';
          return (
            <ButtonBase key={k} role="checkbox" aria-checked={on} onClick={() => toggle(g.key, k)} sx={{
              height: small ? 29 : 36, pl: 0.9, pr: 1.2, borderRadius: '999px', gap: 0.7, fontSize: small ? 13 : 15, fontFamily: 'inherit', fontWeight: on ? 400 : 300, whiteSpace: 'nowrap',
              color: '#1c1c1e', bgcolor: on ? '#eef5fd' : '#fff', boxShadow: `inset 0 0 0 ${on ? 1.5 : 1}px ${on ? '#1b4f72' : '#dfe5ec'}`,
              '&:hover': { bgcolor: '#eef5fd' }, '&:focus-visible': { outline: '2px solid #1b4f72', outlineOffset: 2 },
            }}>
              <Box aria-hidden sx={{ width: small ? 15 : 18, height: small ? 15 : 18, flex: 'none', borderRadius: '5px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', border: on ? 'none' : '1.5px solid #a9b4c0', backgroundImage: on ? 'linear-gradient(135deg,#2a78bd,#1b4f72)' : 'none' }}>
                {on && <CheckIcon sx={{ fontSize: small ? 13 : 15 }} />}
              </Box>
              {!!swatch && <Box aria-hidden sx={{ width: small ? 15 : 18, height: small ? 15 : 18, flex: 'none', borderRadius: '50%', border: '1px solid rgba(0,0,0,0.18)' }} style={{ backgroundColor: swatch }} />}
              {label}
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
  // Who it is for first, then the colours, then the catalogue's choices.
  const inRow = (keys) => groups.filter((g) => keys.includes(g.key));

  return (
    <Box>
      <PageHeader
        title={forShopper ? 'Recommendations' : 'AI recommendations'}
        description={forShopper
          ? 'Find products that suit you: describe what you are looking for, or choose your preferences.'
          : 'See the products the AI suggests to a consumer: describe a wish or choose preferences, as consumers do in the app.'}
      />

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>
      ) : (
        <>
          {/* The three "how it works" titles are gone (client 2026-12-24): the
              page starts with what can be done on it. */}
          {/* The two cards share the window's height left under the steps
              (client 2026-12-09: no empty space at the bottom). */}
          <Box ref={roomRef} style={roomH ? { minHeight: roomH } : undefined} sx={{ display: 'flex', flexDirection: 'column', gap: small ? 1.25 : 1.5 }}>
          {/* 1. Describe it: one box, typed or said; questions answered too. */}
          <Box sx={{ ...card, px: { xs: 2, md: small ? 2 : 2.5 }, py: { xs: 1.75, md: small ? 1.5 : 2 }, flex: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' /* top (client 2026-12-10) */ }}>
            {/* The heading and its line, then the box and the examples under
                them, all lined up with the heading's words (client 2026-12-10). */}
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 1.5 }}>
            <Box sx={{ flex: '0 1 auto', minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 0.5 }}>
              {step(1)}
              <Typography sx={{ fontSize: small ? 17 : 19, color: '#16324a' }}>{forShopper ? 'Describe what you are looking for' : 'Describe what the consumer is looking for'}</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ ml: 5.25, display: small ? 'none' : 'block' }}>
              Type it, or press the microphone and speak. You can also ask a question about a product.
            </Typography>
            </Box>
            {/* One box, half the width: the microphone and then Send inside
                it on the right, as every ask box in the app and admin
                (client 2026-12-09); against the card's right edge (2026-12-10). */}
            <Box sx={{ ml: 5.25, maxWidth: small ? 'none' : 720 }}>
              <TextField
                fullWidth
                inputRef={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder={voice === 'recording' ? 'Listening… press stop when you are done.' : voice === 'transcribing' ? 'Turning your words into text…' : `e.g. "${examples[0] || 'A wool coat'}"`}
                inputProps={{ 'aria-label': forShopper ? 'What you are looking for' : 'What the consumer is looking for' }}
                sx={{ bgcolor: 'background.paper', borderRadius: '999px', '& .MuiOutlinedInput-root': { borderRadius: '999px', pr: 0.75 }, '& .MuiOutlinedInput-notchedOutline, & .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#1b4f72', borderWidth: '1.5px' }, '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#1b4f72', borderWidth: '2px' } }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end" sx={{ gap: 0.5 }}>
                      {voiceSupported && (
                        <Tooltip title={voice === 'recording' ? 'Stop and send' : 'Speak'}>
                          <span>
                            <IconButton onClick={toggleVoice} disabled={voice === 'transcribing' || asking}
                              aria-label={voice === 'recording' ? 'Stop recording and send' : `Say what ${who} want${forShopper ? '' : 's'}`}
                              sx={{ '&&': { width: 36, height: 36, minWidth: 36, p: 0, boxSizing: 'border-box' }, color: '#fff', bgcolor: voice === 'recording' ? '#123a56' : '#1b4f72', '&:hover': { bgcolor: '#123a56' }, '&.Mui-disabled': { color: '#fff', bgcolor: '#1b4f72', opacity: 0.6 } }}>
                              {voice === 'transcribing' ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : voice === 'recording' ? <StopIcon fontSize="small" /> : <MicIcon fontSize="small" />}
                            </IconButton>
                          </span>
                        </Tooltip>
                      )}
                      {/* Send after the microphone, as before (client 2026-12-09). */}
                      <Tooltip title="Send">
                        <span>
                          <IconButton onClick={() => send()} disabled={asking || !String(input || '').trim()} aria-label="Send"
                            sx={{ width: 36, height: 36, color: '#fff', backgroundImage: 'linear-gradient(135deg,#2a78bd,#1b4f72)', '&:hover': { backgroundImage: 'linear-gradient(135deg,#236aa8,#163f5c)' }, '&.Mui-disabled': { color: '#fff', opacity: 0.45 } }}>
                            {asking ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : <SendIcon sx={{ fontSize: 18 }} />}
                          </IconButton>
                        </span>
                      </Tooltip>
                    </InputAdornment>
                  ),
                }}
              />
            </Box>
            </Box>
            {/* What the assistant could not work out (or its answer), right
                under the box, easy to see (client 2026-12-09). */}
            {!!aiNote && (
              <Alert severity={aiNote.kind} onClose={() => setAiNote(null)} sx={{ mt: 1.25, borderRadius: '14px', alignItems: 'center' }}>
                {aiNote.title && <Typography sx={{ fontWeight: 400, fontSize: 15 }}>{aiNote.title}</Typography>}
                <Typography sx={{ fontSize: 14.5 }}>{aiNote.text}</Typography>
              </Alert>
            )}
            {/* No conversation under the box (client 2026-12-09): the picks
                show below; an answer to a question comes as a message. */}
            {true ? (
              // In line with the heading's words, after the step number (client 2026-12-10).
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mt: small ? 1.25 : 1, ml: 5.25 }}>
                <Typography variant="body2" color="text.secondary">Examples:</Typography>
                {examples.map((ex) => (
                  <Button key={ex} size="small" onClick={() => send(ex)} sx={{ ...pill(false), '&&': { minHeight: small ? 28 : 30, height: small ? 28 : 30, py: 0, px: small ? 1.1 : 1.5, fontSize: small ? '0.82rem' : '0.88rem' } }}>{ex}</Button>
                ))}
              </Box>
            ) : (
              // The conversation so far, right under the box.
              <Box ref={threadRef} aria-live="polite" sx={{ mt: 2, maxHeight: small ? 200 : 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1, pr: 0.5 }}>
                {messages.map((m, i) => {
                  const mine = m.role === 'user';
                  return (
                    <Box key={i} sx={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start', gap: 1 }}>
                      {!mine && <Avatar sx={{ width: 28, height: 28, bgcolor: '#1b4f72' }}><AutoAwesomeIcon sx={{ fontSize: 16 }} /></Avatar>}
                      <Box sx={{ maxWidth: '78%', px: 1.5, py: 0.9, borderRadius: '14px', bgcolor: mine ? '#1b4f72' : '#f1f4f8', color: mine ? '#fff' : 'text.primary', whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.5 }}>
                        {m.text}
                      </Box>
                    </Box>
                  );
                })}
                {asking && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.secondary', pl: 4.5 }}>
                    <CircularProgress size={14} /><Typography variant="body2">Finding the best answer…</Typography>
                  </Box>
                )}
              </Box>
            )}
          </Box>

          {/* 2. Or choose preferences: groups side by side, then one button. */}
          <Box sx={{ ...card, px: { xs: 2, md: small ? 2 : 2.5 }, py: { xs: 1.75, md: small ? 1.5 : 2 }, flex: '1 1 auto', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: small ? 1.25 : 0.5 }}>
              {step(2)}
              <Typography sx={{ fontSize: small ? 17 : 19, color: '#16324a', flex: 1 }}>{forShopper ? 'Or choose your preferences' : 'Or choose the consumer’s preferences'}</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ ml: 5.25, mb: 1.25, display: small ? 'none' : 'block' }}>
              Tick as many as you like. Nothing ticked shows the best products overall.
            </Typography>
            {groups.length === 0 ? (
              <Typography color="text.secondary">No products yet. Add products on the Products page first.</Typography>
            ) : (
              <>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: small ? 1 : 1.75, ml: { xs: 0, md: 5.25 } }}>
                  {(small ? [['gender', 'body'], ['budget', 'style'], ['age'], ['colour'], ['category'], ['material']] : [['gender', 'body', 'budget'], ['age'], ['colour'], ['category'], ['style', 'material']]).map((keys) => (
                    <Box key={keys[0]} sx={{ display: 'flex', flexWrap: 'wrap', columnGap: { xs: 2.5, md: 4 }, rowGap: 1 }}>
                      {inRow(keys).map((g, i) => renderGroup(g, i === 0))}
                    </Box>
                  ))}
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mt: 'auto', pt: small ? 1 : 1.5, borderTop: '1px solid #eef0f3' }}>
                  <Typography color="text.secondary" sx={{ flex: '1 1 240px' }}>
                    {chosen.length ? `Chosen: ${chosen.map((c) => c.label).join(', ')}` : 'Nothing chosen yet.'}
                  </Typography>
                  {chosen.length > 0 && <Button onClick={() => setPrefs(EMPTY)}>Clear all</Button>}
                  <Button variant="contained" startIcon={<AutoAwesomeIcon />} onClick={() => setShown(true)} sx={{ px: 3 }}>
                    {chosen.length ? 'Show matching products' : 'Show the best products'}
                  </Button>
                </Box>
              </>
            )}
          </Box>
          </Box>
        </>
      )}

      {/* The picks, in a window. A chosen chip can be removed here; the picks
          change at once. */}
      {/* One fixed size, however many products a page shows (client 2026-12-04). */}
      <Dialog open={shown} onClose={() => setShown(false)} maxWidth="md" fullWidth PaperProps={{ sx: { height: 'min(90vh, 780px)' } }}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
          <Box sx={{ flex: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <AutoAwesomeIcon sx={{ color: '#2a78bd' }} />
              {chosen.length ? (forShopper ? 'Best matches for you' : 'Best matches for these preferences') : 'The best products overall'}
            </Box>
            {chosen.length > 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap', mt: 1 }}>
                {chosen.map((c) => (
                  <Button key={`${c.group}-${c.k}`} size="small" onClick={() => toggle(c.group, c.k)} aria-label={`Remove ${c.label}`}
                    endIcon={<CloseIcon sx={{ fontSize: 14 }} />} sx={{ ...pill(true), minHeight: 28, fontSize: '0.85rem', px: 1.25 }}>
                    {c.label}
                  </Button>
                ))}
              </Box>
            )}
          </Box>
          {/* The pages next to the close button (client 2026-12-10). */}
          {results.length > PICKS_PAGE && (
            <Pagination count={Math.ceil(results.length / PICKS_PAGE)} page={Math.min(pickPage, Math.ceil(results.length / PICKS_PAGE))} onChange={(e, n) => setPickPage(n)} color="primary" shape="rounded" size="small" sx={{ alignSelf: 'center', mr: 0.5 }} />
          )}
          <IconButton onClick={() => setShown(false)} aria-label="Close"><CloseIcon /></IconButton>
        </DialogTitle>
        {/* Small laptops: two rows that fill the dialog, so it needs no
            scrolling; the pictures take the height that is left (client 2026-12-06). */}
        <DialogContent dividers sx={{ bgcolor: '#f6f8fb', ...(small ? { overflow: 'hidden', display: 'flex', flexDirection: 'column', py: 1.25 } : {}) }}>
          {results.length === 0 ? (
            <Typography color="text.secondary">{products.length ? 'No product fits this person yet. Please choose another age or untick a choice.' : 'No products yet. Add products on the Products page first.'}</Typography>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0,1fr))', sm: 'repeat(3, minmax(0,1fr))', md: 'repeat(4, minmax(0,1fr))' }, gap: 0.75, ...(small ? { flex: 1, minHeight: 0, gridTemplateRows: 'repeat(2, minmax(0,1fr))' } : {}) }}>
              {results.slice((pickPage - 1) * PICKS_PAGE, pickPage * PICKS_PAGE).map(({ p, score, why }, i) => {
                const img = (p.images && p.images[0]) || p.image;
                return (
                  // Picture tiles as the app's category tiles (client 2026-12-10):
                  // a small gap, no text under the picture, the match at the
                  // top right; the name shows on hover.
                  <Tooltip key={p._id || i} title={`${p.name || 'Product'} · ${priceText(p)}${why.length ? ` · ${why.join(' · ')}` : ''}`} placement="top">
                  <Box component="button" type="button" onClick={() => { if (onViewProduct) { onViewProduct(p); return; } setViewing(p); if (onSelectProduct) onSelectProduct(p); }} aria-label={`View ${p.name || 'product'}, ${score}% match`} aria-pressed={!!selectedId && String(p._id) === String(selectedId)}
                    sx={{ position: 'relative', bgcolor: '#eef1f4', borderRadius: '14px', boxShadow: '0 2px 8px rgba(31,51,97,0.06)', overflow: 'hidden', border: 0, minHeight: 0, outline: selectedId && String(p._id) === String(selectedId) ? '3px solid #1b4f72' : 'none', outlineOffset: '-3px', p: 0, cursor: 'pointer', font: 'inherit', '&:hover': { boxShadow: '0 8px 20px rgba(31,51,97,0.16)' }, ...(small ? {} : { aspectRatio: '4 / 5' }) }}>
                    {img && <Box component="img" src={getFileUrl(img)} alt="" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                    <Box sx={{ position: 'absolute', top: 8, right: 8, px: 1, height: 24, borderRadius: '12px', display: 'flex', alignItems: 'center', bgcolor: 'rgba(255,255,255,0.94)', fontSize: 12.5, color: '#16324a', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
                      {score}% match
                    </Box>
                  </Box>
                  </Tooltip>
                );
              })}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{forShopper ? 'Click a product to see its details.' : 'Click a product to see its page as the consumer sees it.'}</Typography>
          <Button variant="outlined" onClick={() => setShown(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <ProductPreviewDialog open={!!viewing} onClose={() => setViewing(null)} productInfo={viewing} />
    </Box>
  );
}
