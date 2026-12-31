import React, { useState } from 'react';
import {
  Box, Button, Checkbox, FormControlLabel, IconButton, InputAdornment, MenuItem, Slider, Stack, Switch, Tab, Tabs, TextField,
  ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import CircularProgress from '@mui/material/CircularProgress';
import {
  DEFAULT_DPP_THEME, DPP_CHOICES, DPP_FONTS, dppDetailTabLabel,
} from '../../utils/dppTheme';
import { requestPreviewPage } from './previewPages';
import { useBackTrail } from '../../utils/pageBack';

// Where in the app each setting can be seen: the preview phone goes there
// when it changes (client 2026-12-10). Details: '' = any of its tabs.
const ON_OVERVIEW = ['showProductId', 'message'];
const ON_DETAILS = ['cardBg', 'textColor', 'fontFamily', 'textScale', 'cardStyle', 'cardRadius', 'tabStyle', 'detailTabs'];
const showChange = (keys) => {
  if (keys.some((k) => ON_OVERVIEW.includes(k))) requestPreviewPage('detail', 'overview');
  else if (keys.some((k) => ON_DETAILS.includes(k))) requestPreviewPage('detail', '');
  else requestPreviewPage('product', '');
};

// One setting: its name on the left, the control on the right, every row
// the same height and every control the same width (client 2026-12-10).
function SettingRow({ label, hint, children, first }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '150px minmax(0, 1fr)' }, alignItems: 'center', columnGap: 2, rowGap: 0.75, minHeight: 60, py: 1, borderTop: first ? 0 : '1px solid', borderColor: 'divider' }}>
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 400 }}>{label}</Typography>
        {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
      </Box>
      <Box sx={{ minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

// Either/or buttons, as wide as the row.
function Toggle({ value, options, onChange, disabled, label }) {
  return (
    <ToggleButtonGroup exclusive fullWidth size="small" color="primary" value={value} disabled={disabled} aria-label={label}
      onChange={(e, next) => { if (next) onChange(next); }}>
      {options.map((o) => (
        <ToggleButton key={o.value} value={o.value} sx={{ textTransform: 'none', py: 0.75 }}>{o.label}</ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

// A corners slider with its value beside it.
function Corners({ value, max, onChange, disabled, label }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Slider aria-label={label} value={value} min={0} max={max} step={1} disabled={disabled} onChange={(e, v) => onChange(v)} sx={{ flex: 1 }} />
      <Typography variant="body2" color="text.secondary" sx={{ width: 64, textAlign: 'right', flexShrink: 0 }}>{value === 0 ? 'Square' : `${value} px`}</Typography>
    </Box>
  );
}

const TAB_STYLES = [{ value: 'underline', label: 'Line under' }, { value: 'pills', label: 'Tile' }];

// Ready-made looks: a full set of colors and style choices in one click.
const PRESETS = [
  // In capitals: a brand's colour, not to follow the admin's colour theme.
  { name: 'Yometel blue', swatch: ['#1B4F72', '#F4F7FC'], theme: {} },
  {
    name: 'Black & white',
    swatch: ['#111111', '#ffffff'],
    theme: { accent: '#111111', pageBg: '#ffffff', cardBg: '#f5f5f5', textColor: '#222222', buttonText: '#ffffff', headerStyle: 'solid', buttonStyle: 'solid', cardStyle: 'flat', buttonRadius: 0, cardRadius: 0 },
  },
  {
    name: 'Grey',
    swatch: ['#5f6b77', '#f3f4f6'],
    theme: { accent: '#5f6b77', pageBg: '#f3f4f6', cardBg: '#ffffff', textColor: '#374151', buttonText: '#ffffff' },
  },
  {
    name: 'Forest',
    swatch: ['#2e6b4f', '#f3f8f4'],
    theme: { accent: '#2e6b4f', pageBg: '#f3f8f4', cardBg: '#ffffff', textColor: '#2f3d36', buttonText: '#ffffff', buttonRadius: 24, cardRadius: 20 },
  },
  {
    name: 'Sand',
    swatch: ['#8a5a2b', '#fbf6ee'],
    theme: { accent: '#8a5a2b', pageBg: '#fbf6ee', cardBg: '#ffffff', textColor: '#4a3f33', buttonText: '#ffffff', fontFamily: 'serif', headerStyle: 'solid', cardStyle: 'border' },
  },
  {
    name: 'Sunshine',
    swatch: ['#111111', '#feda00'],
    theme: { accent: '#111111', pageBg: '#feda00', cardBg: '#ffffff', textColor: '#222222', buttonText: '#ffffff', headerColor: '#feda00', headerStyle: 'solid', buttonStyle: 'solid', buttonRadius: 30, cardStyle: 'flat' },
  },
  {
    name: 'Midnight',
    swatch: ['#7fb2ff', '#0f172a'],
    theme: { accent: '#7fb2ff', pageBg: '#0f172a', cardBg: '#1e293b', textColor: '#e2e8f0', buttonText: '#0f172a', headerColor: '#0f172a', headerStyle: 'solid', buttonStyle: 'solid', cardStyle: 'flat', tabStyle: 'pills' },
  },
];
// A preset changes the look only — never the brand's own layout or text.
const KEPT_BY_PRESETS = ['heroLayout', 'showProductId', 'blocks', 'sections', 'detailTabs', 'message', 'cta'];

const HEX = /^#[0-9a-fA-F]{6}$/;

// Colour swatch (the browser's own picker) beside the hex value, so it can be
// picked by eye or pasted from the brand guide. `fallback` is the color an
// optional setting follows while it is left empty.
function ColorField({ label, value, onChange, disabled, fallback }) {
  const optional = fallback !== undefined;
  return (
    // The swatch is a small rounded rectangle inside the field, before the
    // hex value (client 2026-12-09: smaller, one tidy box per color).
    <TextField
      label={label}
      fullWidth
      value={value}
      disabled={disabled}
      placeholder={optional ? 'Same as buttons' : undefined}
      InputLabelProps={optional ? { shrink: true } : undefined}
      onChange={(e) => onChange(e.target.value)}
      error={optional ? !!value && !HEX.test(value) : !HEX.test(value)}
      inputProps={{ maxLength: 7 }}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <Box
              component="input"
              type="color"
              value={HEX.test(value) ? value : (fallback || '#000000')}
              disabled={disabled}
              aria-label={`${label} color`}
              onChange={(e) => onChange(e.target.value)}
              sx={{
                width: 36, height: 22, p: 0, border: '1px solid #d5dce5', borderRadius: '6px', bgcolor: 'transparent',
                cursor: disabled ? 'default' : 'pointer', flexShrink: 0, overflow: 'hidden',
                '&::-webkit-color-swatch-wrapper': { p: 0 },
                '&::-webkit-color-swatch': { border: 'none', borderRadius: '5px' },
                '&::-moz-color-swatch': { border: 'none', borderRadius: '5px' },
              }}
            />
          </InputAdornment>
        ),
      }}
    />
  );
}

// A list the brand can reorder and switch on and off, row by row.
function OrderList({ items, labelOf, onChange, disabled, hide = [] }) {
  // Rows in `hide` are not listed (they keep their place in the saved order).
  const shown = items.map((item, i) => i).filter((i) => !hide.includes(items[i].key));
  const move = (index, delta) => {
    const next = [...items];
    const at = shown.indexOf(index) + delta;
    if (at < 0 || at >= shown.length) return;
    const target = shown[at];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  return (
    <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '24px' }}>
      {shown.map((i, row) => { const item = items[i]; return (
        <Box key={item.key} sx={{ display: 'flex', alignItems: 'center', px: 1, borderTop: row ? '1px solid' : 0, borderColor: 'divider' }}>
          <Checkbox
            checked={item.visible}
            disabled={disabled}
            inputProps={{ 'aria-label': `Show ${labelOf(item.key)}` }}
            onChange={(e) => {
              const next = [...items];
              next[i] = { ...item, visible: e.target.checked };
              onChange(next);
            }}
          />
          <Typography sx={{ flex: 1 }} color={item.visible ? 'text.primary' : 'text.disabled'}>{labelOf(item.key)}</Typography>
          <Tooltip title="Move up">
            <span>
              <IconButton size="small" disabled={disabled || row === 0} onClick={() => move(i, -1)} aria-label={`Move ${labelOf(item.key)} up`}>
                <ArrowUpwardIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Move down">
            <span>
              <IconButton size="small" disabled={disabled || row === shown.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${labelOf(item.key)} down`}>
                <ArrowDownwardIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      ); })}
    </Box>
  );
}

// Design controls for the consumer's product page, in four short groups:
// Colors, Style, Layout, Content. `theme` is always a complete, normalized
// theme; every change is reported through `onChange` so the phone preview
// beside it updates as the brand edits.
// Compact buttons that fit next to the ready-made looks heading.
const ROW_BTN = { minWidth: 0 };

export default function DppThemeEditor({ theme, onChange, onSave, onReset, saving, dirty, canEdit = true }) {
  const [group, setGroup] = useState('colours');
  useBackTrail(group, setGroup);
  // Every change shows on the preview at once, on the page where it can be seen.
  const set = (patch) => { onChange({ ...theme, ...patch }); showChange(Object.keys(patch)); };
  const off = !canEdit;
  const openGroup = (v) => {
    setGroup(v);
    if (v === 'colours') requestPreviewPage('product', '');
    if (v === 'layout' || v === 'content') requestPreviewPage('detail', 'overview');
  };

  return (
    <Box>
      {/* The title, its line and the tabs stay put; only the tab's content
          scrolls (client 2026-12-09). */}
      <Box sx={{ position: 'sticky', top: 0, zIndex: 3, bgcolor: '#fff', pt: 0.5, pb: 2, mb: 0.5, mt: -0.5 }}>
      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Design</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {canEdit
          ? 'How your product page looks in the app. It applies to every product of this brand; the preview changes as you edit.'
          : 'How your brand’s product page looks. Only a Supervisor or the company account can change it.'}
      </Typography>

      <Tabs value={group} onChange={(e, v) => openGroup(v)} variant="scrollable" allowScrollButtonsMobile
        // A scroll arrow that can't be used takes no room (it left a gap at the
        // start or end of the tabs; client 2026-12-06).
        sx={{ '& .MuiTabs-scrollButtons.Mui-disabled': { width: 0, minWidth: 0, p: 0, overflow: 'hidden' } }}>
        <Tab value="colours" label="Colours" />
        <Tab value="style" label="Style" />
        <Tab value="layout" label="Layout" />
        <Tab value="content" label="Content" />
      </Tabs>
      </Box>

      {group === 'colours' && (
        <Stack spacing={2.5}>
          <Box>
            {/* The ready-made looks heading, with Undo changes and Back to the
                Yometel look on its right (under it, right-aligned, when the
                column is too narrow for one row). */}
            <Box sx={{ display: 'flex', alignItems: 'center', columnGap: 1, rowGap: 0.5, flexWrap: 'wrap', mb: 1 }}>
              <Typography variant="subtitle2" sx={{ flex: '1 1 auto', whiteSpace: 'nowrap' }}>Ready-made looks</Typography>
              {canEdit && (
                <Box sx={{ display: 'flex', gap: 1, ml: 'auto', flexShrink: 0 }}>
                  {dirty && <Button size="small" onClick={onReset} sx={{ ...ROW_BTN, px: 1 }}>Undo changes</Button>}
                  {/* No "Yometel look" button (client 2026-12-09): it is the first ready-made look. */}
                </Box>
              )}
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {PRESETS.map((preset) => (
                <Button
                  key={preset.name}
                  variant="outlined"
                  size="small"
                  disabled={off}
                  onClick={() => {
                    onChange({
                      ...DEFAULT_DPP_THEME,
                      ...preset.theme,
                      ...Object.fromEntries(KEPT_BY_PRESETS.map((key) => [key, theme[key]])),
                    });
                    showChange([]);
                  }}
                  startIcon={<Box sx={{ width: 18, height: 18, borderRadius: '50%', bgcolor: preset.swatch[0], border: `4px solid ${preset.swatch[1]}`, outline: '1px solid #c5cbd6' }} />}
                >
                  {preset.name}
                </Button>
              ))}
            </Stack>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <ColorField label="Buttons and headings" value={theme.accent} disabled={off} onChange={(v) => set({ accent: v })} />
            <ColorField label="Button text" value={theme.buttonText} disabled={off} onChange={(v) => set({ buttonText: v })} />
            <ColorField label="Page background" value={theme.pageBg} disabled={off} onChange={(v) => set({ pageBg: v })} />
            <ColorField label="Card background" value={theme.cardBg} disabled={off} onChange={(v) => set({ cardBg: v })} />
            <ColorField label="Text" value={theme.textColor} disabled={off} onChange={(v) => set({ textColor: v })} />
            <ColorField label="Top bar" value={theme.headerColor} fallback={theme.accent} disabled={off} onChange={(v) => set({ headerColor: v })} />
          </Box>
          <Typography variant="body2" color="text.secondary">
            Leave Top bar empty to use the button color. Text on the top bar turns dark or white by itself so it stays readable.
          </Typography>
        </Stack>
      )}

      {group === 'style' && (
        // One aligned list (client 2026-12-10): name left, control right.
        <Box>
          <SettingRow first label="Font">
            <TextField select fullWidth size="small" value={theme.fontFamily} disabled={off} onChange={(e) => set({ fontFamily: e.target.value })} inputProps={{ 'aria-label': 'Font' }}>
              {DPP_FONTS.map((f) => <MenuItem key={f.value} value={f.value} sx={{ fontFamily: f.css }}>{f.label}</MenuItem>)}
            </TextField>
          </SettingRow>
          <SettingRow label="Text size">
            <Toggle label="Text size" value={theme.textScale} options={DPP_CHOICES.textScale} disabled={off} onChange={(v) => set({ textScale: v })} />
          </SettingRow>
          <SettingRow label="Top bar">
            <Toggle label="Top bar" value={theme.headerStyle} options={DPP_CHOICES.headerStyle} disabled={off} onChange={(v) => set({ headerStyle: v })} />
          </SettingRow>
          <SettingRow label="Buttons">
            <Toggle label="Buttons" value={theme.buttonStyle} options={DPP_CHOICES.buttonStyle} disabled={off} onChange={(v) => set({ buttonStyle: v })} />
          </SettingRow>
          <SettingRow label="Button corners">
            <Corners label="Button corners" value={theme.buttonRadius} max={30} disabled={off} onChange={(v) => set({ buttonRadius: v })} />
          </SettingRow>
          <SettingRow label="Cards">
            <Toggle label="Cards" value={theme.cardStyle} options={DPP_CHOICES.cardStyle} disabled={off} onChange={(v) => set({ cardStyle: v })} />
          </SettingRow>
          <SettingRow label="Card corners">
            <Corners label="Card corners" value={theme.cardRadius} max={28} disabled={off} onChange={(v) => set({ cardRadius: v })} />
          </SettingRow>
          <SettingRow label="Open tab" hint="Details, at the bottom">
            <Toggle label="Open tab" value={theme.tabStyle} options={TAB_STYLES} disabled={off} onChange={(v) => set({ tabStyle: v })} />
          </SettingRow>
        </Box>
      )}

      {group === 'layout' && (
        <Box>
          <SettingRow first label="Item ID" hint="Under the name on Overview">
            <FormControlLabel
              sx={{ m: 0 }}
              control={<Switch checked={theme.showProductId} disabled={off} onChange={(e) => set({ showProductId: e.target.checked })} />}
              label={theme.showProductId ? 'Shown' : 'Hidden'}
            />
          </SettingRow>
          <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 0.25 }}>Details tabs</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              The tabs at the bottom of Details. Overview is always first; untick a tab to hide it, use the arrows to move it.
            </Typography>
            <OrderList items={theme.detailTabs || []} labelOf={dppDetailTabLabel} disabled={off} onChange={(detailTabs) => set({ detailTabs })} />
          </Box>
        </Box>
      )}

      {group === 'content' && (
        <Stack spacing={3}>
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 0.25 }}>Your message</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              A short note from your brand at the end of Overview in Details, for example a thank-you or your promise.
            </Typography>
            <Stack spacing={2}>
              <TextField label="Title" placeholder="e.g. Thank you for choosing us" value={theme.message.title} disabled={off}
                inputProps={{ maxLength: 80 }}
                onChange={(e) => set({ message: { ...theme.message, title: e.target.value } })} />
              <TextField label="Text" multiline minRows={3} value={theme.message.body} disabled={off}
                inputProps={{ maxLength: 400 }}
                helperText={`${theme.message.body.length}/400`}
                onChange={(e) => set({ message: { ...theme.message, body: e.target.value } })} />
            </Stack>
          </Box>
        </Stack>
      )}

      {/* Own Save only where the page has no Save of its own (the product
          window saves the design with Save changes). */}
      {canEdit && onSave && (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 3 }}>
          <Button variant="contained" onClick={onSave} disabled={saving || !dirty} startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}>
            {saving ? 'Saving…' : dirty ? 'Save design' : 'Design saved'}
          </Button>
        </Stack>
      )}
    </Box>
  );
}
