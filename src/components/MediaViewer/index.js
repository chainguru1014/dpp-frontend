import React, { useMemo } from 'react';
import MediaLightbox from '../MediaLightbox';

// A picture or a video of the product editor shown full screen (client
// 2026-12-11): the same viewer as the photos of a product's card on the
// Products page (black, X at the top right, a video plays at once with the
// sound button), with this one item only, so no arrows and no "1 / 9".
// media: { kind: 'image' | 'video' | 'youtube', src, title } or null.
export default function MediaViewer({ media, onClose }) {
  const slides = useMemo(() => {
    if (!media) return [];
    if (media.kind === 'image') return [{ type: 'image', src: media.src }];
    if (media.kind === 'youtube') return [{ type: 'video', video: { url: '', description: media.title || '', videoId: media.src, fileUrl: '' } }];
    return [{ type: 'video', video: { url: media.src, description: media.title || '', videoId: '', fileUrl: media.src } }];
  }, [media]);
  return <MediaLightbox open={!!media} slides={slides} index={0} onClose={onClose} />;
}
