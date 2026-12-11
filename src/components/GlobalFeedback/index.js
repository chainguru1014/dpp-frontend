import MessageDialog from '../MessageDialog';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import React, { useEffect, useState } from 'react';
import DialogClose from '../DialogClose';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  Typography,
} from '@mui/material';
import { subscribe } from '../../utils/feedbackBus';

// Renders utils/feedbackBus.js events: toast messages (bottom of the screen,
// long enough to read) and one confirmation dialog at a time.
const GlobalFeedback = () => {
  const [toast, setToast] = useState(null);
  const [confirm, setConfirm] = useState(null);

  useEffect(
    () =>
      subscribe((event) => {
        if (event.type === 'toast') setToast({ ...event, key: Date.now() });
        if (event.type === 'confirm') setConfirm(event);
      }),
    []
  );

  const answer = (value) => {
    confirm?.resolve(value);
    setConfirm(null);
  };

  const opts = confirm?.options || {};

  return (
    <>
      <Snackbar
        key={toast?.key}
        open={!!toast}
        autoHideDuration={toast?.severity === 'error' ? 9000 : 6000}
        onClose={(_, reason) => reason !== 'clickaway' && setToast(null)}
        // Top of the screen, just under the top bar: bottom toasts covered
        // dialog buttons (e.g. the product form's Next / Add product).
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ top: { xs: 72, sm: 76 } }}
      >
        {toast ? (
          <Alert
            severity={toast.severity}
            variant="filled"
            onClose={() => setToast(null)}
            sx={{ fontSize: '1rem', alignItems: 'center', maxWidth: 560 }}
          >
            {toast.message}
          </Alert>
        ) : undefined}
      </Snackbar>

      {/* The standard message look (components/MessageDialog). */}
      <MessageDialog
        open={!!confirm}
        onClose={() => answer(false)}
        title={opts.title || 'Please confirm'}
        message={opts.message}
        icon={opts.danger ? DeleteOutlineIcon : HelpOutlineIcon}
        // Optional: a short list of what is affected, then a closing note.
        children={(opts.details?.length || opts.note) ? (
          <>
            {!!opts.details?.length && (
              <Box component="ul" sx={{ textAlign: 'left', bgcolor: '#f4f6f9', borderRadius: '16px', m: 0, mt: 2, py: 1.5, pl: 4.5, pr: 2 }}>
                {opts.details.map((line) => (
                  <Typography component="li" key={line} sx={{ fontSize: 15, fontWeight: 300, color: '#1c2430', lineHeight: 1.7 }}>{line}</Typography>
                ))}
              </Box>
            )}
            {!!opts.note && <Typography sx={{ fontSize: 15.5, fontWeight: 300, color: '#4a5563', lineHeight: 1.6, mt: 2 }}>{opts.note}</Typography>}
          </>
        ) : undefined}
        actions={[
          { label: opts.cancelText || 'Cancel', onClick: () => answer(false) },
          { label: opts.confirmText || 'OK', onClick: () => answer(true), primary: true, danger: !!opts.danger },
        ]}
      />
    </>
  );
};

export default GlobalFeedback;
