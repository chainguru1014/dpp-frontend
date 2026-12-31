import React, { useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import useMediaQuery from '@mui/material/useMediaQuery';
import { reportBarTitle } from './barTitle';
import { Box, CircularProgress, IconButton, ListItemIcon, Menu, MenuItem, Tab, Tabs, Tooltip, Typography } from '@mui/material';
import PageHeaderContext from './PageHeaderContext';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

// A place in the shell (pages/index.js) that a page draws into. Found at once
// when the shell is already there, so the page is measured with it in place.
function useSlot(id) {
  const [slot, setSlot] = useState(() => (typeof document === 'undefined' ? null : document.getElementById(id)));
  useEffect(() => { setSlot(document.getElementById(id)); }, [id]);
  return slot;
}
const inSlot = (node, slot) => (slot ? createPortal(node, slot) : node);

// The top of every admin page, always the same: a large title, one short
// line saying what the page is for, the page's one main button (`actions`)
// and, behind a "⋯" button, everything else you can do here (`moreActions`:
// [{ label, icon, onClick, disabled }]). Longer explanations belong in the
// page help (the ? button, see components/PageHelp).
// eslint-disable-next-line no-unused-vars
// `aboveTabs`: shown between the title and the tabs of a shared header
// (e.g. Security's figures, which belong to the page, not to one tab).
const PageHeader = ({ title: ownTitle, description, actions, moreActions, icon, aboveTabs, hideTabs = false }) => {
  const [anchor, setAnchor] = useState(null);
  const [busy, setBusy] = useState(false);
  const shared = useContext(PageHeaderContext);
  const title = shared?.title || ownTitle;
  // No tabs while a product or company is still being chosen (client
  // 2026-12-31): `hideTabs`.
  const tabs = hideTabs ? [] : (shared?.tabs || []).filter(Boolean);
  // No Reload button on any page (client 2026-12-09): pages load fresh data
  // when opened.
  const more = (moreActions || []).filter(Boolean).filter((a) => a.label !== 'Reload');
  // The title shows in the shell's top bar (design WEB_*: no subtitle there);
  // this row keeps only the page's buttons and tabs.
  useEffect(() => { if (title) reportBarTitle(title); }, [title]);
  const hasActions = !!actions || more.length > 0;
  // Wide screens: the buttons sit in the shell's top bar. The tabs sit in
  // the strip at the top left of the content, at every size (client 2026-12-30).
  const wide = useMediaQuery('(min-width:1024px)');
  const actionsSlot = useSlot('toolbar-actions');
  const tabsSlot = useSlot('page-tabs');

  return (
    <>
    {hasActions && inSlot(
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
    </Box>, wide ? actionsSlot : null
    )}
    {aboveTabs && <Box sx={{ mb: 3 }}>{aboveTabs}</Box>}
    {tabs.length > 1 && inSlot(
      <Tabs
        value={shared.active}
        onChange={(e, v) => shared.onChange(v)}
        variant="scrollable"
        scrollButtons={false}
        sx={{ mb: tabsSlot ? 0 : 3 }}
      >
        {tabs.map(([page, label]) => <Tab key={page} value={page} label={label} />)}
      </Tabs>, tabsSlot
    )}
    </>
  );
};

// A page's own tabs, in the strip at the top left of the content on every
// page and window size (client 2026-12-30). tabs: [[value, label, count?]]:
// a count shows in a small round beside the name (nothing for 0).
// The strip draws them on the theme's gradient (pages/index.js, #page-tabs).
export const SEGMENT_SX = {};
// The bars' own colour, in every colour theme (client 2026-12-31).
export const THEME_FILL = 'linear-gradient(135deg, var(--y-bar-a), var(--y-bar-b))';
export function BarTabs({ value, onChange, tabs, label, dense = false }) {
  const slot = useSlot('page-tabs');
  const node = (
    <Tabs value={value} onChange={(e, v) => onChange(v)} aria-label={label} variant="scrollable" scrollButtons={false}
      sx={{ ...SEGMENT_SX, mb: slot ? 0 : 2, maxWidth: '100%', ...(dense ? { '& .MuiTab-root.MuiTab-root': { px: 2, '@media (max-width:1100px)': { px: 1.25, fontSize: '0.9rem' } } } : {}) }}>
      {tabs.map(([v, l, n]) => (
        <Tab key={v} value={v} label={n ? (
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
            {l}
            <Box component="span" sx={{ minWidth: 22, height: 22, px: 0.75, boxSizing: 'border-box', borderRadius: '11px', fontSize: 13, lineHeight: '22px', textAlign: 'center', background: value === v ? THEME_FILL : '#ffffff', color: value === v ? '#ffffff' : '#1b4f72' }}>{n}</Box>
          </Box>
        ) : l} />
      ))}
    </Tabs>
  );
  return inSlot(node, slot);
}

export default PageHeader;
