import React from 'react';
import { Box, Typography } from '@mui/material';
import yometelLogo from '../../assets/yometel-logo-trans.png';
import background1 from '../../assets/background-1.jpg';
import background2 from '../../assets/background-2.jpg';
import background3 from '../../assets/background-3.jpg';

// Background slideshow — steps through the brand photos in a fixed order
// (1 → 3 → 2), cross-fading via opacity over FADE_DURATION_MS, then STOPS on
// the final image (background-2) rather than looping forever.
// Images are pre-compressed JPEGs (~200–700 KB) and preloaded on mount so the
// first frame paints fast and each transition is instant.
const SLIDER_IMAGES = [background1, background3, background2];
const SLIDE_DURATION_MS = 3500;
const FADE_DURATION_MS = 900;

// Only the LAST slide the slideshow settles on and stays (background-2, the
// boutique interior — index 2 of SLIDER_IMAGES below, since the order is
// 1 -> 3 -> 2) is bright enough that white text/logo becomes hard to read.
// The first two slides shown (background-1's dark forest, then
// background-3's alpine lake) keep the current white styling unchanged —
// explicit "for 1st and 2nd image showing case, keep current UI color"
// feedback. Exposed via context so every card (AuthPage, AudienceToggle,
// StaffLoginPage, AiConciergeConsentPage) can swap to dark-blue text/logo
// only while this one slide is showing, without each one re-deriving which
// slide index that is.
const AuthShellBrightContext = React.createContext(false);
export const useAuthShellBright = () => React.useContext(AuthShellBrightContext);

