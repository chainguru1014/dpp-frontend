import React, { useEffect, useRef } from 'react';

// Photos or a video from this computer. kind 'photo' | 'video'. Opening it
// (open = true) shows the file chooser at once; onFiles({ target: { files } })
// gets the chosen files.
export default function MediaSourceDialog({ open, onClose, kind = 'photo', multiple = false, accept, onFiles }) {
  // From this computer only (client 2026-12-10): no "computer or camera"
  // choice; the file chooser opens straight away.
  const fileRef = useRef(null);
  const isVideo = kind === 'video';
  useEffect(() => {
    if (!open) return;
    fileRef.current?.click();
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <input ref={fileRef} type="file" hidden multiple={multiple} accept={accept || (isVideo ? 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v' : 'image/*')}
      onChange={(e) => {
        // The handler gets its own copy of the files (the box is cleared
        // so the same file can be chosen again).
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        // A full event shape: handlers call stopPropagation / preventDefault
        // (a missing one threw and nothing was uploaded, 2026-12-10).
        const noop = () => {};
        if (files.length) onFiles({ target: { files, value: '' }, currentTarget: { files }, stopPropagation: noop, preventDefault: noop, persist: noop });
      }} />
  );
}
