import React from 'react';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import CloseIcon from '@mui/icons-material/Close';

// A picture or a video shown full screen (client 2026-12-11): the product
// editor's photo and video cards open here. A video plays at once, a
// YouTube video too (muted start is not needed: the click is the gesture).
// media: { kind: 'image' | 'video' | 'youtube', src, title } or null.
export default function MediaViewer({ media, onClose }) {
  const open = !!media;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen
      aria-label={media?.title || 'Full-screen view'}
      PaperProps={{ sx: { bgcolor: '#0b0f14', backgroundImage: 'none' } }}
    >
      {open && (
        <Box
          onClick={onClose}
          sx={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', p: { xs: 2, md: 6 }, boxSizing: 'border-box' }}
        >
          {media.kind === 'image' && (
            <Box component="img" src={media.src} alt={media.title || ''} onClick={(e) => e.stopPropagation()}
              sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block', borderRadius: 1 }} />
          )}
          {media.kind === 'video' && (
            <Box component="video" src={media.src} autoPlay controls playsInline onClick={(e) => e.stopPropagation()}
              sx={{ maxWidth: '100%', maxHeight: '100%', display: 'block', borderRadius: 1, bgcolor: '#000' }} />
          )}
          {media.kind === 'youtube' && (
            <Box onClick={(e) => e.stopPropagation()} sx={{ width: '100%', maxWidth: 'calc((100vh - 96px) * 16 / 9)', aspectRatio: '16 / 9' }}>
              <Box component="iframe" title={media.title || 'YouTube video'}
                src={`https://www.youtube-nocookie.com/embed/${media.src}?autoplay=1&rel=0&playsinline=1`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
                sx={{ width: '100%', height: '100%', border: 0, borderRadius: 1, display: 'block', bgcolor: '#000' }} />
            </Box>
          )}
          <Tooltip title="Close">
            <IconButton aria-label="Close" onClick={onClose}
              sx={{ position: 'absolute', top: 16, right: 16, width: 48, height: 48, bgcolor: 'rgba(255,255,255,0.92)', color: '#16324a', '&:hover': { bgcolor: '#fff' } }}>
              <CloseIcon />
            </IconButton>
          </Tooltip>
        </Box>
      )}
    </Dialog>
  );
}