// AuthPage and AiConciergeConsentPage (Privacy Preferences) are two
// SEPARATE conditional early-returns in pages/index.js's render — not a
// single persistent tree — so each one mounting its own <AuthShell> used to
// reset the slideshow back to slide 1 every time Privacy Preferences was
// opened or closed, instead of continuing wherever it was. Callers that need
// the slideshow to persist across that swap call this hook ONCE in their own
// stable parent (pages/index.js) and pass the result down as AuthShell's
// `activeSlide` prop; AuthShell falls back to managing its own internal
// slide when no `activeSlide` prop is given (e.g. StaffLoginPage, which
// mounts standalone and has no such swap to persist across).
export function useAuthBackgroundSlide() {
  const [activeSlide, setActiveSlide] = React.useState(0);

  React.useEffect(() => {
    SLIDER_IMAGES.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  React.useEffect(() => {
    if (activeSlide >= SLIDER_IMAGES.length - 1) return undefined;
    const id = setTimeout(() => setActiveSlide((i) => i + 1), SLIDE_DURATION_MS);
    return () => clearTimeout(id);
  }, [activeSlide]);

  return activeSlide;
}

// Cochin is a macOS/iOS system serif — falls through to the nearest
// look-alikes on Windows/Linux/Android, where it isn't installed.
// Georgia first so every computer (Mac included) shows the same face.
const taglineFontFamily = 'Georgia, "Times New Roman", Times, serif';

// Fluid size for the flanking taglines: was a fixed 1.15rem regardless of
// viewport, so it read oversized at 1280x720 and even at 1920x1080. Scales
// continuously with viewport width instead of jumping at breakpoints —
// 0.6rem at <=1280px wide, 0.7rem at 1920px, capping at 0.8rem by 2560px+
// (70% of the original 0.85/1/1.15rem scale, per request).
// Readable at every size (was 0.6rem ≈ 10px at 1280px wide).
const taglineFontSize = 'clamp(1.15rem, calc(0.7rem + 0.7vw), 1.9rem)';

// A thin line with a small diamond in the middle.
export const DiamondRule = ({ sx }) => (
  <Box aria-hidden sx={{ display: 'flex', alignItems: 'center', gap: 1, my: 2, flexShrink: 0, ...sx }}>
    <Box sx={{ flex: 1, height: '1px', bgcolor: '#d8dee8' }} />
    <Box sx={{ width: 6, height: 6, transform: 'rotate(45deg)', bgcolor: '#4a96dd' }} />
    <Box sx={{ flex: 1, height: '1px', bgcolor: '#d8dee8' }} />
  </Box>
);

// The logo painted in the theme's own colour (the picture is its shape).
export const ThemedLogo = ({ width = 170, sx }) => (
  <Box role="img" aria-label="Yometel" sx={{
    width, aspectRatio: '220 / 50', mx: 'auto', bgcolor: '#1b4f72', flexShrink: 0,
    WebkitMask: `url(${yometelLogo}) center/contain no-repeat`, mask: `url(${yometelLogo}) center/contain no-repeat`, ...sx,
  }} />
);

// Shared visual shell for every sign-in surface (consumer/brand AuthPage,
// the Staff Login page, and the AI Concierge consent/privacy-preferences
// page) — same background, flanking taglines, and card frame everywhere.
// Card background is deliberately near-transparent so the photo shows
// through. Only the card's inner content (the actual form) differs per
// caller, passed as `children`.
const AuthShell = ({ children, cardSx, activeSlide: controlledActiveSlide }) => {
  // Controlled (activeSlide passed in, from useAuthBackgroundSlide called by
  // a stable parent) vs uncontrolled (AuthShell manages its own slide —
  // StaffLoginPage's case, a standalone mount with nothing to persist
  // across). Always call useState so hook order stays stable regardless of
  // which mode this render is in; the internal state simply goes unused
  // when controlled.
  const [internalSlide, setInternalSlide] = React.useState(0);
  const isControlled = controlledActiveSlide != null;
  const activeSlide = isControlled ? controlledActiveSlide : internalSlide;
  // The last photo (bright shop interior); still exposed via context for
  // callers that want it.
  const isBright = activeSlide === SLIDER_IMAGES.length - 1;

  // Preload every slide up front so switching to it is instant (no blank flash
  // while the browser fetches a multi-hundred-KB photo mid-transition).
  React.useEffect(() => {
    SLIDER_IMAGES.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Advance once per SLIDE_DURATION_MS and stop on the last image — no wrap.
  // No-ops when controlled: the parent's useAuthBackgroundSlide call owns
  // advancing in that case.
  React.useEffect(() => {
    if (isControlled) return undefined;
    if (internalSlide >= SLIDER_IMAGES.length - 1) return undefined;
    const id = setTimeout(() => setInternalSlide((i) => i + 1), SLIDE_DURATION_MS);
    return () => clearTimeout(id);
  }, [internalSlide, isControlled]);

  return (
  <Box
    sx={{
      position: 'relative',
      width: '100vw',
      maxWidth: '100vw',
      // `dvh` (not `vh`) so this tracks the *actual visible* viewport as
      // iOS Safari's address bar/toolbar hides and shows, and as the
      // on-screen keyboard opens for the code-input step — using a static
      // `vh` here while the card below also caps itself in viewport units
      // let the two disagree on the true visible height, which is what
      // made the card's top content (logo/title) ride up and overlap the
      // newly-appeared "Enter the 6-digit code…" row once the keyboard
      // opened.
      // On xs, the taglines now stack above/below the card (single grid
      // column, see gridTemplateColumns below) instead of flanking it, so
      // the three of them together can be taller than one screen — `auto` +
      // scroll there, vs. the fixed viewport-locked hero layout on md+.
      height: { xs: 'auto', md: '100dvh' },
      minHeight: '100dvh',
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', md: '1fr auto 1fr' },
      alignItems: 'center',
      justifyItems: 'center',
      columnGap: { xs: 0, md: 6 },
      rowGap: { xs: 3, md: 0 },
      boxSizing: 'border-box',
      overflow: { xs: 'auto', md: 'hidden' },
      px: { xs: 2, md: 6 },
      py: { xs: 4, md: 0 },
    }}
  >
    {/* Background slideshow — sits behind everything else (first child,
        absolutely positioned, no z-index needed since normal-flow siblings
        painted after it stack on top). Each slide is its own layer so the
        outgoing/incoming images cross-fade via opacity transition. */}
    <Box sx={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      {SLIDER_IMAGES.map((src, i) => (
        <Box
          key={src}
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${src})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            opacity: i === activeSlide ? 1 : 0,
            transition: `opacity ${FADE_DURATION_MS}ms ease`,
          }}
        />
      ))}
      {/* The photos in their own brightness (client 2026-12-30: no dark tint
          over them); the slogans carry their own shadow. */}
    </Box>

    {/* Left tagline — its own grid column (not a flex sibling nudged with a
        transform hack) so the card in the middle column stays truly
        centered on the page regardless of how long this text is. */}
    <Box
      sx={{
        // Shown on every device (was hidden below `md`) — stacks above the
        // card on narrow screens since it's alone in the single xs grid
        // column (see gridTemplateColumns above).
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifySelf: { xs: 'center', md: 'end' },
        textAlign: 'center',
        color: '#fff',
        textShadow: '0 0 3px rgba(0,0,0,0.55), 0 2px 10px rgba(0,0,0,0.75), 0 0 28px rgba(0,0,0,0.55)',
        maxWidth: 420,
        fontFamily: taglineFontFamily,
        // Establishes its own stacking context so it paints above the
        // absolutely-positioned slideshow layer regardless of DOM order —
        // without this, a plain (position:static) box paints BEHIND any
        // positioned sibling per CSS stacking rules, which is why this was
        // getting covered by the background slides.
        position: 'relative',
        zIndex: 1,
      }}
    >
      <Typography variant="h4" sx={{ fontFamily: taglineFontFamily, fontWeight: 300, fontSize: taglineFontSize, lineHeight: 1.2 }}>
        Digital Product Passport
      </Typography>
      <Typography variant="h4" sx={{ fontFamily: taglineFontFamily, fontWeight: 300, fontSize: taglineFontSize, lineHeight: 1.2, fontStyle: 'italic', my: 0.3 }}>
        for
      </Typography>
      <Typography variant="h4" sx={{ fontFamily: taglineFontFamily, fontWeight: 300, fontSize: taglineFontSize, lineHeight: 1.2 }}>
        a circular economy
      </Typography>
    </Box>

    {/* Auth card */}
    <Box
      sx={{
        width: { xs: '100%', sm: 440 },
        maxWidth: '92vw',
        maxHeight: { xs: '94dvh', sm: '92dvh' },
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        // A white card, as the AI Concierge page (client 2026-12-30): dark
        // blue words, thin lines, gradient buttons.
        // The photo shows through a little (client 2026-12-31).
        bgcolor: 'rgba(255,255,255,0.72)',
        '--auth-on-glass': 'var(--y-navy)',
        '--auth-line': '#d8dee8',
        '--auth-icon-bg': 'var(--y-tint)',
        borderRadius: '28px',
        boxShadow: '0 24px 60px rgba(10,30,60,0.28)',
        px: { xs: 3, sm: 5 },
        py: { xs: 3.5, sm: 4.5 },
        position: 'relative',
        zIndex: 1,
        ...cardSx,
      }}
    >
      <AuthShellBrightContext.Provider value={isBright}>
        {/* `children` may be a render function — (isBright) => node — for
            callers (AuthPage, StaffLoginPage, AiConciergeConsentPage) that
            need isBright themselves to style what they render here. Calling
            useAuthShellBright() at THEIR OWN top level doesn't work: those
            components render <AuthShell> as their own child, so they sit
            ABOVE the Provider in the tree, not below it — the hook always
            reads the context default there, never the real value (this was
            a real, long-standing bug: AudienceToggle, rendered as plain JSX
            children here and therefore a true descendant of the Provider,
            always worked; everything computed by the parent's own top-level
            hook call never did). The render-function form sidesteps that
            entirely by passing isBright straight in as an argument. */}
        {typeof children === 'function' ? children(isBright) : children}
      </AuthShellBrightContext.Provider>
    </Box>

    {/* Right tagline — mirrors the left column so the card in between is
        flanked symmetrically instead of only having text on one side. */}
    <Box
      sx={{
        // Shown on every device (was hidden below `md`) — stacks below the
        // card on narrow screens since it's alone in the single xs grid
        // column (see gridTemplateColumns above).
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifySelf: { xs: 'center', md: 'start' },
        textAlign: 'center',
        color: '#fff',
        textShadow: '0 0 3px rgba(0,0,0,0.55), 0 2px 10px rgba(0,0,0,0.75), 0 0 28px rgba(0,0,0,0.55)',
        // Same font/size as the left column (see below) — narrower max
        // width since this phrase has fewer characters.
        maxWidth: 340,
        fontFamily: taglineFontFamily,
        // See the left tagline's comment — same stacking-context fix.
        position: 'relative',
        zIndex: 1,
      }}
    >
      <Typography variant="h4" sx={{ fontFamily: taglineFontFamily, fontWeight: 300, fontSize: taglineFontSize, lineHeight: 1.2 }}>
        {/* "Better" on its own line (client 2026-12-04). */}
        Better<br />traceability
      </Typography>
      <Typography variant="h4" sx={{ fontFamily: taglineFontFamily, fontWeight: 300, fontSize: taglineFontSize, lineHeight: 1.2, fontStyle: 'italic', my: 0.3 }}>
        as
      </Typography>
      <Typography variant="h4" sx={{ fontFamily: taglineFontFamily, fontWeight: 300, fontSize: taglineFontSize, lineHeight: 1.2 }}>
        Your AI Concierge
      </Typography>
    </Box>
  </Box>
  );
};

export default AuthShell;
