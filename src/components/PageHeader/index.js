import React, { useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import useMediaQuery from '@mui/material/useMediaQuery';
import { reportBarTitle } from './barTitle';
import { Box, CircularProgress, IconButton, ListItemIcon, Menu, MenuItem, Tab, Tabs, Tooltip, Typography } from '@mui/material';
import PageHeaderContext from './PageHeaderContext';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

// The top of every admin page, always the same: a large title, one short
// line saying what the page is for, the page's one main button (`actions`)
// and, behind a "⋯" button, everything else you can do here (`moreActions`:
// [{ label, icon, onClick, disabled }]). Longer explanations belong in the
// page help (the ? button, see components/PageHelp).
// eslint-disable-next-line no-unused-vars
// `aboveTabs`: shown between the title and the tabs of a shared header
// (e.g. Security's figures, which belong to the page, not to one tab).
const PageHeader = ({ title: ownTitle, description, actions, moreActions, icon, aboveTabs }) => {
  const [anchor, setAnchor] = useState(null);
  const [busy, setBusy] = useState(false);
  const shared = useContext(PageHeaderContext);
  const title = shared?.title || ownTitle;
  const tabs = (shared?.tabs || []).filter(Boolean);
  // No Reload button on any page (client 2026-12-09): pages load fresh data
  // when opened.
  const more = (moreActions || []).filter(Boolean).filter((a) => a.label !== 'Reload');
  // The title shows in the shell's top bar (design WEB_*: no subtitle there);
  // this row keeps only the page's buttons and tabs.
  useEffect(() => { if (title) reportBarTitle(title); }, [title]);
  const hasActions = !!actions || more.length > 0;
  // Wide screens: the buttons and tabs sit in the shell's top bar.
  const wide = useMediaQuery('(min-width:1024px)');
  const [slots, setSlots] = useState({ actions: null, tabs: null });
  useEffect(() => {
    setSlots({ actions: document.getElementById('toolbar-actions'), tabs: document.getElementById('toolbar-tabs') });
  }, []);
  const inBar = (node, slot) => (wide && slots[slot] ? createPortal(node, slots[slot]) : node);

  return (
    <>
    {hasActions && inBar(
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        flexWrap: wide ? 'nowrap' : 'wrap',
        gap: 1,
        // In the top bar: may give way, so the line never breaks.
        ...(wide ? { minWidth: 0, flexShrink: 1 } : {}),
        mb: wide ? 0 : 2.5,
        mt: wide ? 0 : -0.5,
        
      }}
    >
      {(actions || more.length > 0) && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: wide ? 'nowrap' : 'wrap', flexShrink: wide ? 1 : 0, minWidth: 0,
          // The search box first, the buttons on its right (client 2026-12-20).
          '& > .ask-field, & > :has(.ask-field)': { order: -1 } }}>
          {actions}
          {/* One extra action with an icon (e.g. Reload): the icon itself,
              no "More actions" menu; it spins while the action runs. */}
          {more.length === 1 && more[0].icon && (() => {
            const only = more[0];
            const Icon = only.icon;
            const run = async () => {
              if (busy) return;
              setBusy(true);
              try { await only.onClick(); } finally { setBusy(false); }
            };
            return (
              <Tooltip title={only.label}>
                <span>
                  <IconButton aria-label={only.label} onClick={run} disabled={only.disabled || busy}
                    sx={{ bgcolor: wide ? 'rgba(255,255,255,0.16)' : 'rgba(120,120,128,0.13)', color: wide ? '#ffffff' : undefined, border: wide ? '1px solid rgba(255,255,255,0.55)' : 0, width: 42, height: 42 }}>
                    {busy ? <CircularProgress size={20} /> : <Icon />}
                  </IconButton>
                </span>
              </Tooltip>
            );
          })()}
          {(more.length > 1 || (more.length === 1 && !more[0].icon)) && (
            <>
              <Tooltip title="More actions">
                <IconButton
                  aria-label="More actions"
                  aria-haspopup="menu"
                  onClick={(e) => setAnchor(e.currentTarget)}
                  sx={{ bgcolor: wide ? 'rgba(255,255,255,0.16)' : 'rgba(120,120,128,0.13)', color: wide ? '#ffffff' : undefined, border: wide ? '1px solid rgba(255,255,255,0.55)' : 0, width: 42, height: 42 }}
                >
                  <MoreHorizIcon />
                </IconButton>
              </Tooltip>
              <Menu
                anchorEl={anchor}
                open={Boolean(anchor)}
                onClose={() => setAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              >
                {more.map((item) => (
                  <MenuItem
                    key={item.label}
                    disabled={item.disabled}
                    onClick={() => {
                      setAnchor(null);
                      item.onClick();
                    }}
                  >
                    {item.icon && <ListItemIcon><item.icon fontSize="small" /></ListItemIcon>}
                    {item.label}
                  </MenuItem>
                ))}
              </Menu>
            </>
          )}
        </Box>
      )}
    </Box>, 'actions'
    )}
    {aboveTabs && <Box sx={{ mb: 3 }}>{aboveTabs}</Box>}
    {tabs.length > 1 && inBar(
      <Tabs
        value={shared.active}
        onChange={(e, v) => shared.onChange(v)}
        sx={{ mb: wide ? 0 : 3, ml: wide ? 2 : 0 }}
      >
        {tabs.map(([page, label]) => <Tab key={page} value={page} label={label} />)}
      </Tabs>, 'tabs'
    )}
    </>
  );
};

// A page's own segmented tabs, shown in the shell's top bar beside the title
// on wide screens (as Sustainability's Life cycle / ESG), in the page on
// narrow ones. tabs: [[value, label]].
// The theme draws the tabs (gradient on the chosen one, client 2026-12-09).
export const SEGMENT_SX = {};
export function BarTabs({ value, onChange, tabs, label, dense = false }) {
  const wide = useMediaQuery('(min-width:1024px)');
  const [slot, setSlot] = useState(null);
  useEffect(() => { setSlot(document.getElementById('toolbar-tabs')); }, []);
  const node = (
    <Tabs value={value} onChange={(e, v) => onChange(v)} aria-label={label} variant="scrollable" scrollButtons={false}
      sx={{ ...SEGMENT_SX, mb: wide && slot ? 0 : 2, ml: wide && slot ? 2 : 0, maxWidth: '100%', ...(dense ? { '& .MuiTab-root': { px: 1.5, '@media (max-width:1440px)': { px: 1, fontSize: '0.9rem', minHeight: 38 } } } : {}) }}>
      {tabs.map(([v, l]) => <Tab key={v} value={v} label={l} />)}
    </Tabs>
  );
  return wide && slot ? createPortal(node, slot) : node;
}

export default PageHeader;
