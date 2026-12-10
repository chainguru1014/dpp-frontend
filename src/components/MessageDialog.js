import React from 'react';
import { Box, Button, CircularProgress, Dialog, DialogContent, Typography } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import DialogClose from './DialogClose';

// One look for every message and confirmation in the admin (client
// 2026-12-10): an icon in a soft circle, a short title, the message in a
// sentence or two, and the buttons centred under it. Calm colours only.
//   <MessageDialog open title message icon={SomeIcon} onClose
//     actions={[{ label, onClick, primary?, danger?, busy?, disabled? }]} />
// Without `actions` there is one "OK" that closes it.
export default function MessageDialog({ open, onClose, title, message, icon: Icon = InfoOutlinedIcon, actions, children }) {
  const buttons = actions && actions.length ? actions : [{ label: 'OK', onClick: onClose, primary: true }];
  return (
    <Dialog open={!!open} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '28px' } }}>
      <Box sx={{ position: 'absolute', top: 14, right: 14 }}><DialogClose onClick={onClose} /></Box>
      <DialogContent sx={{ pt: '34px !important', pb: 3.5, px: 4, textAlign: 'center' }}>
        <Box sx={{ width: 58, height: 58, borderRadius: '50%', bgcolor: '#eaf2fb', color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
          <Icon sx={{ fontSize: 30 }} />
        </Box>
        {!!title && <Typography component="h2" sx={{ fontSize: 21, fontWeight: 400, color: '#1c2430', mb: 1 }}>{title}</Typography>}
        {!!message && <Typography sx={{ fontSize: 15.5, fontWeight: 300, color: '#4a5563', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{message}</Typography>}
        {children}
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, mt: 3, flexWrap: 'wrap' }}>
          {buttons.map((b, i) => (
            <Button key={b.label} variant={b.primary ? 'contained' : 'outlined'} onClick={b.onClick} autoFocus={b.primary}
              disabled={!!b.disabled || !!b.busy}
              startIcon={b.busy ? <CircularProgress size={16} color="inherit" /> : undefined}
              sx={{ minWidth: 140, ...(b.danger ? { borderColor: '#1b4f72' } : {}) }}>
              {b.label}
            </Button>
          ))}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
