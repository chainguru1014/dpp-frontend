import './App.css';
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, useParams, useSearchParams, useLocation, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { CacheProvider } from '@emotion/react';
import CssBaseline from '@mui/material/CssBaseline';
import theme from './theme';
import { themeCache } from './themes/colorThemes';
import GlobalLoadingBar from './components/GlobalLoadingBar';
import GlobalFeedback from './components/GlobalFeedback';
import { ImageCropHost } from './components/ImageCrop';
import Loader from './components/Loader';
import AppErrorBoundary from './components/AppErrorBoundary';

// Route-level code splitting. The consumer scan landing (PublicProductPage) is
// by far the most-hit "first visit", so the heavy admin panel (`./pages` — MUI
// DataGrid, PDF tooling, socket.io, the whole dashboard) is pulled only when
// its route is actually entered, not on every page load.
const Page = lazy(() => import('./pages'));
const PublicProductPage = lazy(() => import('./pages/PublicProductPage'));

const RouteFallback = () => <Loader label="Loading…" minHeight="100vh" />;

function PublicProductRoute() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const qrcodeKey = searchParams.get('qrcode');

  if (qrcodeKey) {
    // Backward compatibility: qrcode can be a full URL, extract /product/:id/:qrcodeId if present.
    const match = String(qrcodeKey).match(/\/product\/([^/?#]+)\/([^/?#]+)/i);
    if (match) {
      return <Navigate to={`/product/${encodeURIComponent(match[1])}/${encodeURIComponent(match[2])}`} replace />;
    }
    return <PublicProductPage qrcodeKey={qrcodeKey} />;
  }

  // No qrcode parameter: the admin panel, at its own address. It used to be
  // drawn right here, so signing in (which moves to /admin/dashboard, the
  // other route) built the whole panel a second time and every dashboard
  // request went out twice.
  return <Navigate to={{ pathname: '/admin', search: location.search, hash: location.hash }} replace />;
}

function PublicProductPageWrapper() {
  const { productId, qrcodeId } = useParams();
  return <PublicProductPage productId={productId} qrcodeId={qrcodeId} />;
}

// GS1 Digital Link: /01/<GTIN>/21/<item number>
function Gs1ProductPageWrapper() {
  const { gtin, serial } = useParams();
  return <PublicProductPage gtin={gtin} serial={serial} />;
}

function App() {
  return (
    <div className="App">
      <CacheProvider value={themeCache}>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <GlobalLoadingBar />
          <GlobalFeedback />
          {/* Move / zoom / crop before any picture is uploaded. */}
          <ImageCropHost />
          <BrowserRouter>
            <AppErrorBoundary>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/product/:productId/:qrcodeId" element={<PublicProductPageWrapper />} />
                <Route path="/01/:gtin/21/:serial" element={<Gs1ProductPageWrapper />} />
                <Route path="/" element={<PublicProductRoute />} />
                <Route path="/admin/*" element={<Page />} />
                {/* The separate Staff Login is gone — staff sign in on the
                    normal login (their email is detected as an employee). Old
                    /staff links land there. */}
                <Route path="/staff/*" element={<Navigate to="/admin" replace />} />
              </Routes>
            </Suspense>
            </AppErrorBoundary>
          </BrowserRouter>
        </ThemeProvider>
      </CacheProvider>
    </div>
  );
}

export default App;
