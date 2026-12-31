import { createTheme, responsiveFontSizes } from '@mui/material/styles';

// Shared visual language with the Yometel DPP mobile app:
// dark-navy palette on a soft light-blue canvas, rounded cards, soft blue shadows.
//
// Readability rules (older users, laptops + iPads): everything is large and
// there is little of it per page — body text 17px, nothing smaller than
// ~14.5px, real bold for headings, secondary text dark enough to pass WCAG
// AA, and 48px targets everywhere (not only on touch screens).
const navy = '#1b4f72';     // dark navy (primary — matches app top bar/icons/fonts)
const navyDark = '#123a56'; // darkest navy (hover / gradient dark stop)
const blue = '#4a96dd';     // lighter azure (gradient light stop / accents)
const gray = '#51617a';     // secondary text — darkened from #6b7a93 for contrast
const buttonBlue = '#2f80c8';     // button blue (canonical app blue)
const buttonBlueDark = '#256aa8'; // button hover
const bg = '#eef1f5';       // light gray canvas (HIG web design)
const border = '#dfe5ec';

// Laptop-only density: below this width, AND only with a precise pointer
// (mouse/trackpad), buttons/inputs/tabs get a little denser so 1280x720 and
// 1366x768 screens fit more. Touch screens (iPads in landscape are 1024–1366
// wide too) never shrink — they get the large touch sizes below instead.
export const COMPACT_MAX_WIDTH = 1366;
// The menu's chosen-item gradient, also on the chosen tab (client 2026-12-09).
export const TAB_GRADIENT = 'linear-gradient(135deg,#2a78bd,#1b4f72)';
// One corner for every card on every page (client 2026-12-09).
export const CARD_RADIUS = '24px';
// One button size everywhere (client 2026-12-09).
export const BTN_H = 44;
// A dark blue outlined button (client 2026-12-16): white, a navy line and
// navy words. Used for the side actions next to a filled button and on page
// cards, e.g. <Button variant="outlined" sx={NAVY_OUTLINED}>. Also used for
// the chosen choice of a ToggleButtonGroup (NAVY_OUTLINED_TOGGLE).
export const NAVY_OUTLINED = {
  color: navy,
  backgroundColor: '#ffffff',
  border: `1.5px solid ${navy}`,
  '&:hover': { backgroundColor: 'rgba(27,79,114,0.06)', border: `1.5px solid ${navy}` },
  '&.Mui-disabled': { color: 'rgba(27,79,114,0.4)', border: '1.5px solid rgba(27,79,114,0.3)', backgroundColor: '#ffffff' },
};
export const NAVY_OUTLINED_TOGGLE = {
  '& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover': {
    color: navy,
    backgroundColor: '#ffffff',
    boxShadow: `inset 0 0 0 1.5px ${navy}`,
  },
};
const BUTTON_BASE = {
  borderRadius: 999,
  textTransform: 'none',
  fontWeight: 400,
  fontSize: '1rem',
  lineHeight: 1.2,
  height: BTN_H,
  minHeight: BTN_H,
  paddingInline: 22,
  paddingBlock: 0,
  whiteSpace: 'nowrap',
  '& .MuiButton-startIcon > *:nth-of-type(1), & .MuiButton-endIcon > *:nth-of-type(1)': { fontSize: 20 },
};
export const compactMediaQuery = `@media (max-width:${COMPACT_MAX_WIDTH}px) and (pointer: fine)`;
export const touchMediaQuery = '@media (pointer: coarse)';

