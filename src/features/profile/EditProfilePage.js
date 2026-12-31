import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import {
  Alert, Avatar, Box, Button, ButtonBase, Card, CircularProgress, IconButton, InputAdornment, TextField, Typography,
} from '@mui/material';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';

import { Backend_URL, uploadFile, getFileUrl, getSizedFileUrl } from '../../helper';
import { useAuth } from '../auth/AuthContext';
import { THEME_CHOICES, swatchOf, useColorTheme } from '../../themes/colorThemes';
import AvatarDialog from './AvatarDialog';
import { ContactLinksCard, VcardCard } from './ContactCards';
import { readAsDataUrl } from './contact';
import CheckIcon from '@mui/icons-material/Check';
import PageHeader from '../../components/PageHeader';
import CoverCropDialog from '../../components/CoverCropDialog';
import { CROP, cropImage } from '../../components/ImageCrop';
import { notifyError, notifySuccess } from '../../utils/feedbackBus';

// Edit profile (client 2026-12-23): the signed-in person's own cover image,
// profile picture, user name and password: the super admin, Supervisors and
// working employees alike. Saved by /auth/my-profile and /auth/my-password.
const NAVY = '#1b4f72';
const CARD = { borderRadius: '24px', boxShadow: '0 4px 18px rgba(31,51,97,0.08)', border: 'none' };
const PILL = { borderRadius: '22px', minHeight: 44, px: 3, textTransform: 'none', fontWeight: 400 };
const LIGHT = { fontWeight: 300 };
const errText = (e, fallback) => e?.response?.data?.message || fallback;

