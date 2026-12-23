import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Divider, Grid, IconButton, InputAdornment, MenuItem, TextField, Typography } from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { previewAccounts } from '../../helper';
import AppleIcon from '@mui/icons-material/Apple';
import { signInWithGoogle } from '../../features/auth/useGoogleAuth';
import { useAppleAuth } from '../../features/auth/useAppleAuth';
import AuthShell from '../AuthShell';
// The logo in exactly the card's dark blue (#1b4f72), transparent background.
import yometelLogo from '../../assets/yometel-logo-white.png';
import { compactMediaQuery } from '../../theme';
import { notifyError } from '../../utils/feedbackBus';
import { LEGAL_URL, PRIVACY_URL, SUPPORT_URL, TERMS_URL } from '../../constants/legal';

// Colours on the see-through sign-in card: dark blue text, lines and icons;
// the logo is the dark-blue transparent version.
const AUTH_BLUE = '#1b4f72'; // dark blue: every text, label and icon on the card
// Text, lines and icons on the glass are dark blue (CSS variable set by
// AuthShell).
const AUTH_TEXT = 'var(--auth-on-glass, #1b4f72)';
const AUTH_MUTED = AUTH_TEXT;
// White words on the glass (client 2026-12-09): a faint shadow keeps them
// readable over the light photos.
const textShadow = '0 1px 3px rgba(0,0,0,0.35)';
const onGlass = { color: AUTH_TEXT, textShadow };

// A title kept on one line at any window size (client 2026-12-23): the font
// shrinks from `max` until the words fit the card's width.
function FitTitle({ children, max = 24, min = 14, sx, variant = 'h5', component = 'h1' }) {
  const ref = useRef(null);
  const [size, setSize] = useState(max);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      el.style.fontSize = `${max}px`;
      const room = el.clientWidth;
      const need = el.scrollWidth;
      const next = need > room && room > 0 ? Math.max(min, Math.floor((max * room / need) * 2) / 2) : max;
      el.style.fontSize = `${next}px`;
      setSize(next);
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    document.fonts?.ready?.then(fit).catch(() => {});
    return () => ro?.disconnect();
  }, [children, max, min]);
  return (
    <Typography ref={ref} variant={variant} component={component} sx={{ ...sx, whiteSpace: 'nowrap', overflow: 'hidden', width: '100%', lineHeight: 1.3 }} style={{ fontSize: size }}>
      {children}
    </Typography>
  );
}

// Google "G" mark (Simple Icons, CC0) in the app's navy.
const GoogleIcon = ({ color = AUTH_BLUE }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill={color}
      d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
    />
  </svg>
);

// Every control on the sign-in card is at least 48px tall with 16px+ text —
// easy to read and to tap on an iPad (they used to be 27px with 13px text).
const CONTROL_HEIGHT = 50;
// One gray for every field and secondary button on the glass card (the
// "Use a different email" gray), a step darker on hover. Only the primary
// submit button stays blue. The Privacy preferences screen uses the same.
const AUTH_GRAY = '#dde2e8';
const AUTH_GRAY_HOVER = '#cfd5dd';
const FIELD_GRAY = AUTH_GRAY;
const fieldSx = {
  '& .MuiOutlinedInput-root': { borderRadius: 2, bgcolor: FIELD_GRAY, color: AUTH_BLUE },
  // Chrome paints a picked autofill suggestion pale yellow; an inset shadow
  // is the only way to keep the field gray.
  '& input:-webkit-autofill, & input:-webkit-autofill:hover, & input:-webkit-autofill:focus': {
    WebkitBoxShadow: `0 0 0 100px ${FIELD_GRAY} inset`,
    WebkitTextFillColor: AUTH_BLUE,
    caretColor: AUTH_BLUE,
    borderRadius: 'inherit',
  },
  '& .MuiInputLabel-root': { color: AUTH_BLUE },
  '& .MuiInputLabel-root.Mui-focused': { color: AUTH_BLUE },
  '& .MuiInputLabel-shrink': { bgcolor: FIELD_GRAY, px: 0.75, borderRadius: 1 },
  '& .MuiSvgIcon-root': { color: AUTH_BLUE },
  '& .MuiFormHelperText-root': { ...onGlass },
};
const bigFieldSx = {
  ...fieldSx,
  '& .MuiOutlinedInput-root': { ...fieldSx['& .MuiOutlinedInput-root'], minHeight: CONTROL_HEIGHT, fontSize: '1.05rem' },
};
// The laptop density rule in theme.js would shrink these to 40px; the
// sign-in screen keeps its large controls everywhere.
const bigButtonSx = { minHeight: CONTROL_HEIGHT, fontSize: '1.05rem', borderRadius: 2, [compactMediaQuery]: { minHeight: CONTROL_HEIGHT, fontSize: '1.05rem' } };
const outlineButtonSx = {
  ...bigButtonSx,
  bgcolor: AUTH_GRAY,
  color: AUTH_BLUE,
  border: '1px solid #c9d2dd',
  '&:hover': { bgcolor: AUTH_GRAY_HOVER, borderColor: '#9fb0c3' },
};