const theme = createTheme({
  palette: {
    primary: { main: navy, dark: navyDark, light: blue, contrastText: '#ffffff' },
    secondary: { main: gray, dark: '#3f4d62', contrastText: '#ffffff' },
    info: { main: '#2f6fb0', contrastText: '#ffffff' },
    success: { main: '#1b4f72' },
    error: { main: '#1b4f72' },
    warning: { main: '#1b4f72' },
    background: { default: bg, paper: '#ffffff' },
    text: { primary: '#1c1c1e', secondary: '#5f6b78', disabled: '#8a95a1' },
    divider: border,
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",system-ui,Roboto,sans-serif',
    fontSize: 16,
    // Titles and content in a light weight (client 2026-12-03: no heavy
    // titles or text); buttons, tabs, chips and typed text stay regular.
    fontWeightLight: 300,
    fontWeightRegular: 300,
    fontWeightMedium: 300,
    fontWeightBold: 300,
    h1: { fontWeight: 300 },
    h2: { fontWeight: 300 },
    h3: { fontWeight: 300 },
    h4: { fontWeight: 300 },
    h5: { fontWeight: 300, fontSize: '1.9rem' },
    h6: { fontWeight: 300, fontSize: '1.35rem' },
    subtitle1: { fontWeight: 300, fontSize: '1.15rem' },
    subtitle2: { fontWeight: 300, fontSize: '1.02rem' },
    body1: { fontWeight: 300, fontSize: '1.0625rem', lineHeight: 1.6 },
    body2: { fontWeight: 300, fontSize: '1rem', lineHeight: 1.55 },
    caption: { fontSize: '0.9rem', fontWeight: 300, lineHeight: 1.45 },
    overline: { fontSize: '0.85rem', fontWeight: 300, letterSpacing: '0.06em' },
    button: { textTransform: 'none', fontWeight: 400, fontSize: '1.0625rem' },
  },
  components: {
    // App-wide scrollbars in the brand blue (#428acb) on a
    // light blue track — same as the mobile app's web build
    // (app/public/index.html).
    MuiCssBaseline: {
      styleOverrides: {
        // No bold anywhere (client 2026-12-02), even in plain HTML.
        'b, strong, th, h1, h2, h3, h4, h5, h6, .leaflet-container b': { fontWeight: 300 },
        // Typed text stays regular, so it reads clearly.
        'input, textarea, select': { fontWeight: 400 },
        '*': { scrollbarWidth: 'thin', scrollbarColor: '#428acb #e6eef8' },
        '*::-webkit-scrollbar': { width: 10, height: 10 },
        '*::-webkit-scrollbar-track': { background: '#e6eef8' },
        '*::-webkit-scrollbar-thumb': { backgroundColor: '#428acb', borderRadius: 8, border: '2px solid #e6eef8' },
        '*::-webkit-scrollbar-thumb:hover': { backgroundColor: '#356fa6' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        // One button on every page (client 2026-12-09): the same height,
        // round ends, type size and icon size, small or not.
        root: BUTTON_BASE,
        sizeSmall: BUTTON_BASE,
        sizeLarge: BUTTON_BASE,
        // Filled buttons use the app's button gradient (GradientButton.tsx:
        // light azure to navy, top-left to bottom-right). Disabled buttons
        // drop it so MUI's grey shows.
        containedPrimary: {
          backgroundColor: navy,
          backgroundImage: 'linear-gradient(135deg, #2a78bd 0%, #1b4f72 100%)',
          boxShadow: '0 6px 16px rgba(27,79,114,0.24)',
          color: '#ffffff',
          '&:hover': { backgroundColor: navyDark, backgroundImage: `linear-gradient(135deg, ${buttonBlueDark} 0%, ${navyDark} 100%)` },
          '&.Mui-disabled': { backgroundImage: 'none' },
        },
        containedError: {
          backgroundImage: 'linear-gradient(135deg, #1b4f72 0%, #1b4f72 100%)',
          '&:hover': { backgroundImage: 'linear-gradient(135deg, #1b4f72 0%, #1b4f72 100%)' },
          '&.Mui-disabled': { backgroundImage: 'none' },
        },
        containedSuccess: {
          backgroundImage: 'linear-gradient(135deg, #1b4f72 0%, #1b4f72 100%)',
          '&:hover': { backgroundImage: 'linear-gradient(135deg, #1b4f72 0%, #123a56 100%)' },
          '&.Mui-disabled': { backgroundImage: 'none' },
        },
        // Secondary buttons: a soft grey capsule (HIG "tinted" style).
        outlinedPrimary: {
          color: '#1c1c1e',
          border: 0,
          backgroundColor: 'rgba(120,120,128,0.13)',
          '&:hover': { border: 0, backgroundColor: 'rgba(120,120,128,0.2)' },
          '&.Mui-disabled': { border: 0 },
        },
        textPrimary: {
          color: buttonBlueDark,
          '&:hover': { backgroundColor: 'rgba(47,128,200,0.08)' },
        },
      },
    },
    // Tabs (client 2026-12-30, easy to see): dark words on a coloured track
    // with a line round it; the chosen one a filled gradient pill. A page's own
    // tabs over the content turn round: a white pill on the gradient track
    // (pages/index.js, #page-tabs).
    MuiTabs: {
      styleOverrides: {
        root: {
          minHeight: 0, display: 'inline-flex', maxWidth: '100%', flexShrink: 0, borderRadius: 26, padding: 4,
          backgroundColor: 'var(--y-track)', boxShadow: 'inset 0 0 0 1px rgba(27,79,114,0.16)',
        },
        indicator: { display: 'none' },
        flexContainer: { gap: 3 },
        scrollButtons: { width: 28, borderRadius: 14, color: navy },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontSize: '1.0625rem',
          fontWeight: 400,
          minHeight: 42,
          minWidth: 0,
          borderRadius: 21,
          padding: '6px 24px',
          color: navy,
          [compactMediaQuery]: { padding: '6px 18px', minHeight: 40, fontSize: '1rem' },
          '&:hover': { backgroundColor: 'rgba(255,255,255,0.6)' },
          '&.Mui-selected': {
            backgroundImage: TAB_GRADIENT,
            color: '#ffffff',
            boxShadow: '0 4px 12px rgba(27,79,114,0.35)',
          },
          '&.Mui-selected:hover': { backgroundImage: 'linear-gradient(135deg,#256aa8,#123a56)' },
          '&.Mui-disabled': { color: 'rgba(60,60,67,0.45)' },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        sizeMedium: {
          padding: 12,
          [compactMediaQuery]: { padding: 10 },
        },
        sizeSmall: {
          padding: 6,
          [touchMediaQuery]: { padding: 10 },
        },
      },
    },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 24 }, outlined: { borderColor: 'transparent' } } },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 24,
          border: 0,
          boxShadow: '0 1px 2px rgba(18,58,86,0.04)',
        },
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        // Applied to the root <header> — keep in sync with the AppBar `sx` in
        // pages/index.js (this override otherwise wins over an inline `sx`).
        colorPrimary: {
          backgroundImage: 'linear-gradient(90deg, #4584db 0%, #4585db 60%, #4787d1 100%)',
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          fontSize: '1.0625rem',
          backgroundColor: '#ffffff',
          [compactMediaQuery]: { fontSize: '1rem' },
        },
        input: {
          [compactMediaQuery]: { paddingTop: 12.5, paddingBottom: 12.5 },
        },
      },
    },
    MuiInputLabel: { styleOverrides: { root: { fontSize: '1.0625rem' } } },
    MuiFormHelperText: { styleOverrides: { root: { fontSize: '0.92rem', marginTop: 4 } } },
    MuiMenuItem: {
      styleOverrides: {
        root: { minHeight: 48, fontSize: '1.0625rem' },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 400, fontSize: '0.92rem', borderRadius: 999 }, outlined: { borderColor: 'transparent', backgroundColor: 'rgba(120,120,128,0.12)' } } },
    MuiTooltip: {
      styleOverrides: { tooltip: { backgroundColor: navy, fontSize: 14, borderRadius: 8, padding: '6px 10px' } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { fontSize: '1rem', paddingTop: 13, paddingBottom: 13, borderBottomColor: '#eef0f2' },
        head: { fontWeight: 400, color: '#5f6b78', fontSize: '0.875rem' },
      },
    },
    MuiDataGrid: {
      styleOverrides: {
        root: { fontSize: '1rem', border: 0, borderRadius: 24, overflow: 'hidden', backgroundColor: '#ffffff', boxShadow: '0 1px 2px rgba(18,58,86,0.06)', '& .MuiDataGrid-columnHeaders': { backgroundColor: '#f6f8fb' }, '& .MuiDataGrid-cell': { borderBottomColor: '#eef0f2' } },
        columnHeaderTitle: { fontWeight: 400, color: '#5f6b78', fontSize: '0.875rem' },
      },
    },
    // One table look everywhere (client 2026-12-04): a pale gray band for the column names.
    MuiTableHead: { styleOverrides: { root: { backgroundColor: '#f6f8fb' } } },
    MuiAlert: { styleOverrides: { root: { fontSize: '1rem' } } },
    // Unified dialog look across the admin panel: rounded card + gradient header bar.
    MuiDialog: {
      styleOverrides: {
        // Centred glass sheet (design WEB_* dialogs).
        paper: { borderRadius: 28, overflow: 'hidden', boxShadow: '0 24px 60px rgba(18,40,60,0.28)' },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          backgroundColor: '#ffffff',
          color: '#1c1c1e',
          fontWeight: 300,
          fontSize: 22,
          padding: '22px 28px 6px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          [compactMediaQuery]: { fontSize: 18, padding: '12px 20px' },
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: '14px 24px 22px',
          gap: 12,
          borderTop: 0,
          '& > :not(:first-of-type)': { marginLeft: 0 },
          [compactMediaQuery]: { padding: '10px 20px 14px' },
        },
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        // Re-add top padding under the gradient header so floating field labels aren't clipped.
        root: {
          '.MuiDialogTitle-root + &': { paddingTop: 24 },
          [compactMediaQuery]: {
            padding: '14px 20px',
            '.MuiDialogTitle-root + &': { paddingTop: 20 },
          },
        },
      },
    },
  },
});

// Scales the heading variants between breakpoints so they stay proportionate
// from 1280x720 laptops up to 2560px displays. Body/caption sizes are fixed
// above so they never shrink below the readable minimum.
export default responsiveFontSizes(theme, { breakpoints: ['sm', 'md', 'lg', 'xl'], factor: 2, variants: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] });
