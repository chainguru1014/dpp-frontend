import React, { useRef } from 'react';
import { Box, Button, ButtonBase, CircularProgress, Dialog, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CheckIcon from '@mui/icons-material/Check';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';

// Profile picture (client 2026-12-24): your own photo, or one of twenty
// ready-made avatars. The photo is a private file; see backend privateFiles.
export default function AvatarDialog({ open, onClose, presets = [], chosen = '', hasPicture, busy, onPreset, onPhoto, onRemove }) {
  const input = useRef(null);
  const groups = [...new Set(presets.map((p) => p.group))];
  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        Profile picture
        <IconButton onClick={onClose} disabled={busy} aria-label="Close"><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pb: 3 }}>
        <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button variant="contained" onClick={() => input.current?.click()} disabled={busy} startIcon={busy ? <CircularProgress size={18} sx={{ color: 'inherit' }} /> : <PhotoCameraOutlinedIcon />}>Upload your own photo</Button>
          {hasPicture && <Button variant="outlined" onClick={onRemove} disabled={busy}>Remove picture</Button>}
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onPhoto(f); }} />
        </Box>
        <Typography sx={{ fontSize: 14, fontWeight: 300, color: '#5f6b7a' }}>
          Optional. Your own photo is stored privately and is shown only to you and the people who manage your company’s employees.
        </Typography>
        {groups.map((g) => (
          <Box key={g} role="group" aria-label={g}>
            <Typography sx={{ fontSize: 14, color: '#5f6b7a', mb: 0.75 }}>{g}</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
              {presets.filter((p) => p.group === g).map((p) => {
                const on = p.key === chosen;
                return (
                  <ButtonBase key={p.key} onClick={() => onPreset(p.key)} disabled={busy} aria-label={p.label} aria-pressed={on} title={p.label}
                    sx={{ position: 'relative', width: 62, height: 62, borderRadius: '50%', boxShadow: on ? '0 0 0 3px #1b4f72' : '0 0 0 1px #d5dce4', '&:hover': { boxShadow: '0 0 0 3px #7fb0db' }, '&:focus-visible': { boxShadow: '0 0 0 3px #1b4f72' } }}>
                    <Box component="img" src={p.url} alt="" sx={{ width: '100%', height: '100%', borderRadius: '50%', display: 'block' }} />
                    {on && <Box sx={{ position: 'absolute', right: -3, bottom: -3, width: 22, height: 22, borderRadius: '50%', bgcolor: '#1b4f72', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff' }}><CheckIcon sx={{ fontSize: 14 }} /></Box>}
                  </ButtonBase>
                );
              })}
            </Box>
          </Box>
        ))}
      </DialogContent>
    </Dialog>
  );
}
