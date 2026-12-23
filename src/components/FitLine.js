import React, { useLayoutEffect, useRef } from 'react';
import { Typography } from '@mui/material';

// One line of text at any window size (client 2026-12-23): the font
// shrinks from `max` (px) until the words fit the width they have, never
// below `min`. Light type unless `sx` says otherwise.
export default function FitLine({ children, max = 16, min = 11, sx, component = 'div', ...rest }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      el.style.fontSize = `${max}px`;
      const room = el.clientWidth;
      const need = el.scrollWidth;
      if (need > room && room > 0) el.style.fontSize = `${Math.max(min, Math.floor((max * room / need) * 2) / 2)}px`;
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    document.fonts?.ready?.then(fit).catch(() => {});
    return () => ro?.disconnect();
  }, [children, max, min]);
  return (
    <Typography ref={ref} component={component} {...rest}
      sx={{ fontWeight: 300, ...sx, fontSize: max, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'clip', minWidth: 0, maxWidth: '100%' }}>
      {children}
    </Typography>
  );
}
