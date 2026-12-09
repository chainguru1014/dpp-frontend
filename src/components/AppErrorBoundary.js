import React from 'react';
import { Box, Button, Typography } from '@mui/material';

// No more white page (client 2026-12-09). A page opened before an update
// asks for code files the update replaced: reload once to get the new ones.
// Any other error shows a short message with Reload instead.
const isChunkError = (error) => /ChunkLoadError|Loading (CSS )?chunk|Unexpected token '<'|dynamically imported module/i.test(`${error?.name || ''} ${error?.message || ''}`);
const RELOAD_KEY = 'yometel.chunkReload';

export function reloadForNewVersion() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < 30000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch (e) { /* storage blocked: reload anyway */ }
  window.location.reload();
  return true;
}

// Chunks that fail outside React's render (e.g. a lazy import in a handler).
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (e) => { if (isChunkError(e.reason)) reloadForNewVersion(); });
}

export default class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, mount: 0 };
    this.lastRetry = 0;
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('Page error', error, info?.componentStack);
    if (isChunkError(error)) { reloadForNewVersion(); return; }
    // Any other error: draw the page again once, quietly (client 2026-12-09:
    // never a message instead of the page). Only an error that comes
    // straight back shows the message.
    if (Date.now() - this.lastRetry > 10000) {
      this.lastRetry = Date.now();
      setTimeout(() => this.setState((s) => ({ error: null, mount: s.mount + 1 })), 0);
    }
  }

  render() {
    const { error, mount } = this.state;
    if (!error) return <React.Fragment key={mount}>{this.props.children}</React.Fragment>;
    if (Date.now() - this.lastRetry < 1000 || isChunkError(error)) return null;
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#eef2f7', p: 3 }}>
        <Box sx={{ maxWidth: 460, bgcolor: '#fff', borderRadius: '24px', p: 4, textAlign: 'center', boxShadow: '0 8px 24px rgba(31,51,97,0.08)' }}>
          <Typography sx={{ fontSize: 22, fontWeight: 300, color: '#16324a', mb: 1 }}>This page could not be shown</Typography>
          <Typography color="text.secondary" sx={{ mb: 2.5 }}>
            {isChunkError(error) ? 'A newer version is available. Please reload the page.' : 'Something went wrong. Please reload the page.'}
          </Typography>
          <Button variant="contained" onClick={() => window.location.reload()}>Reload page</Button>
          <Typography variant="caption" component="p" sx={{ mt: 2, color: '#8a97a6', wordBreak: 'break-word' }}>{String(error?.message || error).slice(0, 200)}</Typography>
        </Box>
      </Box>
    );
  }
}
