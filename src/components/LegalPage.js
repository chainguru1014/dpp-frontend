import React, { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import PageHeader from './PageHeader';
import { PRIVACY_URL, TERMS_URL, LEGAL_URL } from '../constants/legal';

// Privacy policy, Terms of use and Legal notice inside the admin layout, with
// the same left bar and top bar as every other page (client 2026-12-21). The
// texts stay in one place, the app site's pages: shown in a frame, where they
// hide their own header and footer (see app/public/*.html, "embed").
export const LEGAL_PAGES = {
  privacy: { title: 'Privacy policy', url: PRIVACY_URL, description: 'How Yometel collects, uses and protects personal data.' },
  terms: { title: 'Terms of use', url: TERMS_URL, description: 'The terms for using Yometel DPP.' },
  legal: { title: 'Legal notice', url: LEGAL_URL, description: 'The provider of Yometel DPP and how to contact us.' },
};

const LegalPage = ({ page }) => {
  const info = LEGAL_PAGES[page] || LEGAL_PAGES.privacy;
  const boxRef = useRef(null);
  const [height, setHeight] = useState(480);
  // The frame fills the window below its top, so the page itself never
  // scrolls; the text scrolls inside the frame.
  useEffect(() => {
    const fit = () => {
      const el = boxRef.current;
      if (!el) return;
      const y0 = el.getBoundingClientRect().top;
      setHeight(Math.max(320, Math.floor(window.innerHeight - y0 - 16)));
    };
    fit();
    const t = setTimeout(fit, 300);
    window.addEventListener('resize', fit);
    return () => { clearTimeout(t); window.removeEventListener('resize', fit); };
  }, [page]);

  return (
    <Box>
      <PageHeader title={info.title} description={info.description} />
      <Box ref={boxRef} sx={{ height, borderRadius: '24px', overflow: 'hidden', bgcolor: '#fff', border: '1px solid #e3e7ee' }}>
        <Box
          component="iframe"
          key={info.url}
          src={info.url}
          title={info.title}
          sx={{ width: '100%', height: '100%', border: 0, display: 'block' }}
        />
      </Box>
    </Box>
  );
};

export default LegalPage;
