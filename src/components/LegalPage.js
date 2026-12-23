import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, ButtonBase, CircularProgress, Typography } from '@mui/material';
import useMediaQuery from '@mui/material/useMediaQuery';
import { PRIVACY_URL, TERMS_URL, LEGAL_URL, SUPPORT_URL } from '../constants/legal';
import { CONCIERGE_AGREE, CONCIERGE_LEAD, CONCIERGE_TEXT, CONCIERGE_TITLE } from '../constants/aiConcierge';

// Privacy policy, Terms of use and Legal notice inside the admin layout, with
// the same left bar and top bar as every other page (client 2026-12-21). The
// texts stay in one place, the app site's pages (app/public/*.html): the page
// reads them and draws them in the admin's own type, with the sections listed
// on the left.
export const LEGAL_PAGES = {
  privacy: { title: 'Privacy policy', url: PRIVACY_URL, description: 'How Yometel collects, uses and protects personal data.' },
  terms: { title: 'Terms of use', url: TERMS_URL, description: 'The terms for using Yometel DPP.' },
  legal: { title: 'Legal notice', url: LEGAL_URL, description: 'The provider of Yometel DPP and how to reach us.' },
  // The AI Concierge note from after sign-in, to read again (no buttons;
  // client 2026-12-23).
  privacyPreferences: { title: 'Privacy preferences', url: '', description: 'How the AI Concierge uses your scans and preferences.' },
};

const INK = '#1b1f27';
const MUTED = '#5b6472';
const NAVY = '#1b4f7a';
const BLUE = '#2f80c8';
const LINE = '#e3e7ee';

const cache = {};
const loadPage = async (url) => {
  if (cache[url]) return cache[url];
  // Never an old copy (one saved without the cross-site header would fail),
  // and give up after 15 s instead of waiting for ever.
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 15000);
  const res = await fetch(url, { credentials: 'omit', cache: 'no-store', signal: stop.signal }).finally(() => clearTimeout(timer));
  if (!res.ok) throw new Error(String(res.status));
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  const main = doc.querySelector('main');
  if (!main) throw new Error('no main');
  const updated = (main.querySelector('.updated')?.textContent || '').replace(/^Last updated:\s*/i, '').trim();
  main.querySelectorAll('h1, .updated, script, style').forEach((n) => n.remove());
  cache[url] = { main, updated };
  return cache[url];
};

// Links between the legal pages stay inside the admin panel.
const LOCAL = { '/privacy.html': 'privacy', '/terms.html': 'terms', '/legal.html': 'legal' };

// The page's own text, drawn as React elements: only the tags these pages
// use, never raw HTML.
const draw = (node, key, ctx) => {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1) return null;
  const tag = node.tagName.toLowerCase();
  const kids = () => Array.from(node.childNodes).map((c, i) => draw(c, `${key}.${i}`, ctx));
  switch (tag) {
    case 'h2': {
      const id = `legal-s${ctx.sections.length}`;
      ctx.sections.push({ id, label: node.textContent.replace(/^\d+\.\s*/, '').trim() });
      return <Typography key={key} id={id} component="h2" sx={{ fontSize: 20, fontWeight: 400, color: NAVY, mt: ctx.sections.length === 1 ? 3 : 4.5, mb: 1.25, scrollMarginTop: 16 }}>{kids()}</Typography>;
    }
    case 'h3':
      return <Typography key={key} component="h3" sx={{ fontSize: 16, fontWeight: 400, color: INK, mt: 3, mb: 1 }}>{kids()}</Typography>;
    case 'p':
      return <Typography key={key} component="p" sx={{ fontSize: 15, fontWeight: 300, color: INK, lineHeight: 1.75, my: 1.25 }}>{kids()}</Typography>;
    case 'ul':
    case 'ol':
      return <Box key={key} component={tag} sx={{ pl: 3, my: 1.25, '& > li': { fontSize: 15, fontWeight: 300, color: INK, lineHeight: 1.75, mb: 0.5, pl: 0.5 } }}>{kids()}</Box>;
    case 'li':
      return <li key={key}>{kids()}</li>;
    case 'table': {
      const rows = Array.from(node.querySelectorAll('tr'));
      return (
        <Box key={key} sx={{ my: 2, border: `1px solid ${LINE}`, borderRadius: '16px', overflow: 'hidden' }}>
          <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', '& th, & td': { textAlign: 'left', verticalAlign: 'top', px: 2, py: 1.25, fontSize: 14, lineHeight: 1.6, borderTop: `1px solid ${LINE}` }, '& th': { bgcolor: '#f4f7fb', fontWeight: 400, color: NAVY, borderTop: 0 }, '& td': { fontWeight: 300, color: INK }, '& td:first-of-type': { fontWeight: 400, width: '24%' } }}>
            <tbody>
              {rows.map((tr, r) => (
                <tr key={r}>{Array.from(tr.children).map((cell, c) => (cell.tagName.toLowerCase() === 'th'
                  ? <th key={c}>{Array.from(cell.childNodes).map((n, i) => draw(n, `${key}.${r}.${c}.${i}`, ctx))}</th>
                  : <td key={c}>{Array.from(cell.childNodes).map((n, i) => draw(n, `${key}.${r}.${c}.${i}`, ctx))}</td>))}</tr>
              ))}
            </tbody>
          </Box>
        </Box>
      );
    }
    case 'strong':
    case 'b':
      return <Box key={key} component="strong" sx={{ fontWeight: 500 }}>{kids()}</Box>;
    case 'em':
    case 'i':
      return <em key={key}>{kids()}</em>;
    case 'br':
      return <br key={key} />;
    case 'a': {
      const href = node.getAttribute('href') || '';
      const sx = { color: BLUE, textDecoration: 'underline', textUnderlineOffset: '3px' };
      if (LOCAL[href]) {
        return <Box key={key} component="a" href={`/admin/${LOCAL[href]}`} onClick={(e) => { e.preventDefault(); ctx.open(LOCAL[href]); }} sx={sx}>{kids()}</Box>;
      }
      const to = href === '/support.html' ? SUPPORT_URL : href.startsWith('/') ? `https://dpp.innosynch.com${href}` : href;
      const external = /^https?:/.test(to);
      return <Box key={key} component="a" href={to} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} sx={sx}>{kids()}</Box>;
    }
    default:
      return <React.Fragment key={key}>{kids()}</React.Fragment>;
  }
};

