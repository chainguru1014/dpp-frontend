import React from 'react';
import { MediaViewer } from '@yometel/dpp-admin';

// One picture or video of the product editor, full screen (black, × at the
// top right). media: { kind: 'image' | 'video' | 'youtube', src, title }.
export const Photo = () => (
  <MediaViewer media={{ kind: 'image', src: 'https://api.innosynch.com/files/bg-camel-overcoat-1.jpg' }} onClose={() => {}} />
);
