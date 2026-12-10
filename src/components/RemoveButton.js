import React from 'react';
import { IconButton, Tooltip } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { confirmAction } from '../utils/feedbackBus';

// Every remove icon in the admin (client 2026-12-10): one icon, one colour,
// and it always asks first with the standard popup.
//   <RemoveButton what="this photo" onRemove={() => …} />
// `what` names the thing ("this photo", "material 2"); `message` says what
// happens after (optional); `confirm={false}` skips the question only where
// the item is still empty and nothing would be lost.
export const REMOVE_COLOR = '#1b4f72';

export const confirmRemove = (what, message) => confirmAction({
  title: `Remove ${what}?`,
  message: message || 'You can add it again later if you need it.',
  confirmText: 'Remove',
  danger: true,
});

export default function RemoveButton({ what = 'this item', message, onRemove, confirm = true, size = 'small', disabled, sx, iconSize = 20, label }) {
  const press = async (e) => {
    e?.stopPropagation?.();
    if (confirm && !(await confirmRemove(what, message))) return;
    onRemove?.();
  };
  return (
    <Tooltip title={label || `Remove ${what}`}>
      <span style={{ display: 'inline-flex', flex: 'none' }}>
        <IconButton size={size} onClick={press} disabled={disabled} aria-label={label || `Remove ${what}`}
          sx={{ color: REMOVE_COLOR, ...sx }}>
          <DeleteOutlineIcon sx={{ fontSize: iconSize }} />
        </IconButton>
      </span>
    </Tooltip>
  );
}
