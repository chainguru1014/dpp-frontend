import React, { useEffect, useRef, useState } from 'react';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';
import SaveIcon from '@mui/icons-material/Save';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import MovieIcon from '@mui/icons-material/Movie';
import YouTubeIcon from '@mui/icons-material/YouTube';
import { getFileUrl, getYoutubeVideoId, isVideoFileUrl, uploadVideo } from '../../helper';
import MediaSourceDialog from '../MediaSourceDialog';
import RemoveButton from '../RemoveButton';
import MediaViewer from '../MediaViewer';

// A product's video list: each entry is { url, description }, where url is a
// YouTube link typed in, or an uploaded video file (MP4/WebM/MOV). The app
// and the preview play both kinds.
// onSave (optional): saves the product; each card with a change (a new
// YouTube link, an edited description) shows a Save button at once (client
// 2026-12-10).
export default function VideoListEditor({ videos, onChange, title, hint, onSave }) {
  const list = Array.isArray(videos) ? videos : [];
  // What was last saved, to tell which cards changed since.
  const savedRef = useRef(null);
  if (savedRef.current == null) savedRef.current = list.map((v) => JSON.stringify({ url: v.url || '', description: v.description || '' }));
  const [savingAt, setSavingAt] = useState(-1);
  const [, force] = useState(0);
  const sigOf = (v) => JSON.stringify({ url: v.url || '', description: v.description || '' });
  // A typed link must be a YouTube video's address (client 2026-12-10).
  const linkOk = (v) => isVideoFileUrl(v.url) || !!getYoutubeVideoId(v.url);
  const changed = (v, i) => !!onSave && !!String(v.url || '').trim() && linkOk(v) && savedRef.current[i] !== sigOf(v);
  // YouTube pictures: the 16:9 one first (no black bars), then the others;
  // an id that has none left shows the plain YouTube mark.
  const THUMBS = ['mqdefault', 'hqdefault', '0'];
  const [thumbTry, setThumbTry] = useState({});
  const nextThumb = (id) => setThumbTry((m) => ({ ...m, [id]: (m[id] || 0) + 1 }));
  // A card just added: scrolled into view (and a YouTube card's link field
  // focused) so it is never hidden below the fold (client 2026-12-11).
  const cardRefs = useRef([]);
  const revealRef = useRef(null);
  useEffect(() => {
    if (revealRef.current == null) return;
    const el = cardRefs.current[list.length - 1];
    const focusLink = revealRef.current === 'link';
    revealRef.current = null;
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (focusLink) {
      const input = el.querySelector('input');
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 250);
    }
  }, [list.length]);
  const saveCard = async (i) => {
    setSavingAt(i);
    const ok = await onSave();
    setSavingAt(-1);
    if (ok !== false && ok != null) { savedRef.current = list.map(sigOf); force((n) => n + 1); }
  };
  // A video removed or uploaded counts as saved when the product is saved
  // elsewhere; a new product (no onSave) never shows the button.
  useEffect(() => { if (!onSave) savedRef.current = list.map(sigOf); });
  const [uploading, setUploading] = useState(false);
  // After an upload: save with the new list (the parent's onSave of the
  // next render sees it).
  const autoSaveRef = useRef(false);
  useEffect(() => {
    if (!autoSaveRef.current || !onSave) return;
    autoSaveRef.current = false;
    saveCard(list.length - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.length]);
  const [pick, setPick] = useState(false);
  // The video open full screen (client 2026-12-11): a click on its picture.
  const [viewing, setViewing] = useState(null);

  const update = (index, field, value) => {
    onChange(list.map((v, i) => (i === index ? { ...v, [field]: value } : v)));
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const url = await uploadVideo(body);
      // An uploaded video is saved at once (client 2026-12-10): no Save
      // button for it; one appears only when its description is changed.
      if (url) { autoSaveRef.current = !!onSave; revealRef.current = 'card'; onChange([...list, { url, description: file.name.replace(/\.[^.]+$/, '') }]); }
    } finally {
      setUploading(false);
    }
  };

  // The title with Add / Upload on its right, then the videos as cards,
  // four to a row (client 2026-12-09): the same on every tab.
  // Upload first (gradient), then a YouTube link (client 2026-12-09);
  // Upload asks: this computer or the camera.
  const addButtons = (
    <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
      <Button variant="contained" startIcon={<UploadFileIcon />} disabled={uploading} onClick={() => setPick(true)}>
        {uploading ? 'Uploading…' : 'Upload a video'}
      </Button>
      <Button variant="outlined" startIcon={<AddIcon />} onClick={() => { revealRef.current = 'link'; onChange([...list, { url: '', description: '' }]); }}>
        YouTube video
      </Button>
      <MediaSourceDialog open={pick} onClose={() => setPick(false)} kind="video" onFiles={handleUpload} />
    </Stack>
  );

  return (
    <Box component="section">
      {/* The buttons level with the title and its line (client 2026-12-09). */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: list.length ? 1.5 : 0 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          {title && <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>{title}</Typography>}
          {hint && <Typography variant="body2" color="text.secondary">{hint}</Typography>}
        </Box>
        {addButtons}
      </Box>
      {list.length > 0 && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.5 }}>
          {list.map((video, i) => {
            const isFile = isVideoFileUrl(video.url);
            const ytId = isFile ? '' : getYoutubeVideoId(video.url);
            const ytThumb = ytId && (thumbTry[ytId] || 0) < THUMBS.length ? THUMBS[thumbTry[ytId] || 0] : '';
            return (
              <Box key={i} ref={(el) => { cardRefs.current[i] = el; }} sx={{ scrollMarginBottom: 16, scrollMarginTop: 16, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1, p: 1, border: '1px solid #e3e8ef', borderRadius: '16px', bgcolor: '#fff', position: 'relative' }}>
                {/* Its first picture (client 2026-12-09): the poster, else the
                    first frame; a YouTube video's own picture. A click plays it
                    full screen (client 2026-12-11). */}
                <Box
                  role={isFile || ytId ? 'button' : undefined}
                  tabIndex={isFile || ytId ? 0 : undefined}
                  aria-label={isFile || ytId ? `Play video ${i + 1} full screen` : undefined}
                  onClick={isFile || ytId ? () => setViewing(isFile ? { kind: 'video', src: getFileUrl(video.url), title: video.description } : { kind: 'youtube', src: ytId, title: video.description }) : undefined}
                  onKeyDown={isFile || ytId ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } : undefined}
                  sx={isFile || ytId ? { cursor: 'zoom-in', borderRadius: '10px', outline: 'none', transition: 'box-shadow .15s', '&:hover, &:focus-visible': { boxShadow: '0 0 0 2px rgba(47,128,200,0.45)' } } : undefined}
                >
                {isFile ? (
                  video.poster
                    ? <Box component="img" src={getFileUrl(video.poster)} alt="" sx={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', bgcolor: '#eef1f6', borderRadius: '10px', display: 'block' }} />
                    : <Box component="video" src={`${getFileUrl(video.url)}#t=0.5`} preload="metadata" muted playsInline
                      sx={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', bgcolor: '#eef1f6', borderRadius: '10px', display: 'block' }} />
                ) : ytThumb ? (
                  // A YouTube video: its whole picture with the YouTube mark on
                  // it, as soon as the link is a video's address (client
                  // 2026-12-11). YouTube answers a missing picture with a
                  // 120 px grey one, so that counts as missing too.
                  <Box sx={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', bgcolor: '#000' }}>
                    <Box component="img" key={`${ytId}-${ytThumb}`} src={`https://i.ytimg.com/vi/${ytId}/${ytThumb}.jpg`} alt=""
                      onError={() => nextThumb(ytId)}
                      onLoad={(e) => { if (e.currentTarget.naturalWidth <= 120) nextThumb(ytId); }}
                      sx={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'contain', display: 'block' }} />
                    <YouTubeIcon aria-label="YouTube video" sx={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', fontSize: 56, color: '#ff0000', filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.35))' }} />
                  </Box>
                ) : (
                  // A YouTube link not added yet (or without a picture): the YouTube mark.
                  <Box sx={{ width: '100%', aspectRatio: '16 / 10', borderRadius: '10px', bgcolor: '#eef1f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {isFile ? <MovieIcon sx={{ fontSize: 34, color: '#1b4f72' }} /> : <YouTubeIcon sx={{ fontSize: 52, color: '#ff0000' }} />}
                  </Box>
                )}
                </Box>
                {changed(video, i) && (
                  <Tooltip title="Save this video">
                    <span style={{ position: 'absolute', top: 12, left: 12 }}>
                      <IconButton size="small" aria-label={`Save video ${i + 1}`} onClick={() => saveCard(i)} disabled={savingAt >= 0}
                        sx={{ bgcolor: '#1b4f72', color: '#fff', '&:hover': { bgcolor: '#123a56' }, '&.Mui-disabled': { bgcolor: '#9fb3c6', color: '#fff' } }}>
                        {savingAt === i ? <CircularProgress size={16} sx={{ color: '#fff' }} /> : <SaveIcon fontSize="small" />}
                      </IconButton>
                    </span>
                  </Tooltip>
                )}
                <Box sx={{ position: 'absolute', top: 12, right: 12 }}>
                  <RemoveButton what={`video ${i + 1}`} message="It is taken off this product when you save." onRemove={() => onChange(list.filter((_, x) => x !== i))}
                    sx={{ bgcolor: 'rgba(255,255,255,0.92)', '&:hover': { bgcolor: '#fff' } }} />
                </Box>
                {isFile ? (
                  <Typography variant="caption" color="text.secondary" noWrap title={String(video.url)}>
                    {String(video.url).split('/').pop()}
                  </Typography>
                ) : (
                  <TextField size="small" label="YouTube link" placeholder="https://www.youtube.com/watch?v=…"
                    value={video.url || ''} onChange={(e) => update(i, 'url', e.target.value.trim())}
                    error={!!String(video.url || '').trim() && !linkOk(video)}
                    helperText={String(video.url || '').trim() && !linkOk(video) ? 'Please paste a YouTube video’s address.' : undefined} />
                )}
                <TextField size="small" label="Short description"
                  value={video.description || ''}
                  onChange={(e) => update(i, 'description', e.target.value)} />
              </Box>
            );
          })}
        </Box>
      )}
      <MediaViewer media={viewing} onClose={() => setViewing(null)} />
    </Box>
  );
}