// Back/sign-out actions.
const quietButtonSx = {
  minHeight: 44,
  borderRadius: 2,
  bgcolor: AUTH_GRAY,
  color: AUTH_BLUE,
  '&:hover': { bgcolor: AUTH_GRAY_HOVER },
};

// Must match the backend's per-email resend cooldown (see authController.otpRequest).
const RESEND_COOLDOWN_SECONDS = 60;

// A server or network fault ("read ECONNRESET", "Network Error"…) means
// nothing to the person signing in: say what to do instead.
const friendlyError = (message) => {
  const text = String(message || '').trim();
  if (!text) return '';
  if (/ECONN|ETIMEDOUT|EAI_AGAIN|ENOTFOUND|network error|timed out|timeout|buffering|socket|topology|mongo|status code 5dd|internal server error/i.test(text)) {
    return 'We could not reach the server just now. Please try again in a moment.';
  }
  return text;
};

const AuthPage = ({
  needsProfileCompletion,
  registerData,
  setRegisterData,
  accountEmail,
  onCompleteProfile,
  onCancelProfileCompletion,
  onGoogleCredential,
  onAppleCredential,
  onRequestOtp,
  onVerifyOtp,
  onPreviewLogin,
  onOpenPrivacyPreferences,
  activeSlide,
}) => {
  const [authMode, setAuthMode] = useState('signin'); // 'signin' | 'signup'
  const [previewBusy, setPreviewBusy] = useState('');
  const [previewError, setPreviewError] = useState('');
  // After a role is chosen: its email and password, filled in with that
  // role's test account (client 2026-12-22).
  const [pickedRole, setPickedRole] = useState('');
  const [pwEmail, setPwEmail] = useState('');
  const [pwPassword, setPwPassword] = useState('');
  const [pwShow, setPwShow] = useState(false);
  const [testAccounts, setTestAccounts] = useState({});
  useEffect(() => {
    if (!onPreviewLogin) return undefined;
    let live = true;
    previewAccounts().then((a) => { if (live) setTestAccounts(a || {}); });
    return () => { live = false; };
  }, [onPreviewLogin]);
  // A role chosen before the defaults arrived: fill them in once they do.
  useEffect(() => {
    const d = testAccounts[pickedRole];
    if (!d) return;
    setPwEmail((v) => v || d.email || '');
    setPwPassword((v) => v || d.password || '');
  }, [testAccounts, pickedRole]);
  const [emailStep, setEmailStep] = useState('email'); // 'email' | 'code'
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpNotice, setOtpNotice] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const { signIn: appleSignIn } = useAppleAuth();

  // The email was just verified — pre-fill it on the details form.
  useEffect(() => {
    if (needsProfileCompletion && accountEmail && !registerData.email) {
      setRegisterData((prev) => ({ ...prev, email: accountEmail }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsProfileCompletion, accountEmail]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setInterval(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const sendOtp = async (email) => {
    setOtpBusy(true);
    setOtpNotice('');
    const res = await onRequestOtp(email, authMode);
    setOtpBusy(false);
    if (res?.ok) {
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } else {
      setOtpNotice(friendlyError(res?.message) || 'We could not send the code. Please check the email address and try again.');
    }
    return res;
  };

  const handleGoogleClick = async () => {
    try {
      // signInWithGoogle opens Google's window before its first await.
      const idToken = await signInWithGoogle();
      if (idToken) await onGoogleCredential?.(idToken);
    } catch (err) {
      notifyError(err?.message || 'Google sign-in could not be completed. Please try again or use your email.');
    }
  };

  const handleAppleClick = async () => {
    try {
      const { identityToken, user } = await appleSignIn();
      onAppleCredential?.(identityToken, user);
    } catch (err) {
      notifyError(err?.message || 'Apple sign-in could not be completed. Please try again or use your email.');
    }
  };

  // The "send code" request still under way, if any. Verifying waits for it:
  // the server has no code to compare with until that request is done.
  const pendingRequest = useRef(null);

  const handleSendCode = async (e) => {
    e.preventDefault();
    const email = otpEmail.trim();
    if (!email) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setOtpNotice('Please enter a valid email address, for example name@example.com.');
      return;
    }
    // Wait for the server's answer ("Sending code…" on the button): only a
    // code that was really sent opens the code step; a refusal stays on the
    // email step with the reason. "Please wait…" means a code was sent less
    // than a minute ago — still valid, so the code step opens.
    if (otpBusy) return;
    setOtpCode('');
    const res = await sendOtp(email);
    if (res?.ok) {
      setEmailStep('code');
      return;
    }
    if (/please wait/i.test(String(res?.message || ''))) {
      setOtpNotice('A code was sent to this address less than a minute ago. Please use that one.');
      setEmailStep('code');
    }
  };

  const handleResendCode = async () => {
    if (otpBusy || resendCooldown > 0) return;
    await sendOtp(otpEmail.trim());
  };

  // Takes the code explicitly so the auto-verify-on-6-digits path can call it
  // with the just-typed value instead of racing React's state update.
  const verifyCode = async (code) => {
    if (code.length !== 6) return;
    setOtpBusy(true);
    setOtpNotice('');
    if (pendingRequest.current) {
      const sent = await pendingRequest.current;
      // Refused: the request's own handler has gone back to the email step.
      if (!sent?.ok && !/please wait/i.test(sent?.message || '')) {
        setOtpBusy(false);
        return;
      }
    }
    const res = await onVerifyOtp(otpEmail.trim(), code, authMode);
    setOtpBusy(false);
    if (!res?.ok) {
      setOtpNotice(friendlyError(res?.message) || 'That code is incorrect or has expired. Please check it, or request a new code.');
    }
  };

  const handleVerifyCode = (e) => {
    e.preventDefault();
    verifyCode(otpCode.trim());
  };

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    onCompleteProfile(registerData);
  };

  // Privacy policy, terms, provider and support, before anyone signs in.
  // Hidden for now (user, 2026-12-17); set SHOW_LEGAL_LINKS to true to show them again.
  const SHOW_LEGAL_LINKS = false;
  const legalLinks = SHOW_LEGAL_LINKS && (
    <Typography variant="body2" sx={{ color: AUTH_MUTED, textShadow, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 2, rowGap: 0.5 }}>
      {[['Privacy policy', PRIVACY_URL], ['Terms of use', TERMS_URL], ['Legal notice', LEGAL_URL], ['Support', SUPPORT_URL]].map(([label, href]) => (
        <Box key={label} component="a" href={href} target="_blank" rel="noopener noreferrer" sx={{ color: 'inherit', textDecoration: 'underline' }}>{label}</Box>
      ))}
    </Typography>
  );

  const setReg = (key) => (e) => setRegisterData((prev) => ({ ...prev, [key]: e.target.value }));

  const logo = (
    <Box sx={{ textAlign: 'center', mb: 2.5, flexShrink: 0 }}>
      <Box component="img" src={yometelLogo} alt="Yometel" sx={{ width: { xs: 140, sm: 170 }, height: 'auto', display: 'inline-block' }} />
    </Box>
  );

  // ---------- Profile details after a first sign-up ----------
  if (needsProfileCompletion) {
    return (
      <AuthShell activeSlide={activeSlide} cardSx={{ width: { xs: '100%', sm: 560 } }}>
        {logo}
        <Box component="form" onSubmit={handleProfileSubmit} sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <Typography variant="h5" component="h1" sx={{ mb: 0.5, ...onGlass }}>Your details</Typography>
          <Typography color={AUTH_MUTED} sx={{ textShadow,  mb: 2 }}>
            Almost done. Please fill in these details to finish setting up your account. Fields marked * are required.
          </Typography>

          <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.5, pt: 1 }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField label="Username" required fullWidth value={registerData.name} onChange={setReg('name')}
                  helperText="Shown to others instead of your full name." sx={fieldSx} autoFocus />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="First name" required fullWidth value={registerData.firstName} onChange={setReg('firstName')} sx={fieldSx} autoComplete="given-name" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Last name" required fullWidth value={registerData.lastName} onChange={setReg('lastName')} sx={fieldSx} autoComplete="family-name" />
              </Grid>
              <Grid item xs={12}>
                <TextField label="Email" type="email" required fullWidth value={registerData.email} onChange={setReg('email')} sx={fieldSx}
                  InputProps={{ readOnly: !!accountEmail }} helperText={accountEmail ? 'The email you signed up with.' : undefined} autoComplete="email" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Phone number" required fullWidth value={registerData.phoneNumber} onChange={setReg('phoneNumber')} sx={fieldSx} autoComplete="tel"
                  type="tel" helperText="With the country code, e.g. +49 30 1234567" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Date of birth (optional)" type="date" fullWidth value={registerData.dateOfBirth} onChange={setReg('dateOfBirth')}
                  InputLabelProps={{ shrink: true }} sx={fieldSx} autoComplete="bday" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select label="Gender (optional)" fullWidth value={registerData.gender} onChange={setReg('gender')} sx={fieldSx}>
                  <MenuItem value="">Prefer not to say</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <Divider sx={{ my: 0.5, '&::before, &::after': { borderColor: 'var(--auth-line)' } }}><Typography variant="body2" sx={{ color: AUTH_MUTED, textShadow }}>Address</Typography></Divider>
              </Grid>
              <Grid item xs={12}>
                <TextField label="Street and house number" required fullWidth value={registerData.addressStreet} onChange={setReg('addressStreet')} sx={fieldSx} autoComplete="street-address" />
              </Grid>
              <Grid item xs={12} sm={5}>
                <TextField label="Postal code" required fullWidth value={registerData.addressZipCode} onChange={setReg('addressZipCode')} sx={fieldSx} autoComplete="postal-code" />
              </Grid>
              <Grid item xs={12} sm={7}>
                <TextField label="City" required fullWidth value={registerData.addressCity} onChange={setReg('addressCity')} sx={fieldSx} autoComplete="address-level2" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Region (optional)" fullWidth value={registerData.addressState} onChange={setReg('addressState')} sx={fieldSx} autoComplete="address-level1" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Country" required fullWidth value={registerData.addressCountry} onChange={setReg('addressCountry')} sx={fieldSx} autoComplete="country-name" />
              </Grid>
            </Grid>
          </Box>

          <Box sx={{ flexShrink: 0, pt: 2.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
            {/* GDPR Art. 13: where the details go, at the moment they are asked for. */}
            <Typography variant="body2" sx={{ color: AUTH_MUTED, textShadow, mb: 0.5 }}>
              We use these details only to run your account. Read how we handle them in our{' '}
              <Box component="a" href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" sx={{ color: 'inherit', textDecoration: 'underline' }}>Privacy policy</Box>; by finishing you accept our{' '}
              <Box component="a" href={TERMS_URL} target="_blank" rel="noopener noreferrer" sx={{ color: 'inherit', textDecoration: 'underline' }}>Terms of use</Box>.
            </Typography>
            <Button type="submit" variant="contained" fullWidth sx={bigButtonSx}>
              Finish setting up my account
            </Button>
            {onCancelProfileCompletion && (
              <Button onClick={onCancelProfileCompletion} fullWidth sx={quietButtonSx}>
                Not you? Sign out
              </Button>
            )}
          </Box>
        </Box>
      </AuthShell>
    );
  }

  // ---------- Until release (testing): choose who you are ----------
  // Each choice opens the email and password form, filled in with its test
  // account (client 2026-12-22; the server allows this only while
  // PREVIEW_AUTO_LOGIN=on).
  if (onPreviewLogin) {
    const choices = [
      // Title and subtitle, one line each (client 2026-12-23).
      // What each role does (client 2026-12-23), from its menu and rights:
      // the super admin manages companies, staff, consumers and
      // announcements and only views company data (2026-12-21); a Supervisor
      // adds products and codes, manages staff and approves rentals; a
      // working employee scans (RFID), sees their own scan records and the
      // rental pieces, with products read-only.
      ['admin', 'Platform Administrator', 'Oversee all companies, staff and consumer accounts'],
      ['supervisor', 'Company Supervisor', 'Manage your company’s products, staff and rentals'],
      ['employee', 'Company Employee', 'Scan products and look after the rental pieces'],
      // Consumer hidden here (client 2026-12-06); consumers use the app.
    ];
    const choose = (role) => {
      if (previewBusy) return;
      setPreviewError('');
      setPickedRole(role);
      setPwEmail(testAccounts[role]?.email || '');
      setPwPassword(testAccounts[role]?.password || '');
      setPwShow(false);
    };
    const signIn = async (e) => {
      e?.preventDefault?.();
      if (previewBusy) return;
      const email = pwEmail.trim();
      if (!email || !pwPassword) { setPreviewError('Please enter your email and password.'); return; }
      setPreviewBusy(pickedRole);
      setPreviewError('');
      const res = await onPreviewLogin(pickedRole, { email, password: pwPassword });
      if (!res?.ok) {
        setPreviewError(res?.message || 'You could not be signed in. Please try again.');
        setPreviewBusy('');
      }
    };
    const picked = choices.find(([r]) => r === pickedRole);
    if (picked) {
      return (
        <AuthShell activeSlide={activeSlide}>
          {logo}
          <Box component="form" onSubmit={signIn} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <FitTitle sx={{ textAlign: 'center', ...onGlass }}>Sign in as {picked[1]}</FitTitle>
            <TextField
              id="preview-email"
              placeholder="Email address"
              inputProps={{ 'aria-label': 'Email address', style: { textAlign: 'center' } }}
              type="email"
              value={pwEmail}
              onChange={(e) => setPwEmail(e.target.value)}
              required
              fullWidth
              autoComplete="username"
              sx={bigFieldSx}
              InputProps={{ startAdornment: <InputAdornment position="start"><MailOutlineIcon /></InputAdornment>, endAdornment: <InputAdornment position="end" aria-hidden><Box sx={{ width: 28 }} /></InputAdornment> }}
            />
            <TextField
              id="preview-password"
              placeholder="Password"
              inputProps={{ 'aria-label': 'Password', style: { textAlign: 'center' } }}
              type={pwShow ? 'text' : 'password'}
              value={pwPassword}
              onChange={(e) => setPwPassword(e.target.value)}
              required
              fullWidth
              autoComplete="current-password"
              sx={bigFieldSx}
              InputProps={{
                startAdornment: <InputAdornment position="start"><LockOutlinedIcon /></InputAdornment>,
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setPwShow((v) => !v)} edge="end" aria-label={pwShow ? 'Hide password' : 'Show password'}>
                      {pwShow ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            {!!previewError && <Alert severity="error" role="alert">{previewError}</Alert>}
            <Button type="submit" variant="contained" fullWidth disabled={!!previewBusy} sx={bigButtonSx}>
              {previewBusy ? 'Signing in…' : 'Sign in'}
            </Button>
            <Button fullWidth disabled={!!previewBusy} onClick={() => { setPickedRole(''); setPreviewError(''); }} sx={quietButtonSx}>
              Choose another role
            </Button>
            {legalLinks}
          </Box>
        </AuthShell>
      );
    }
    return (
      <AuthShell activeSlide={activeSlide}>
        {logo}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography variant="h5" component="h1" sx={{ textAlign: 'center', ...onGlass }}>Sign in as</Typography>
          {choices.map(([role, label, sub]) => (
            <Button
              key={role}
              variant="contained"
              fullWidth
              onClick={() => choose(role)}
              // Two lines: tall enough that the space above the title equals the
              // space under the line below it (client 2026-12-09). Each line
              // shrinks to stay on one line at any width (client 2026-12-23).
              sx={{ ...bigButtonSx, minWidth: 0, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '5px' /* room between title and line (client 2026-12-23) */, height: 'auto', minHeight: 68, py: 1.5, lineHeight: 1.3, [compactMediaQuery]: { minHeight: 56, height: 'auto', py: 1, fontSize: '1.05rem' } }}
            >
              <FitTitle variant="inherit" component="span" max={17} min={12} sx={{ textAlign: 'center' }}>{label}</FitTitle>
              <FitTitle variant="inherit" component="span" max={13.5} min={10} sx={{ textAlign: 'center', opacity: 0.85 }}>{sub}</FitTitle>
            </Button>
          ))}
          {!!previewError && <Alert severity="error">{previewError}</Alert>}
          {/* The privacy policy and support, before anyone signs in (GDPR Art. 13). */}
          {legalLinks}
        </Box>
      </AuthShell>
    );
  }

  // ---------- Sign in / create account ----------
  const isSignup = authMode === 'signup';
  return (
    <AuthShell activeSlide={activeSlide}>
      {logo}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {emailStep === 'email' ? (
          <>
            <Box>
              <Typography variant="h5" component="h1" sx={{ textAlign: 'center', ...onGlass }}>
                {isSignup ? 'Create an account' : 'Sign in'}
              </Typography>
              <Typography color={AUTH_MUTED} sx={{ textShadow,  textAlign: 'center', mt: 0.75 }}>
                Enter your email. We’ll send you a 6-digit code, so you don’t need a password.
              </Typography>
            </Box>
            <Box component="form" onSubmit={handleSendCode} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <TextField
                id="signin-email"
                label="Email address"
                type="email"
                value={otpEmail}
                onChange={(e) => setOtpEmail(e.target.value)}
                required
                autoFocus
                fullWidth
                autoComplete="email"
                sx={bigFieldSx}
              />
              <Button type="submit" variant="contained" fullWidth disabled={otpBusy} sx={bigButtonSx}>
                {otpBusy ? 'Sending code…' : 'Email me a code'}
              </Button>
            </Box>

            {otpNotice && <Alert severity="error" role="alert">{otpNotice}</Alert>}

            <Divider sx={{ '&::before, &::after': { borderColor: 'var(--auth-line)' } }}><Typography variant="body2" sx={{ color: AUTH_MUTED, textShadow }}>or</Typography></Divider>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
              <Button fullWidth onClick={handleGoogleClick} startIcon={<GoogleIcon />} sx={outlineButtonSx}>
                Continue with Google
              </Button>
              <Button fullWidth onClick={handleAppleClick} startIcon={<AppleIcon sx={{ color: AUTH_BLUE }} />} sx={outlineButtonSx}>
                Continue with Apple
              </Button>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
              <Typography sx={{ color: AUTH_MUTED, textShadow }}>
                {isSignup ? 'Already have an account?' : 'New here?'}
                <Button
                  onClick={() => { setAuthMode(isSignup ? 'signin' : 'signup'); setOtpNotice(''); }}
                  sx={{ minHeight: 40, ml: 0.5, px: 1, fontWeight: 300, ...onGlass, textDecoration: 'underline', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)', textDecoration: 'underline' } }}
                >
                  {isSignup ? 'Sign in' : 'Create an account'}
                </Button>
              </Typography>
              {onOpenPrivacyPreferences && (
                <Button onClick={onOpenPrivacyPreferences} sx={{ minHeight: 40, ...onGlass, textDecoration: 'underline', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)', textDecoration: 'underline' } }}>
                  Privacy preferences
                </Button>
              )}
              {/* The privacy policy and support, before anyone signs in (GDPR Art. 13). */}
              {legalLinks}
            </Box>
          </>
        ) : (
          <>
            <Box>
              <Typography variant="h5" component="h1" sx={{ textAlign: 'center', ...onGlass }}>Check your email</Typography>
              <Typography color={AUTH_MUTED} sx={{ textShadow,  textAlign: 'center', mt: 0.75 }}>
                We sent a 6-digit code to <Box component="strong" sx={{ color: AUTH_TEXT, overflowWrap: 'anywhere' }}>{otpEmail}</Box>. Type it below.
              </Typography>
            </Box>
            <Box component="form" onSubmit={handleVerifyCode} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <TextField
                id="signin-code"
                label="6-digit code"
                value={otpCode}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setOtpCode(digits);
                  // Auto-submit once all 6 digits are in; the button stays as
                  // an explicit fallback.
                  if (digits.length === 6 && !otpBusy) verifyCode(digits);
                }}
                required
                autoFocus
                fullWidth
                autoComplete="one-time-code"
                inputProps={{
                  inputMode: 'numeric',
                  pattern: '[0-9]*',
                  maxLength: 6,
                  style: { letterSpacing: 10, textAlign: 'center', fontSize: '1.6rem', fontWeight: 300 },
                }}
                sx={bigFieldSx}
              />
              <Button type="submit" variant="contained" fullWidth disabled={otpBusy || otpCode.length !== 6} sx={bigButtonSx}>
                {otpBusy ? 'Checking…' : 'Sign in'}
              </Button>
            </Box>

            {otpNotice && <Alert severity="error" role="alert">{otpNotice}</Alert>}

            <Typography variant="body2" color={AUTH_MUTED} sx={{ textShadow,  textAlign: 'center' }}>
              No email? Please check your spam folder, or request a new code.
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Button variant="outlined" onClick={handleResendCode} disabled={resendCooldown > 0 || otpBusy} sx={{ ...bigButtonSx, ...outlineButtonSx }}>
                {resendCooldown > 0 ? `Send a new code (in ${resendCooldown} s)` : 'Send a new code'}
              </Button>
              <Button
                onClick={() => { setEmailStep('email'); setOtpCode(''); setOtpNotice(''); }}
                sx={quietButtonSx}
              >
                Use a different email
              </Button>
            </Box>
          </>
        )}
      </Box>
    </AuthShell>
  );
};

// Right after a Supervisor or employee signs in (client 2026-12-23): the
// AI Concierge note from the client's picture, in the sign-in card, with
// I agree and Not now. Either one opens Home.
const CONCIERGE_TEXT = [
  'Your AI Concierge learns your preferences and recommends products you’ll love, across brands.',
  'Your preferences and scan history may also be shared with participating brands and retailers to deliver more relevant recommendations and help improve products and services.',
  'Your profile cannot be used to identify you personally. Your scans and preferences are linked only to your in-app profile, not to your real identity.',
];
export const StaffConciergeWelcome = ({ activeSlide, onAgree, onNotNow }) => {
  // The whole note shows without scrolling: its type shrinks to the room
  // the card has (one step at a time, 15px down to 10.5px).
  const textRef = useRef(null);
  const [size, setSize] = useState(15);
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return undefined;
    const fit = () => {
      let n = 15;
      el.style.setProperty('--cw', `${n}px`);
      while (el.scrollHeight > el.clientHeight + 1 && n > 10.5) {
        n -= 0.5;
        el.style.setProperty('--cw', `${n}px`);
      }
      setSize(n);
    };
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    ro?.observe(el);
    document.fonts?.ready?.then(fit).catch(() => {});
    return () => ro?.disconnect();
  }, []);
  const body = { fontWeight: 300, fontSize: 'var(--cw)', lineHeight: 1.45, ...onGlass };
  return (
    <AuthShell activeSlide={activeSlide}>
      <Box sx={{ textAlign: 'center', mb: 1, flexShrink: 0 }}>
        <Box component="img" src={yometelLogo} alt="Yometel" sx={{ width: { xs: 130, sm: 160 }, height: 'auto', display: 'inline-block' }} />
      </Box>
      <Typography sx={{ textAlign: 'center', letterSpacing: 3, fontSize: 13, fontWeight: 400, flexShrink: 0, ...onGlass }}>WELCOME</Typography>
      <FitTitle max={26} min={16} sx={{ textAlign: 'center', fontWeight: 300, mb: 1, flexShrink: 0, ...onGlass }}>Meet Your AI Concierge</FitTitle>
      <Box ref={textRef} style={{ '--cw': `${size}px` }} sx={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 'calc(var(--cw) * 0.7)' }}>
        <Typography sx={{ ...body, fontWeight: 400, fontSize: 'calc(var(--cw) + 1px)', lineHeight: 1.35 }}>Scan the products you like, discover what you like next.</Typography>
        {CONCIERGE_TEXT.map((t) => <Typography key={t} sx={body}>{t}</Typography>)}
        <Typography sx={{ ...body, fontWeight: 400, pt: 'calc(var(--cw) * 0.6)', borderTop: '1px solid var(--auth-line, rgba(27,79,114,0.25))' }}>
          I agree to let the AI Concierge of this app learn from my scans, favourites and browsing history to personalise my experience.
        </Typography>
      </Box>
      <Box sx={{ flexShrink: 0, pt: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Button variant="contained" fullWidth onClick={onAgree} sx={bigButtonSx} autoFocus>I agree</Button>
        <Button fullWidth onClick={onNotNow} sx={outlineButtonSx}>Not now</Button>
      </Box>
    </AuthShell>
  );
};

export default AuthPage;