function PasswordField({ label, value, onChange, autoComplete, show, onToggle }) {
  return (
    <TextField
      fullWidth
      size="small"
      label={label}
      type={show ? 'text' : 'password'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      autoComplete={autoComplete}
      InputProps={{
        startAdornment: <InputAdornment position="start"><LockOutlinedIcon sx={{ color: NAVY }} /></InputAdornment>,
        endAdornment: (
          <InputAdornment position="end">
            <IconButton edge="end" onClick={onToggle} aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
            </IconButton>
          </InputAdornment>
        ),
      }}
      sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px', minHeight: 48 } }}
    />
  );
}

export default function EditProfilePage() {
  const { company, setCompany } = useAuth();
  const [me, setMe] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [name, setName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [uploading, setUploading] = useState(null); // 'avatar' | 'cover' | null
  const [coverFile, setCoverFile] = useState(null);
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [show, setShow] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [colorTheme, setColorTheme] = useColorTheme();
  const coverInput = useRef(null);

  const load = () => {
    setLoadError('');
    axios.get(`${Backend_URL}auth/my-profile`)
      .then((r) => { setMe(r.data.data); setName(r.data.data.name || ''); })
      .catch(() => setLoadError('Your profile could not be loaded. Please try again.'));
  };
  useEffect(load, []);

  // The top bar shows the same name and picture at once.
  const reflect = (data) => {
    setMe(data);
    if (!company) return;
    setCompany(company.actorKind === 'Employee'
      ? { ...company, displayName: data.name, avatar: data.avatar }
      : { ...company, name: data.name, displayName: data.name, avatar: data.avatar, background: data.cover });
  };
  const save = async (payload) => {
    const r = await axios.put(`${Backend_URL}auth/my-profile`, payload);
    reflect(r.data.data);
    return r.data.data;
  };

  const upload = async (kind, file) => {
    setUploading(kind);
    try {
      // Your own photo goes to private storage, not the public uploads.
      if (kind === 'avatar') {
        const r = await axios.post(`${Backend_URL}auth/my-photo`, { image: await readAsDataUrl(file) });
        reflect(r.data.data);
        setAvatarOpen(false);
        notifySuccess('Your profile picture is updated.');
        return;
      }
      const body = new FormData();
      body.append('file', file);
      const url = await uploadFile(body);
      if (!url) { notifyError('The picture could not be uploaded. Please try another image.'); return; }
      await save({ [kind]: url });
      notifySuccess('Your cover image is updated.');
    } catch (e) {
      notifyError(errText(e, 'The picture could not be saved. Please try again.'));
    } finally {
      setUploading(null);
    }
  };
  const pickCover = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (file) setCoverFile(file);
  };
  const pickPhoto = async (file) => {
    const cut = await cropImage(file, CROP.avatar);
    if (cut) upload('avatar', cut);
  };
  const setPreset = async (avatar) => {
    setUploading('avatar');
    try {
      await save({ avatar });
      setAvatarOpen(false);
      notifySuccess(avatar ? 'Your profile picture is updated.' : 'Your profile picture is removed.');
    } catch (e) {
      notifyError(errText(e, 'The picture could not be saved. Please try again.'));
    } finally {
      setUploading(null);
    }
  };

  const saveName = async (e) => {
    e.preventDefault();
    const clean = name.trim().replace(/\s+/g, ' ');
    if (!clean) { notifyError('Please enter your user name.'); return; }
    setSavingName(true);
    try {
      await save({ name: clean });
      notifySuccess('Your user name is saved.');
    } catch (err) {
      notifyError(errText(err, 'Your user name could not be saved. Please try again.'));
    } finally {
      setSavingName(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!pw.current || !pw.next) { setPwError('Please enter your current password and a new password.'); return; }
    if (pw.next !== pw.again) { setPwError('The two new passwords are not the same. Please type them again.'); return; }
    setPwBusy(true);
    try {
      await axios.post(`${Backend_URL}auth/my-password`, { current: pw.current, password: pw.next });
      setPw({ current: '', next: '', again: '' });
      notifySuccess('Your password is changed. Please use it next time you sign in.');
    } catch (err) {
      setPwError(errText(err, 'Your password could not be changed. Please try again.'));
    } finally {
      setPwBusy(false);
    }
  };

  if (loadError) {
    return (
      <Box>
        <PageHeader title="Edit profile" description="Your picture, name, contact details, password and colour theme." />
        <Alert severity="info" action={<Button onClick={load}>Try again</Button>}>{loadError}</Alert>
      </Box>
    );
  }
  if (!me) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>;
  }

  const coverUrl = me.cover ? getFileUrl(me.cover) : '';
  const nameChanged = name.trim().replace(/\s+/g, ' ') !== (me.name || '');
  const spin = <CircularProgress size={18} sx={{ color: 'inherit' }} />;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 'clamp(12px, 2vh, 20px)', minWidth: 0 }}>
      <PageHeader title="Edit profile" description="Your picture, name, contact details, password and colour theme." />

      {/* Cover image with the profile picture on it. */}
      <Card sx={{ ...CARD, overflow: 'hidden' }}>
        <Box sx={{
          position: 'relative', height: 'clamp(110px, 22vh, 230px)',
          background: coverUrl ? `url(${coverUrl}) center/cover no-repeat` : 'linear-gradient(135deg,#4a96dd,#1b4f72)',
        }}>
          <Button
            onClick={() => coverInput.current?.click()}
            disabled={!!uploading}
            startIcon={uploading === 'cover' ? spin : <PhotoCameraOutlinedIcon />}
            sx={{ ...PILL, position: 'absolute', top: 12, right: 12, bgcolor: 'rgba(255,255,255,0.92)', color: NAVY, '&:hover': { bgcolor: '#fff' } }}
          >
            {coverUrl ? 'Change cover image' : 'Add a cover image'}
          </Button>
          <input ref={coverInput} type="file" accept="image/*" hidden onChange={pickCover} />
        </Box>
        {/* Only the picture overlaps the cover; the name sits under it. */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, px: 3, pb: 2 }}>
          <Box sx={{ position: 'relative', flex: 'none', mt: '-48px' }}>
            <Avatar
              src={me.avatar ? getSizedFileUrl(me.avatar, 120) : undefined}
              alt=""
              sx={{ width: 96, height: 96, border: '4px solid #fff', boxShadow: '0 4px 14px rgba(0,0,0,0.15)', backgroundImage: 'linear-gradient(135deg,#2a78bd,#1b4f72)', color: '#fff', fontSize: 38, fontWeight: 300 }}
            >
              {(me.name || me.email || '?')[0].toUpperCase()}
            </Avatar>
            <IconButton
              onClick={() => setAvatarOpen(true)}
              disabled={!!uploading}
              aria-label="Change profile picture"
              sx={{ position: 'absolute', right: -6, bottom: -2, width: 38, height: 38, bgcolor: NAVY, color: '#fff', border: '3px solid #fff', '&:hover': { bgcolor: '#163f5c' } }}
            >
              {uploading === 'avatar' ? spin : <PhotoCameraOutlinedIcon sx={{ fontSize: 19 }} />}
            </IconButton>
          </Box>
          <Box sx={{ minWidth: 0, pt: 1.25 }}>
            <Typography noWrap sx={{ fontSize: 22, ...LIGHT, color: '#1c1c1e' }}>{me.name || 'Your name'}</Typography>
            <Typography noWrap sx={{ fontSize: 14.5, ...LIGHT, color: '#5f6b7a' }}>
              {[me.role, me.companyName, me.employeeCode && `ID ${me.employeeCode}`, me.email].filter(Boolean).join(' · ')}
            </Typography>
          </Box>
        </Box>
      </Card>
      <AvatarDialog open={avatarOpen} onClose={() => setAvatarOpen(false)} presets={me.presets} chosen={me.avatarPreset} hasPicture={!!me.avatar} busy={uploading === 'avatar'}
        onPreset={(key) => setPreset(`preset:${key}`)} onPhoto={pickPhoto} onRemove={() => setPreset('')} />
      <CoverCropDialog file={coverFile} onCancel={() => setCoverFile(null)} onDone={(cut) => { setCoverFile(null); upload('cover', cut); }} />

      <Box sx={{ display: 'grid', gap: 'clamp(12px, 2vh, 20px)', gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'repeat(2, minmax(0,1fr))' }, alignItems: 'start' }}>
        {/* Email (read only) and user name (client 2026-12-24). */}
        <Card component="form" onSubmit={saveName} sx={{ ...CARD, p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box>
            <Typography component="h2" sx={{ fontSize: 20, ...LIGHT, color: '#1c1c1e' }}>Account</Typography>
            <Typography sx={{ fontSize: 14.5, ...LIGHT, color: '#5f6b7a' }}>You sign in with this email; it cannot be changed here. Your user name is shown at the top of every page and on your records.</Typography>
          </Box>
          <TextField
            fullWidth
            size="small"
            label="Email"
            value={me.email || ''}
            InputProps={{ readOnly: true, startAdornment: <InputAdornment position="start"><MailOutlineIcon sx={{ color: NAVY }} /></InputAdornment> }}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px', minHeight: 48, bgcolor: '#f2f4f7' }, '& input': { color: '#5f6b7a' } }}
          />
          <TextField
            fullWidth
            size="small"
            label="User name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            inputProps={{ maxLength: 60 }}
            autoComplete="name"
            InputProps={{ startAdornment: <InputAdornment position="start"><PersonOutlineIcon sx={{ color: NAVY }} /></InputAdornment> }}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px', minHeight: 48 } }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="submit" variant="contained" disabled={savingName || !nameChanged} startIcon={savingName ? spin : null} sx={PILL}>
              {savingName ? 'Saving…' : 'Save user name'}
            </Button>
          </Box>
        </Card>

        {/* Password */}
        <Card component="form" onSubmit={changePassword} sx={{ ...CARD, p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box>
            <Typography component="h2" sx={{ fontSize: 20, ...LIGHT, color: '#1c1c1e' }}>Password</Typography>
            <Typography sx={{ fontSize: 14.5, ...LIGHT, color: '#5f6b7a' }}>At least 8 characters, with a letter and a number.</Typography>
          </Box>
          {/* The account's email, for the browser's password manager. */}
          <input type="email" name="username" autoComplete="username" value={me.email || ''} readOnly hidden />
          <PasswordField label="Current password" value={pw.current} onChange={(v) => setPw((p) => ({ ...p, current: v }))} autoComplete="current-password" show={show} onToggle={() => setShow((s) => !s)} />
          <PasswordField label="New password" value={pw.next} onChange={(v) => setPw((p) => ({ ...p, next: v }))} autoComplete="new-password" show={show} onToggle={() => setShow((s) => !s)} />
          <PasswordField label="New password again" value={pw.again} onChange={(v) => setPw((p) => ({ ...p, again: v }))} autoComplete="new-password" show={show} onToggle={() => setShow((s) => !s)} />
          {!!pwError && <Alert severity="info" role="alert">{pwError}</Alert>}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="submit" variant="contained" disabled={pwBusy} startIcon={pwBusy ? spin : null} sx={PILL}>
              {pwBusy ? 'Changing…' : 'Change password'}
            </Button>
          </Box>
        </Card>
        <ContactLinksCard me={me} save={save} cardSx={CARD} pillSx={PILL} />
        <VcardCard me={me} save={save} reflect={reflect} cardSx={CARD} pillSx={PILL} />
      </Box>

      {/* Colour theme (client 2026-12-24): the bars, buttons and gradients of
          every page, on this browser, as in the app. */}
      <Card sx={{ ...CARD, p: 3, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ flex: '1 1 260px' }}>
          <Typography component="h2" sx={{ fontSize: 20, ...LIGHT, color: '#1c1c1e' }}>Colour theme</Typography>
          <Typography sx={{ fontSize: 14.5, ...LIGHT, color: '#5f6b7a' }}>Changes the bars and buttons on every page at once, on this browser.</Typography>
        </Box>
        <Box role="radiogroup" aria-label="Colour theme" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
          {THEME_CHOICES.map(({ key, label }) => {
            const on = key === colorTheme;
            return (
              <ButtonBase key={key} role="radio" aria-checked={on} onClick={() => setColorTheme(key)}
                sx={{ gap: 1, pl: 0.75, pr: 2, height: 48, borderRadius: '999px', fontFamily: 'inherit', fontSize: 15, color: '#1c1c1e', boxShadow: on ? 'inset 0 0 0 2px #1b4f72' : 'inset 0 0 0 1px #d5dce4', '&:hover': { bgcolor: '#f4f7fb' }, '&:focus-visible': { outline: '2px solid #1b4f72', outlineOffset: 2 } }}>
                <Box aria-hidden style={{ backgroundImage: swatchOf(key) }} sx={{ width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>{on && <CheckIcon sx={{ fontSize: 20 }} />}</Box>
                {label}
              </ButtonBase>
            );
          })}
        </Box>
      </Card>
    </Box>
  );
}
