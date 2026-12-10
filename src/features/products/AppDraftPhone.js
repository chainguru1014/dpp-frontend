import React, { useCallback, useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { APP_URL, onPreviewPageRequest, previewQuery, usePreviewFrame, usePreviewPages } from './previewPages';
import PreviewPageTabs from './PreviewPageTabs';

// The real consumer app in a phone frame. With `productId` it shows that
// saved product (/preview/<product>[/<item>]); without, the product being
// edited and not saved yet (/preview/draft): this sends it the product on
// every change (window.postMessage).
// The iframe address is set once; pages change by message (usePreviewFrame),
// so switching is quick and the tabs follow what the phone shows.
// `preview`: a usePreviewFrame() owned by the parent (its tabs elsewhere);
// without it the phone keeps its own and shows its tabs above (showViews).
export function PhoneFrame({ preview, src, width, onLoad }) {
  const inner = width - 20;
  const scale = inner / 390;
  return (
    <Box sx={{ width, height: Math.round(844 * scale) + 20, flexShrink: 0, borderRadius: '44px', bgcolor: '#111', p: '10px', boxShadow: '0 18px 40px rgba(18,58,86,0.25)' }}>
      <Box sx={{ width: inner, height: Math.round(844 * scale), borderRadius: '34px', overflow: 'hidden', bgcolor: '#fff', position: 'relative' }}>
        <Box
          component="iframe"
          ref={preview.frame}
          key={src}
          title="Consumer app preview"
          src={src}
          onLoad={onLoad}
          sx={{ border: 0, width: 390, height: 844, transform: `scale(${scale})`, transformOrigin: '0 0', display: 'block' }}
        />
        {/* The app's top bar (Back, bell) and bottom tab bar do nothing in a
            preview (client 2026-12-09): clear covers take their clicks. */}
        {/* Details (and its tabs) and the Brand page's Back / Share work;
            the app's own bars on Product and Summary, and its bottom tab
            bar elsewhere, do not (client 2026-12-09). */}
        {/* On the photos (grid or one photo) Back works: it returns to the card. */}
        {((preview.view === 'product' && !preview.section) || preview.view === 'summary') && (
          <Box aria-hidden sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: Math.ceil(56 * scale), cursor: 'default' }} />
        )}
        {preview.view !== 'detail' && (
          <Box aria-hidden sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.ceil(64 * scale), cursor: 'default' }} />
        )}
      </Box>
    </Box>
  );
}

export const previewSrc = (productId, qrcodeId, startView) => (
  productId
    ? `${APP_URL}/preview/${encodeURIComponent(productId)}${qrcodeId != null && qrcodeId !== '' ? `/${encodeURIComponent(qrcodeId)}` : ''}${previewQuery(startView, '')}`
    : `${APP_URL}/preview/draft${previewQuery(startView, '')}`
);

export default function AppDraftPhone({ product, productId, qrcodeId, width = 300, preview: outer, showViews = true }) {
  const pages = usePreviewPages();
  const own = usePreviewFrame('product');
  const preview = outer || own;
  const src = previewSrc(productId, qrcodeId, preview.startView);

  const send = useCallback(() => {
    if (productId) return;
    try {
      // JSON round trip: only plain data crosses into the frame.
      preview.frame.current?.contentWindow?.postMessage({ type: 'dpp-draft', product: JSON.parse(JSON.stringify(product || {})) }, APP_URL);
    } catch (e) { /* frame not ready yet */ }
  }, [product, productId, preview.frame]);

  // The design editor's "show this page" (only when the phone is elsewhere,
  // so a slider drag does not reload the page on every step).
  const at = useRef({ view: preview.view, section: preview.section });
  at.current = { view: preview.view, section: preview.section };
  const { go } = preview;
  useEffect(() => onPreviewPageRequest((view, section) => {
    if (at.current.view === view && (!section || at.current.section === section)) return;
    go(view, section);
  }), [go]);

  // On every change, and whenever the app (re)loads and asks for it.
  useEffect(() => { send(); }, [send]);
  useEffect(() => {
    const onMessage = (e) => {
      if (e.source === preview.frame.current?.contentWindow && e.data?.type === 'dpp-draft-ready') send();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [send, preview.frame]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
      {showViews && !outer && (
        <PreviewPageTabs pages={pages} view={preview.view} onView={(v) => preview.go(v)} small center />
      )}
      <PhoneFrame preview={preview} src={src} width={width} onLoad={send} />
    </Box>
  );
}
