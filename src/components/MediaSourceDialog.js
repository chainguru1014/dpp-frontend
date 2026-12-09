import React, { useRef } from 'react';
import { Box, ButtonBase, Dialog, DialogContent, DialogTitle, Typography } from '@mui/material';
import ComputerIcon from '@mui/icons-material/Computer';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import VideocamIcon from '@mui/icons-material/Videocam';
import DialogClose from './DialogClose';

// Where a photo or a video comes from (client 2026-12-09): this computer
// (choose files) or the camera. kind 'photo' | 'video'.
// onFiles(event) gets the file input's change event, as before;
// onCamera() opens the camera (photos: the webcam view; videos: the device's
// camera app where the browser offers one, else the file chooser).
export default function MediaSourceDialog({ open, onClose, kind = 'photo', multiple = false, accept, onFiles, onCamera }) {
  const fileRef = useRef(null);
  const camRef = useRef(null);
  const isVideo = kind === 'video';
  const option = (Icon, title, text, onClick) => (
    <ButtonBase onClick={onClick}
      sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, p: 2.5, borderRadius: '24px', border: '1px solid #dfe5ec', bgcolor: '#fff', textAlign: 'center', '&:hover': { borderColor: '#1b4f72', bgcolor: '#f5f8fc' } }}>
      <Box sx={{ width: 52, height: 52, borderRadius: '50%', bgcolor: '#eaf2fb', color: '#1b4f72', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon /></Box>
      <Typography sx={{ fontSize: 16, color: '#16324a' }}>{title}</Typography>
      <Typography variant="body2" color="text.secondary">{text}</Typography>
    </ButtonBase>
  );
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{isVideo ? 'Add a video' : 'Add photos'}<DialogClose onClick={onClose} /></DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', gap: 1.5, pt: 0.5 }}>
          {option(ComputerIcon, 'From this computer', isVideo ? 'Choose a video file (MP4, MOV or WebM).' : 'Choose one or more pictures.', () => fileRef.current?.click())}
          {option(isVideo ? VideocamIcon : PhotoCameraIcon, isVideo ? 'Record with the camera' : 'Take with the camera', isVideo ? 'Record a short video now.' : 'Take a picture now.', () => {
            if (onCamera) { onClose(); onCamera(); } else camRef.current?.click();
          })}
        </Box>
        <input ref={fileRef} type="file" hidden multiple={multiple} accept={accept || (isVideo ? 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v' : 'image/*')}
          onChange={(e) => { onClose(); onFiles(e); }} />
        <input ref={camRef} type="file" hidden accept={isVideo ? 'video/*' : 'image/*'} capture="environment"
          onChange={(e) => { onClose(); onFiles(e); }} />
      </DialogContent>
    </Dialog>
  );
}