const LegalPage = ({ page, onOpenPage }) => {
  const info = LEGAL_PAGES[page] || LEGAL_PAGES.privacy;
  const [state, setState] = useState({ loading: true });
  const [tries, setTries] = useState(0);
  const boxRef = useRef(null);
  const scrollRef = useRef(null);
  const [height, setHeight] = useState(480);
  // The section list's right edge lines up with the start of the tabs in the
  // top bar, the same on all three tabs (client 2026-12-21).
  const [listW, setListW] = useState(264);
  const [active, setActive] = useState(0);
  // The sections listed beside the text where there is room for both.
  const withList = useMediaQuery('(min-width:1180px)');

  useEffect(() => {
    let on = true;
    // Another tab: never the last tab's text under this tab's title.
    if (!info.url) { setState({ loading: false }); return () => { on = false; }; }
    setState({ loading: true });
    loadPage(info.url)
      .then((d) => { if (on) setState({ loading: false, ...d }); })
      .catch(() => { if (on) setState({ loading: false, failed: true }); });
    return () => { on = false; };
  }, [info.url, tries]);

  // The card fills the window below its top, so the page itself never
  // scrolls; the text scrolls inside the card.
  useEffect(() => {
    const fit = () => {
      const el = boxRef.current;
      if (!el) return;
      const card = el.getBoundingClientRect();
      setHeight(Math.max(320, Math.floor(window.innerHeight - card.top - 16)));
      const tabs = document.querySelector('#toolbar-tabs .MuiTabs-root') || document.getElementById('toolbar-tabs');
      const x = tabs ? tabs.getBoundingClientRect().left : 0;
      if (x > card.left) setListW(Math.max(220, Math.min(360, Math.round(x - card.left))));
    };
    fit();
    const t = setTimeout(fit, 300);
    window.addEventListener('resize', fit);
    return () => { clearTimeout(t); window.removeEventListener('resize', fit); };
  }, [page, state.loading]);

  useEffect(() => { setActive(0); if (scrollRef.current) scrollRef.current.scrollTop = 0; }, [page]);

  const ctx = { sections: [], open: (p) => onOpenPage && onOpenPage(p) };
  const body = state.main ? Array.from(state.main.childNodes).map((n, i) => draw(n, `n${i}`, ctx)) : null;
  const sections = ctx.sections;

  // The section being read is marked in the list.
  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    let at = 0;
    el.querySelectorAll('h2[id^="legal-s"]').forEach((h, i) => { if (h.getBoundingClientRect().top - top < 120) at = i; });
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 4) at = Math.max(0, el.querySelectorAll('h2[id^="legal-s"]').length - 1);
    setActive(at);
  }, []);
  const goTo = (i, id) => {
    const el = scrollRef.current;
    const h = el && el.querySelector(`#${id}`);
    if (h) el.scrollTo({ top: h.offsetTop - 16, behavior: 'smooth' });
    setActive(i);
  };

  return (
    <Box>
      {/* No page header (client 2026-12-23): the top bar and the card
          already name the tab. */}
      <Box ref={boxRef} sx={{ height, display: 'flex', borderRadius: '24px', overflow: 'hidden', bgcolor: '#fff', border: `1px solid ${LINE}` }}>
        {!info.url ? (
          <Box sx={{ flex: 1, minWidth: 0, overflowY: 'auto' }}>
            <Box sx={{ maxWidth: 820, mx: 'auto', px: { xs: 3, md: 5 }, pt: 4, pb: 6 }}>
              <Typography sx={{ fontSize: 13, fontWeight: 400, letterSpacing: 3, color: MUTED }}>WELCOME</Typography>
              <Typography component="h1" sx={{ fontSize: 28, fontWeight: 300, color: INK, lineHeight: 1.3 }}>{CONCIERGE_TITLE}</Typography>
              <Typography sx={{ mt: 3, fontSize: 17, fontWeight: 400, color: NAVY, lineHeight: 1.6 }}>{CONCIERGE_LEAD}</Typography>
              {CONCIERGE_TEXT.map((t) => (
                <Typography key={t} component="p" sx={{ fontSize: 15, fontWeight: 300, color: INK, lineHeight: 1.75, my: 1.25 }}>{t}</Typography>
              ))}
              <Typography component="p" sx={{ mt: 2.5, pt: 2.5, borderTop: `1px solid ${LINE}`, fontSize: 15, fontWeight: 400, color: INK, lineHeight: 1.75 }}>{CONCIERGE_AGREE}</Typography>
            </Box>
          </Box>
        ) : state.loading && !state.main ? (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CircularProgress size={28} /></Box>
        ) : state.failed ? (
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, px: 3, textAlign: 'center' }}>
            <Typography sx={{ fontSize: 16, fontWeight: 300, color: INK }}>The {info.title.toLowerCase()} could not be loaded. Please try again.</Typography>
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button variant="contained" onClick={() => setTries((n) => n + 1)} sx={{ borderRadius: 999, minHeight: 44, px: 3 }}>Try again</Button>
              <Button variant="outlined" component="a" href={info.url} target="_blank" rel="noopener noreferrer" sx={{ borderRadius: 999, minHeight: 44, px: 3 }}>Open in a new tab</Button>
            </Box>
          </Box>
        ) : (
          <>
            {withList && sections.length > 1 && (
              <Box component="nav" aria-label="Sections" sx={{ width: listW, flexShrink: 0, borderRight: `1px solid ${LINE}`, overflowY: 'auto', py: 3, px: 2 }}>
                <Typography sx={{ px: 1.5, mb: 1, fontSize: 12, fontWeight: 400, letterSpacing: '0.06em', textTransform: 'uppercase', color: MUTED }}>On this page</Typography>
                {sections.map((s, i) => (
                  <ButtonBase key={s.id} onClick={() => goTo(i, s.id)} aria-current={i === active ? 'true' : undefined}
                    sx={{ display: 'flex', width: '100%', justifyContent: 'flex-start', textAlign: 'left', borderRadius: 999, px: 1.5, py: 0.75, mb: 0.25, fontFamily: 'inherit',
                      fontSize: 14, lineHeight: 1.4, fontWeight: i === active ? 400 : 300, color: i === active ? NAVY : INK,
                      bgcolor: i === active ? '#eef3f9' : 'transparent', '&:hover': { bgcolor: '#f4f7fb' } }}>
                    {s.label}
                  </ButtonBase>
                ))}
              </Box>
            )}
            <Box ref={scrollRef} onScroll={onScroll} sx={{ flex: 1, minWidth: 0, overflowY: 'auto', position: 'relative' }}>
              <Box sx={{ maxWidth: 820, mx: 'auto', px: { xs: 3, md: 5 }, pt: 4, pb: 6 }}>
                <Typography component="h1" sx={{ fontSize: 28, fontWeight: 300, color: INK, lineHeight: 1.3 }}>{info.title}</Typography>
                {state.updated && (
                  <Typography sx={{ mt: 0.75, fontSize: 14, fontWeight: 300, color: MUTED }}>Last updated {state.updated}</Typography>
                )}
                {body}
              </Box>
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
};

export default LegalPage;
