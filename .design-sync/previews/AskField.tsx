import React, { useState } from 'react';
import { AskField, Box } from '@yometel/dpp-admin';

// The one search / ask box of the admin site: type, or press the microphone
// and speak. Enter asks the AI what was meant (words to search here, or
// another page to open). Rounded, with the search icon at the start.
export const Search = () => {
  const [q, setQ] = useState('');
  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', width: 560 }}>
      <AskField value={q} onChange={setQ} placeholder='e.g. "Camel overcoat"' ariaLabel="Search products" canNavigate={false} />
    </Box>
  );
};

// With words typed.
export const Typed = () => {
  const [q, setQ] = useState('Vellacorte');
  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', width: 560 }}>
      <AskField value={q} onChange={setQ} placeholder="Search companies" ariaLabel="Search companies" canNavigate={false} />
    </Box>
  );
};

// Compact, as in the top bar (42px high).
export const Compact = () => {
  const [q, setQ] = useState('');
  return (
    <Box sx={{ p: 3, bgcolor: 'background.default', width: 420 }}>
      <AskField value={q} onChange={setQ} size="small" placeholder="Search scans" ariaLabel="Search scans" canNavigate={false}
        sx={{ '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }} />
    </Box>
  );
};
