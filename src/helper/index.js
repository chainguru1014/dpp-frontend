import axios from 'axios';
import { notify, notifyError, notifySuccess } from '../utils/feedbackBus';

// Backend URL configuration.
// In hosting, set REACT_APP_BACKEND_URL to your public backend URL.
const normalizeBaseUrl = (url) => {
    if (!url) return '';
    return url.endsWith('/') ? url : `${url}/`;
};

const buildUrl = (base, path) => {
    const safeBase = normalizeBaseUrl(base);
    const safePath = (path || '').replace(/^\/+/, '');
    return `${safeBase}${safePath}`;
};

export const Backend_URL = normalizeBaseUrl(
    process.env.REACT_APP_BACKEND_URL || 'https://api.innosynch.com/'
);
export const FILE_BASE_URL = buildUrl(Backend_URL, 'files/');

// Every call to our API carries the signed-in session's token, unless the
// call sets its own. Adding, changing and removing brand companies and the
// admin lists need it (the server checks it is the Yometel admin).
const storedToken = () => {
    try {
        return window.sessionStorage.getItem('dpp_auth_token') || window.localStorage.getItem('dpp_auth_token') || '';
    } catch (e) {
        return '';
    }
};
axios.interceptors.request.use((config) => {
    const url = String(config.url || '');
    const token = storedToken();
    if (token && url.startsWith(Backend_URL)) {
        config.headers = config.headers || {};
        const has = typeof config.headers.get === 'function' ? config.headers.get('Authorization') : config.headers.Authorization;
        if (!has) {
            if (typeof config.headers.set === 'function') config.headers.set('Authorization', `Bearer ${token}`);
            else config.headers.Authorization = `Bearer ${token}`;
        }
    }
    return config;
});

export const getFileUrl = (filename) => {
    if (!filename) return '';
    // If it's already an absolute URL, return as-is
    if (/^https?:\/\//i.test(filename)) {
        return filename;
    }
    const cleanFilename = String(filename).replace(/^\/+/, '');
    if (cleanFilename.startsWith('files/')) {
        return buildUrl(Backend_URL, cleanFilename);
    }
    return buildUrl(FILE_BASE_URL, encodeURIComponent(cleanFilename));
};

// A smaller copy of one of our uploaded pictures, for something drawn
// `cssWidth` px wide (thumbnails, cards, avatars, logos): the server makes it
// once (backend app.ts, /files/<name>?w=) and browsers keep it for a year.
// A product photo of 150-330 KB becomes ~10-50 KB. Anything else (other
// sites' pictures, videos, PDFs, SVGs) gets the usual address. Full-screen
// viewers keep getFileUrl, the original.
const SIZED_WIDTHS = [160, 320, 480, 640, 960, 1280];
export const getSizedFileUrl = (filename, cssWidth) => {
    const url = getFileUrl(filename);
    if (!url || !cssWidth || !url.startsWith(FILE_BASE_URL)) return url;
    if (!/\.(jpe?g|png|webp)$/i.test(url.split(/[?#]/)[0])) return url;
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    const want = cssWidth * Math.min(dpr, 3);
    const w = SIZED_WIDTHS.find((s) => s >= want) || SIZED_WIDTHS[SIZED_WIDTHS.length - 1];
    return `${url}${url.includes('?') ? '&' : '?'}w=${w}`;
};

// Pull the 11-char video id out of any common YouTube URL shape
// (watch?v=, youtu.be/, /embed/, /shorts/). Returns '' when it isn't one.
export const getYoutubeVideoId = (url) => {
    if (!url) return '';
    const m = String(url).match(
        /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|v\/))([A-Za-z0-9_-]{11})/,
    );
    if (m) return m[1];
    const bare = String(url).trim();
    return /^[A-Za-z0-9_-]{11}$/.test(bare) ? bare : '';
};

// Normalize whatever the API returns for a product's `images` field (a
// keyed object instead of a flat array, stray non-string entries) into a
// clean array of filename/URL strings — a plain `images || []` fallback
// still breaks when images comes back as an object, since the resulting
// non-array value's own .map() call throws instead of rendering "no image".
export const normalizeProductImages = (images) => {
    if (!images) return [];
    const arr = Array.isArray(images) ? images : Object.values(images);
    return arr.filter((v) => typeof v === 'string' && v.trim());
};

// An uploaded video file (upload/video) rather than a YouTube link.
export const isVideoFileUrl = (url) => /\.(mp4|webm|mov|m4v|ogv|ogg)(\?.*)?$/i.test(String(url || ''));

// Normalize whatever the API returns for a product's `videos` field into a
// clean [{ url, description, videoId, fileUrl }] list: videoId for a YouTube
// link, fileUrl for an uploaded video file. Anything else is dropped.
export const normalizeProductVideos = (videos) => {
    if (!videos) return [];
    const arr = Array.isArray(videos) ? videos : Object.values(videos);
    return arr
        .map((v) => {
            const url = typeof v === 'string' ? v : v?.url || '';
            const description = (typeof v === 'object' && v?.description) || '';
            const videoId = getYoutubeVideoId(url);
            if (videoId) return { url, description, videoId, fileUrl: '' };
            return isVideoFileUrl(url) ? { url, description, videoId: '', fileUrl: url } : null;
        })
        .filter(Boolean);
};

export const getCompanyInfo = async (wallet) => {
    const res = await axios.get(`${Backend_URL}company/info/${wallet}`);
    // console.log(res);
    return res.data.data.doc;
}

export const getAdminUserData = async (status) => {
    try {
        const params = {};
        if (status && status !== 'all') {
            // @ts-ignore
            params.status = status;
        }
        const res = await axios.get(`${Backend_URL}user/admin-data`, { params });
        return res.data.data;
    } catch (err) {
        console.log(err);
        return { users: [], companies: [] };
    }
};

export const login = async (data) => {
    try {
        const res = await axios.post(`${Backend_URL}company/auth`, data);
        // console.log(res);
        // updateCompanyStatus(res.data.data.doc);
        const doc = res?.data?.data?.doc;
        return doc ?? null;
    } catch (err) {
        console.log(err);
        const message = err.response?.data?.message;
        notifyError(message || err.message || 'Sign-in failed. Please try again.');
        return null;
    }
}

export const registerCompany = async (data) => {
    try {
        const res = await axios.post(`${Backend_URL}company`, data);
        if (res.data.status === 'success') {
            if (res.data.warning) notify(`Company added. ${res.data.warning}`, 'warning');
            else notifySuccess('Company added. Its Supervisor gets an email to sign in.');
            // Return the company document from response
            return res.data.data.doc || res.data.data;
        } else {
            notifyError(`The company could not be created${res.data.message ? ` (${res.data.message})` : ''}. Please try again.`);
            return null;
        }
    } catch (err) {
        console.error('Registration error:', err);
        const errorMessage = err.response?.data?.message || err.message || 'Registration could not be completed. Please try again.';
        notifyError(`The company could not be created${errorMessage ? ` (${errorMessage})` : ''}. Please try again.`);
        return null;
    }
}

export const checkUsernameExists = async (name) => {
    try {
        const username = (name || '').trim();
        if (!username) return false;
        const res = await axios.post(`${Backend_URL}user/check-username`, { name: username });
        return !!res.data?.exists;
    } catch (err) {
        console.error('Username check error:', err);
        return false;
    }
}

// Quiet company login (no alert) — used by the admin panel auth flow.
// The admin account and brand accounts live in the companies collection.
export const loginCompany = async (data) => {
    try {
        const res = await axios.post(`${Backend_URL}company/auth`, data);
        return res?.data?.data?.doc ?? null;
    } catch (err) {
        return null;
    }
}

// ----- Passwordless auth (Google / Apple / email OTP) -----
// All 4 auth-completing endpoints (google, apple, otp/verify, profile/complete)
// return the same envelope shape as the legacy `/user/google-login` response
// (see backend controllers/userController.ts `buildUserResponse`): a JWT
// `token` plus a `user` record that now also carries `actorKind` ('User' |
// 'Company') and `profileCompleted`.
const normalizeAuthResponse = (res) => {
    if (res?.data?.status === 'success' && res.data.user) {
        return {
            user: res.data.user,
            token: res.data.token || '',
            message: res.data.message || '',
            // 'Employee' when the email belongs to a staff employee.
            actorKind: res.data.actorKind || res.data.user.actorKind || '',
        };
    }
    return null;
};

// Sends the Google Identity Services ID token (the `credential` JWT from the
// GIS callback) to the backend, which verifies it and finds-or-creates the user.
export const googleLogin = async (idToken) => {
    try {
        const res = await axios.post(`${Backend_URL}auth/google`, { idToken });
        return normalizeAuthResponse(res);
    } catch (err) {
        console.log(err);
        notifyError(err.response?.data?.message || err.message || 'Google sign-in could not be completed. Please try again.');
        return null;
    }
}

// Sends Apple's identity token (JWT) plus, on first-ever authorization only,
// the name Apple handed back client-side (Apple never repeats it on later logins).
export const appleLogin = async (identityToken, user) => {
    try {
        const payload = user ? { identityToken, user } : { identityToken };
        const res = await axios.post(`${Backend_URL}auth/apple`, payload);
        return normalizeAuthResponse(res);
    } catch (err) {
        console.log(err);
        notifyError(err.response?.data?.message || err.message || 'Apple sign-in could not be completed. Please try again.');
        return null;
    }
}

// Requests a 6-digit email OTP. Unlike the other auth helpers this does NOT
// alert() on failure — the OTP UI shows its own inline state (sending / sent /
// rate-limited), so the caller needs the raw { ok, message } result to render.
// `mode`: 'signin' (default) hits the sign-in-only endpoint, which refuses to
// send a code for an unregistered email; 'signup' hits the endpoint that
// creates the account (and refuses if it already exists) — see
// backend/controllers/authController.ts otpRequest/signupOtpRequest.
export const requestOtp = async (email, mode = 'signin') => {
    try {
        const endpoint = mode === 'signup' ? 'auth/signup/otp/request' : 'auth/otp/request';
        const res = await axios.post(`${Backend_URL}${endpoint}`, { email });
        return { ok: true, message: res?.data?.message || 'Code sent. Please check your email.' };
    } catch (err) {
        const message =
            err.response?.data?.message ||
            (err.response?.status === 429 ? 'Please wait a moment before requesting another code.' : null) ||
            err.message ||
            'The code could not be sent. Please try again.';
        return { ok: false, message };
    }
}

// Verifies the 6-digit code. Also returns { ok, message } (rather than
// throwing/alerting) so the inline OTP form can show "invalid/expired code"
// without a blocking alert.
// Until release, for testing: sign straight in to the test account for a
// role ('admin' | 'supervisor' | 'employee' | 'consumer'). The server only
// allows it while PREVIEW_AUTO_LOGIN=on.
// With creds ({ email, password }, client 2026-12-22): the email and
// password typed on the form after the role is chosen.
export const previewLogin = async (role, creds) => {
    try {
        const res = creds
            ? await axios.post(`${Backend_URL}auth/preview-password-login`, { role, email: creds.email, password: creds.password })
            : await axios.post(`${Backend_URL}auth/preview-login`, { role });
        const normalized = normalizeAuthResponse(res);
        if (!normalized) return { ok: false, message: res?.data?.message || 'Sign-in could not be completed. Please try again.' };
        return { ok: true, ...normalized };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'Sign-in could not be completed. Please try again.' };
    }
}

// Each role's test email and password, to fill in the sign-in form ({}
// when test sign-in is off).
export const previewAccounts = async () => {
    try {
        const res = await axios.get(`${Backend_URL}auth/preview-accounts`);
        return res?.data?.data || {};
    } catch (err) {
        return {};
    }
}

export const verifyOtp = async (email, code) => {
    try {
        const res = await axios.post(`${Backend_URL}auth/otp/verify`, { email, code });
        // A staff employee's email comes back with actorKind 'Employee' and is
        // signed in as that employee (see AuthContext.applyAuthResult).
        const normalized = normalizeAuthResponse(res);
        if (!normalized) return { ok: false, message: res?.data?.message || 'That code is incorrect or has expired.' };
        return { ok: true, ...normalized };
    } catch (err) {
        const message = err.response?.data?.message || err.message || 'That code is incorrect or has expired.';
        return { ok: false, message };
    }
}

// Completes the profile for a passwordless account whose `profileCompleted`
// is still false. Requires the JWT issued by whichever auth step signed the
// user in (google/apple/otp-verify).
export const completeProfile = async (data, token) => {
    try {
        const res = await axios.post(`${Backend_URL}auth/profile/complete`, data, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return normalizeAuthResponse(res);
    } catch (err) {
        console.log(err);
        notifyError(err.response?.data?.message || err.message || 'Could not save your details. Please try again.');
        return null;
    }
}

// Records (or changes) the AI Concierge personalization consent decision —
// see authController.aiConciergeConsent. Does NOT alert() on failure; the
// consent screen shows its own inline error like the OTP flow does.
export const saveAiConciergeConsent = async (consent, token) => {
    try {
        const res = await axios.post(`${Backend_URL}auth/ai-concierge-consent`, { consent }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return normalizeAuthResponse(res);
    } catch (err) {
        console.log(err);
        return null;
    }
}

// Admin scan-history feed (filters + search + pagination).
export const getScanHistory = async (params) => {
    try {
        const res = await axios.get(`${Backend_URL}qrcode/scan/history`, { params });
        return res?.data || { data: [], total: 0 };
    } catch (err) {
        console.log(err);
        return { data: [], total: 0 };
    }
}

// Ownership-transfer history for a single product (per-product history dialog).
export const getProductTransfers = async (productId) => {
    try {
        const res = await axios.get(`${Backend_URL}transfer/product/${productId}`);
        return res?.data || { data: [], total: 0 };
    } catch (err) {
        console.log(err);
        return { data: [], total: 0 };
    }
}

// All ownership transfers (filters + pagination) for the admin Trace page.
export const getAllTransfers = async (params) => {
    try {
        const res = await axios.get(`${Backend_URL}transfer/list`, { params });
        return res?.data || { data: [], total: 0 };
    } catch (err) {
        console.log(err);
        return { data: [], total: 0 };
    }
}

// Check whether a recipient email already belongs to a registered user.
export const lookupRecipient = async (email) => {
    try {
        const res = await axios.get(`${Backend_URL}transfer/recipient`, { params: { email } });
        return res?.data || { exists: false, user: null };
    } catch (err) {
        console.log(err);
        return { exists: false, user: null };
    }
}

// How many units the acting party can transfer for a product (drives input max).
export const getTransferAvailable = async (productId, actor) => {
    try {
        const res = await axios.get(`${Backend_URL}transfer/available`, {
            params: { product_id: productId, actor_kind: actor?.kind, actor_id: actor?.id },
        });
        return res?.data || { available: 0, total_minted: 0 };
    } catch (err) {
        console.log(err);
        return { available: 0, total_minted: 0 };
    }
}

// Owner-initiated ownership transfer (quantity + receiver email + method).
export const ownerTransfer = async (payload) => {
    try {
        const res = await axios.post(`${Backend_URL}transfer/owner-initiate`, payload);
        return res?.data || null;
    } catch (err) {
        return { status: 'fail', message: err?.response?.data?.message || 'The transfer could not be completed. Please try again.' };
    }
}

// Dashboard analytics (totals, series, breakdowns, top lists). `filters` is
// an optional object of { date_from, date_to, item_category, origin_country,
// destination_country, city } — all optional, applied server-side.
export const getAnalytics = async (ownerKind, ownerId, filters = {}) => {
    try {
        const params = { ...(ownerKind && ownerId ? { owner_kind: ownerKind, owner_id: ownerId } : {}), tz: new Date().getTimezoneOffset(), ...filters };
        const res = await axios.get(`${Backend_URL}qrcode/analytics`, { params });
        return res?.data?.data || null;
    } catch (err) {
        console.log(err);
        return null;
    }
}

export const addProduct = async (data) => {
    try {
        const res = await axios.post(`${Backend_URL}product`, data);
        notifySuccess('Product added.');
        // The new product (truthy), so the caller can offer what to do next with it.
        return res.data?.data?.doc || true;
    } catch(err) {
        console.log(err);
        notifyError(`The product could not be added (${err.response?.data?.message || err.message}). Please try again.`);
        return false;
    }
}

export const updateProduct = async (data) => {
    try {
        await axios.put(`${Backend_URL}product/${data._id}`, data);
        // The caller says "saved" once everything has reloaded.
        return true;
    } catch(err) {
        console.log(err);
        notifyError(`The product could not be saved (${err.response?.data?.message || err.message}). Please try again.`);
        return false;
    }
}

// What removing a product would delete (codes, scans, owners …), for the
// confirm popup. null when it could not be read.
export const getProductRemovalSummary = async (id) => {
    try {
        const res = await axios.post(`${Backend_URL}product/${id}/removal-summary`);
        return res.data?.data || null;
    } catch (err) {
        console.log(err);
        return null;
    }
}

export const removeProduct = async (id, name) => {
    try {
        await axios.delete(`${Backend_URL}product/${id}`);
        notifySuccess(name ? `“${name}” has been removed.` : 'The product has been removed.');
        return true;
    } catch(err) {
        console.log(err);
        notifyError(`The product could not be removed (${err.response?.data?.message || err.message}). Please try again.`);
        return false;
    }
}

export const printProductQRCodes = async (id, count) => {
    try {
        const res = await axios.post(`${Backend_URL}product/${id}/print`, { count });
        return res.data.data;
    } catch(err) {
        console.log(err);
    }
}

export const printSecurityQRCodes = async (product_id, count) => {
    try {
        const res = await axios.post(`${Backend_URL}qrcode/security/${product_id}/print`, { count });
        return res.data.data;
    } catch (err) {
        console.log(err);
    }
}

export const printProductIdentifiers = async (product_id, source_type, count) => {
    try {
        const res = await axios.post(`${Backend_URL}product-identifier/${product_id}/print`, { source_type, count });
        return res.data.data;
    } catch (err) {
        console.log(err);
    }
}

export const getCompanyProducts = async (data) => {
    try {
        console.log('getCompanyProducts request data:', data);
        console.log('getCompanyProducts API URL:', `${Backend_URL}product/filter`);
        const res = await axios.post(`${Backend_URL}product/filter`, data);
        console.log('getCompanyProducts full response:', res);
        console.log('getCompanyProducts response data:', res.data);
        // Handle different response structures
        if (res.data && res.data.data) {
            const products = Array.isArray(res.data.data.data) ? res.data.data.data : 
                           Array.isArray(res.data.data) ? res.data.data : [];
            console.log('getCompanyProducts extracted products:', products.length);
            return products;
        }
        console.warn('getCompanyProducts: No products in response structure');
        return [];
    } catch (err) {
        console.error('Error in getCompanyProducts:', err);
        console.error('Error response:', err.response?.data);
        console.error('Error status:', err.response?.status);
        return [];
    }
}

export const getProductsByUser = async (userId) => {
    try {
        const res = await axios.get(`${Backend_URL}product/by-user`, {
            params: { userId },
        });
        console.log('getProductsByUser response:', res.data);
        // Handle different response structures
        if (res.data && res.data.data) {
            return Array.isArray(res.data.data.data) ? res.data.data.data : 
                   Array.isArray(res.data.data) ? res.data.data : [];
        }
        return [];
    } catch (err) {
        console.error('Error in getProductsByUser:', err);
        console.error('Error response:', err.response?.data);
        return [];
    }
};

export const approveUser = async (id) => {
    try {
        await axios.patch(`${Backend_URL}user/${id}/approve`);
        return true;
    } catch (err) {
        console.log(err);
        return false;
    }
};

export const removeUser = async (id) => {
    try {
        await axios.delete(`${Backend_URL}user/${id}`);
        return true;
    } catch (err) {
        console.log(err);
        return false;
    }
};

// A copy of everything held about one consumer (GDPR access / portability,
// 2026-12-17), saved as a JSON file. True when the file was made.
export const downloadUserData = async (user) => {
    try {
        const res = await axios.get(`${Backend_URL}user/${user._id}/export`);
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const name = String(user.name || user.email || 'consumer').replace(/[^A-Za-z0-9._-]+/g, '-').slice(0, 40);
        link.href = url;
        link.download = `yometel-data-${name}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        return true;
    } catch (err) {
        console.log(err);
        notifyError('The data could not be downloaded. Please try again.');
        return false;
    }
};

export const updateCompanyAvatar = async (companyId, avatarUrl) => {
    try {
        await axios.put(`${Backend_URL}company/${companyId}`, { avatar: avatarUrl });
        return true;
    } catch (err) {
        console.log(err);
        return false;
    }
};

export const updateUserProfile = async (userId, data) => {
    try {
        await axios.put(`${Backend_URL}user/${userId}`, data);
        return true;
    } catch (err) {
        console.log(err);
        return false;
    }
};

export const productMint =async (product_id, amount) => {
    try {
        const res = await axios.post(`${Backend_URL}product/${product_id}/mint`, { amount });
        // console.log(pres);
        // const res = await axios.post(`${Backend_URL}qrcode/product`, { product_id, amount, offset: pres.data.offset });
        // console.log(res);
        // return res.data.data.data;
        // console.log(res);
        return res.data.offset;
        return res;
    } catch (err) {
        console.log(err);
    }
}

export const getQRcodes = async () => {
    try {
        const res = await axios.get(`${Backend_URL}qrcode`);
        // console.log(res);
        return res.data.data.data;
    } catch (err) {
        console.log(err);
    }
}

export const getSelectedProductData = async (id) => {
    try {
        const res = await axios.get(`${Backend_URL}product/${id}`);
        // console.log(res);
        return res.data.data.doc;
    } catch (err) {
        console.log(err);
    }
}

export const getProductQRcodes = async (product_id, page = 0, from = 0, to = 0) => {
    try {
        const res = await axios.post(`${Backend_URL}qrcode/product`, { product_id, page, from, to });
        return res.data.data;
    } catch (err) {
        console.log(err);
        return [];
    }
}


export const getProductIdentifiers = async(product_id, page = 0, from = 0, to = 0) => {
    try {
        const res = await axios.post(`${Backend_URL}qrcode/serials`, { product_id, page, from, to });
        return res.data.data;
    } catch (err) {
        console.log(err);
        return [];
    }
}

// Security QR Code functions
export const generateSecurityQRCodes = async (product_id, amount, company_id) => {
    try {
        const res = await axios.post(`${Backend_URL}qrcode/security/generate`, { 
            product_id, 
            amount, 
            company_id 
        });
        return res.data.data;
    } catch (err) {
        console.log(err);
        notifyError(err.response?.data?.message || 'Could not create Security QR codes. Please try again.');
        return [];
    }
}

export const getSecurityQRCodes = async (product_id, page = 1) => {
    try {
        const res = await axios.post(`${Backend_URL}qrcode/security/product`, {
            product_id,
            page
        });
        return res.data.data || [];
    } catch (err) {
        console.log(err);
        return [];
    }
}

// Voids one specific minted QR code (does not renumber/shrink the rest of
// the range — see backend qrcodeController.deleteQrcode).
export const deleteQrCode = async (product_id, qrcode_id) => {
    try {
        await axios.delete(`${Backend_URL}qrcode/product/${product_id}/${qrcode_id}`);
        return true;
    } catch (err) {
        notifyError(err.response?.data?.message || 'The QR code could not be deleted. Please try again.');
        return false;
    }
}

export const deleteSecurityQrCode = async (product_id, security_qrcode_id) => {
    try {
        await axios.delete(`${Backend_URL}qrcode/security/${product_id}/${security_qrcode_id}`);
        return true;
    } catch (err) {
        notifyError(err.response?.data?.message || 'The Security QR code could not be deleted. Please try again.');
        return false;
    }
}

// Product Identifier mapping: registers a barcode/GTIN/NFC tag/RFID tag
// against a product ahead of time, so a scan of that identifier — by anyone,
// not just through this platform's own minted QR codes — resolves to a
// product and gets a PMC (see backend productIdentifierController/pmcController).
export const registerProductIdentifier = async (product_id, company_id, source_type, raw_value, note = '') => {
    try {
        const res = await axios.post(`${Backend_URL}product-identifier`, {
            product_id, company_id, source_type, raw_value, note
        });
        return res.data.data;
    } catch (err) {
        notifyError(err.response?.data?.message || 'This tag or barcode could not be added. Please try again.');
        return null;
    }
}

// Bulk variant of registerProductIdentifier — used by the RFID tab's CSV
// import (a hardware vendor's pre-generated tag list) so a whole file is
// registered in one request instead of one per row. `rows` is
// [{ raw_value, note }]; returns { inserted, skipped, errors } so the UI can
// report exactly what happened (skipped = already-registered duplicates).
export const bulkRegisterProductIdentifiers = async (product_id, company_id, source_type, rows) => {
    try {
        const res = await axios.post(`${Backend_URL}product-identifier/bulk`, {
            product_id, company_id, source_type, rows
        });
        return res.data.data;
    } catch (err) {
        notifyError(err.response?.data?.message || 'The file could not be imported. Please try again.');
        return null;
    }
}

export const listProductIdentifiers = async (product_id) => {
    try {
        const res = await axios.get(`${Backend_URL}product-identifier`, { params: { product_id } });
        return res.data.data || [];
    } catch (err) {
        console.log(err);
        return [];
    }
}

export const deleteProductIdentifier = async (id) => {
    try {
        await axios.delete(`${Backend_URL}product-identifier/${id}`);
        return true;
    } catch (err) {
        notifyError(err.response?.data?.message || 'This tag or barcode could not be removed. Please try again.');
        return false;
    }
}

export const uploadFile = async (body) => {
    try {
        const res = await axios.post(`${Backend_URL}upload/single`, body);
        return res.data.url;
    } catch (error) {
        console.log(error);
        return '';
    }
}

// One product video file (MP4/WebM/MOV, up to 100 MB). Returns the stored
// filename, or '' with an error message shown.
export const uploadVideo = async (body) => {
    try {
        const res = await axios.post(`${Backend_URL}upload/video`, body);
        return res.data.url;
    } catch (error) {
        notifyError(error.response?.status === 413
            ? 'This video is too large. Please choose one under 100 MB.'
            : 'The video could not be uploaded. Please use an MP4, WebM or MOV file under 100 MB.');
        return '';
    }
}

export const uploadFiles = async (body) => {
    try {
        const res = await axios.post(`${Backend_URL}upload/multiple`, body, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        const files = res.data?.files;
        // Backend returns array of filenames (strings)
        if (Array.isArray(files)) {
            return files;
        }
        return files ? [files] : [];
    } catch (error) {
        console.error('Upload files error:', error.response?.data || error.message);
        return [];
    }
}

export const getAllCompanies = async() => {
    try {
        const res = await axios.get(`${Backend_URL}company`)
        return res.data.data.data.sort((a,b)=>a.isVerified - b.isVerified)
    }
    catch(err) {
        return []
    }
}

export const verifyCompany = async(id) => {
    try {
        const res = await axios.get(`${Backend_URL}company/verify/${id}`)
        return res.data
    }
    catch(err) {
        return []
    }
}

export const updateCompany = async(id, data) => {
    try {
        const res = await axios.put(`${Backend_URL}company/${id}`, data);
        // Set when the admin email couldn't be made this company's Supervisor.
        if (res.data?.warning) notify(res.data.warning, 'warning');
        return true;
    } catch (err) {
        console.log(err);
        return false;
    }
};

export const removeCompany = async(id) => {
    try {
        await axios.delete(`${Backend_URL}company/${id}`);
        return true;
    } catch (err) {
        console.log(err);
        return false;
    }
};

// Reads the employee audit log (backend/routes/employeeAuthRoutes.ts). Scoped
// server-side to the logged-in company's own employees (or platform-wide for
// the "super" account) — see backend/controllers/employeeAuditLogController.ts.
export const getEmployeeAuditLog = async (token, { page = 1, limit = 50, companyId } = {}) => {
    try {
        const res = await axios.get(`${Backend_URL}employee-auth/audit-log`, {
            params: { page, limit, ...(companyId ? { companyId } : {}) },
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return res.data;
    } catch (err) {
        console.log(err);
        return { data: [], pagination: { page, limit, total: 0 } };
    }
};

// ----- Employee roster management (Company/brand admin only) -----
// Provisioning is the only way an Employee record is created — see
// backend/controllers/employeeController.ts and employeeAuthController.otpRequest,
// which refuses to send a code to anyone not provisioned here first.
// One company record (its name and domains), e.g. for a Supervisor's own
// company in the Add staff dialog.
export const getCompanyById = async (id) => {
    if (!id) return null;
    try {
        const res = await axios.get(`${Backend_URL}company/${id}`);
        return res.data?.data?.doc || null;
    } catch (err) {
        console.log(err);
        return null;
    }
};

export const inviteEmployee = async (token, data) => {
    try {
        const res = await axios.post(`${Backend_URL}employee-auth/employees`, data, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The invitation could not be sent. Please try again.' };
    }
};

export const listEmployees = async (token, companyId) => {
    try {
        const res = await axios.get(`${Backend_URL}employee-auth/employees`, {
            params: companyId ? { companyId } : undefined,
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return res.data?.data || [];
    } catch (err) {
        console.log(err);
        return [];
    }
};

export const updateEmployee = async (token, id, data) => {
    try {
        const res = await axios.patch(`${Backend_URL}employee-auth/employees/${id}`, data, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The employee’s details could not be saved. Please try again.' };
    }
};

export const deleteEmployee = async (token, id) => {
    try {
        await axios.delete(`${Backend_URL}employee-auth/employees/${id}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The employee could not be removed. Please try again.' };
    }
};

// ----- Process Step Labels (Worker Operations grid config) -----
// companyId: the super admin choosing which brand company's workflows.
export const getProcessSteps = async (token, companyId) => {
    try {
        const res = await axios.get(`${Backend_URL}company/process-steps${companyId ? `?companyId=${encodeURIComponent(companyId)}` : ''}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return res.data?.data?.processSteps || [];
    } catch (err) {
        console.log(err);
        return [];
    }
};

export const updateProcessSteps = async (token, processSteps, companyId) => {
    try {
        const res = await axios.put(`${Backend_URL}company/process-steps`, { processSteps, companyId: companyId || undefined }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data?.processSteps || [] };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The workflows could not be saved. Please try again.' };
    }
};

// ----- Corporate capture audit trail (Capture History page, Supervisor-only) -----
// ----- Product item categories (super-admin managed, platform-wide) -----
// [{ key, label, skuPrefix, productCount }] — [] on failure.
export const getItemCategories = async () => {
    try {
        const res = await axios.get(`${Backend_URL}platform-settings/item-categories`);
        return res.data?.data?.itemCategories || [];
    } catch (err) {
        console.log(err);
        return [];
    }
};

// Adds one category (anyone who can edit products). Returns
// { ok, category: { key, label, skuPrefix }, created } or { ok: false, message }.
export const addItemCategory = async (token, label, skuPrefix = '') => {
    try {
        const res = await axios.post(`${Backend_URL}platform-settings/item-categories`, { label, skuPrefix }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, ...res.data?.data };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The category could not be added. Please try again.' };
    }
};

// Saves the whole list (display order). Entries without a `key` are new;
// categories left out are removed (their products move to "Others").
export const saveItemCategories = async (token, itemCategories) => {
    try {
        const res = await axios.put(`${Backend_URL}platform-settings/item-categories`, { itemCategories }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, ...res.data?.data };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The categories could not be saved. Please try again.' };
    }
};

// Total captures in the requester's scope (super admin: all; company /
// Supervisor: its company; `mine`: that employee's own). null on failure.
export const getCapturesCount = async (token, { mine = false } = {}) => {
    try {
        const res = await axios.get(`${Backend_URL}captures/count${mine ? '?mine=true' : ''}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return res.data?.data?.total ?? null;
    } catch (err) {
        console.log(err);
        return null;
    }
};

export const getCaptureStats = async (token, { mine = false } = {}) => {
    try {
        const res = await axios.get(`${Backend_URL}captures/stats?tz=${new Date().getTimezoneOffset()}${mine ? '&mine=true' : ''}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return res.data?.data || null;
    } catch (err) {
        console.log(err);
        return null;
    }
};

export const getCaptures = async (token, { mine = false } = {}) => {
    try {
        const res = await axios.get(`${Backend_URL}captures?date=all${mine ? '&mine=true' : ''}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return res.data?.data?.docs || [];
    } catch (err) {
        console.log(err);
        return [];
    }
};

// ----- Consumer app Home page location steps (platform-wide, super-admin managed) -----
export const getConsumerLocationSteps = async () => {
    try {
        const res = await axios.get(`${Backend_URL}platform-settings/consumer-location-steps`);
        return res.data?.data?.processSteps || [];
    } catch (err) {
        console.log(err);
        return [];
    }
};

export const updateConsumerLocationSteps = async (token, processSteps) => {
    try {
        const res = await axios.put(`${Backend_URL}platform-settings/consumer-location-steps`, { processSteps }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data?.processSteps || [] };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The steps could not be saved. Please try again.' };
    }
};


export const CalculateRemainPeriod = (start, data) => {
    const {period, unit} = data;
    // console.log(start, period, unit);

    let startDate = start ? new Date(start.replaceAll('.', '-')) : new Date();
    // console.log(startDate);

    let newDate = new Date(startDate);

    if (unit == 0) {
        newDate.setDate(startDate.getDate() + period * 7);
    } else if (unit == 1) {
        newDate.setMonth(startDate.getMonth() + period);
    }

    let cDate = new Date();

    // console.log(newDate, cDate);
    let duaration = Math.floor((newDate.getTime() - cDate.getTime()) / (24 * 60 * 60 * 1000));
    // console.log(duaration);

    let res = '';
    if (duaration >= 7) {
        res += Math.floor(duaration / 7) + ' Weeks';
    }
    if (duaration >= 7 && duaration % 7 > 0) {
        res += ', ';
    }
    if (duaration % 7 > 0){
        res += (duaration % 7) + ' Days';
    }

    if (duaration < 0) {
        res = 'Expired';
    }

    return {duaration, string: res};

}

export const getAddressFromCoordinates = async (lat, lng) => {
  try {
    const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;

    const res = await fetch(nominatimUrl, {
      headers: {
        'User-Agent': 'DPP-Application/1.0' // Required by Nominatim
      }
    });
    
    if (!res.ok) {
      console.warn('Failed to fetch address from Nominatim:', res.status);
      return '';
    }
    
    const data = await res.json();
    if (data && data.address) {
      const { road, city, state, postcode, country } = data.address;
      const fullAddress = `${city || ''}, ${state || ''}, ${postcode || ''}, ${country || ''}`;
      return fullAddress;
    }
    return '';
  } catch (error) {
    console.warn('Error getting address from coordinates:', error);
    // Return empty string instead of throwing error
    // This allows registration to continue without location
    return '';
  }
};

// QR code URLs for the specific product items an owner holds (confirmed transfers).
export const getOwnedItemCodes = async (productId, ownerId) => {
  try {
    const res = await axios.get(`${Backend_URL}transfer/owned-item-codes`, {
      params: { product_id: productId, owner_id: ownerId },
    });
    return res?.data || { data: [], count: 0 };
  } catch (err) {
    console.log(err);
    return { data: [], count: 0 };
  }
};

// Products owned by an owner (User or Company), each with heldQuantity.
export const getOwnedProducts = async (ownerKind, ownerId) => {
  try {
    const res = await axios.get(`${Backend_URL}transfer/owned`, {
      params: { owner_kind: ownerKind, owner_id: ownerId },
    });
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  } catch (err) {
    console.log(err);
    return [];
  }
};

// ----- Transfer (by code) for notification dialogs -----

export const getTransferByCode = async (code) => {
  try {
    const res = await axios.get(`${Backend_URL}transfer/${code}`);
    return res?.data?.data || null;
  } catch (err) {
    return null;
  }
};

export const confirmTransfer = async (code, actor, method) => {
  try {
    const res = await axios.post(`${Backend_URL}transfer/${code}/confirm`, { actor, method });
    return res?.data || null;
  } catch (err) {
    return { status: 'fail', message: err?.response?.data?.message || 'The transfer could not be approved. Please try again.' };
  }
};

export const rejectTransfer = async (code, actor) => {
  try {
    const res = await axios.post(`${Backend_URL}transfer/${code}/reject`, { actor });
    return res?.data || null;
  } catch (err) {
    return { status: 'fail', message: err?.response?.data?.message || 'The transfer could not be declined. Please try again.' };
  }
};

// ----- Notifications -----

// Notifications addressed to a reader (admin company sees transfer requests).
export const getNotifications = async (recipientKind, recipientId, limit = 50) => {
  try {
    const res = await axios.get(`${Backend_URL}notification`, {
      params: { recipient_kind: recipientKind, recipient_id: recipientId, limit },
    });
    return res?.data || { data: [], unreadCount: 0 };
  } catch (err) {
    console.log(err);
    return { data: [], unreadCount: 0 };
  }
};

export const getUnreadNotificationCount = async (recipientKind, recipientId) => {
  try {
    const res = await axios.get(`${Backend_URL}notification/unread-count`, {
      params: { recipient_kind: recipientKind, recipient_id: recipientId },
    });
    return res?.data?.count || 0;
  } catch (err) {
    return 0;
  }
};

export const markNotificationRead = async (id, recipientId) => {
  try {
    await axios.post(`${Backend_URL}notification/${id}/read`, { recipient_id: recipientId });
    return true;
  } catch (err) {
    return false;
  }
};

export const markAllNotificationsRead = async (recipientKind, recipientId) => {
  try {
    await axios.post(`${Backend_URL}notification/read-all`, {
      recipient_kind: recipientKind,
      recipient_id: recipientId,
    });
    return true;
  } catch (err) {
    return false;
  }
};

// System (broadcast) notification management — super admin only.
export const getSystemNotifications = async (params = {}) => {
  try {
    const res = await axios.get(`${Backend_URL}notification/system`, { params });
    return res?.data || { data: [], total: 0 };
  } catch (err) {
    console.log(err);
    return { data: [], total: 0 };
  }
};

export const createSystemNotification = async (payload) => {
  try {
    const res = await axios.post(`${Backend_URL}notification/system`, payload);
    return res?.data || null;
  } catch (err) {
    return { status: 'fail', message: err?.response?.data?.message || 'The announcement could not be sent. Please try again.' };
  }
};

export const updateSystemNotification = async (id, payload) => {
  try {
    const res = await axios.put(`${Backend_URL}notification/system/${id}`, payload);
    return res?.data || null;
  } catch (err) {
    return { status: 'fail', message: err?.response?.data?.message || 'The announcement could not be saved. Please try again.' };
  }
};

export const deleteSystemNotification = async (id) => {
  try {
    await axios.delete(`${Backend_URL}notification/system/${id}`);
    return true;
  } catch (err) {
    console.log(err);
    return false;
  }
};
// ----- DPP experience (the look of the consumer's product page, per company) -----
// Returns the raw theme (or null on failure); callers normalize it.
export const getDppTheme = async (token) => {
    try {
        const res = await axios.get(`${Backend_URL}company/dpp-theme`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return res.data?.data?.dppTheme || null;
    } catch (err) {
        console.log(err);
        return null;
    }
};

export const updateDppTheme = async (token, dppTheme) => {
    try {
        const res = await axios.put(`${Backend_URL}company/dpp-theme`, { dppTheme }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data?.dppTheme || dppTheme };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The design could not be saved. Please try again.' };
    }
};

// ----- Find an item (search by any code + the item's history) -----
// Each returns { ok, data } or { ok: false, message }.
const traceGet = async (token, path, params) => {
    try {
        const res = await axios.get(`${Backend_URL}trace/${path}`, {
            params,
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data || null };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The search could not be completed. Please try again.' };
    }
};

export const searchTrace = (token, q) => traceGet(token, 'search', { q });
export const getTraceItem = (token, productId, qrcodeId) =>
    traceGet(token, `item/${encodeURIComponent(productId)}/${encodeURIComponent(qrcodeId)}`);
export const getTraceProduct = (token, productId) => traceGet(token, `product/${encodeURIComponent(productId)}`);

// ----- Security (repeat scans, suspected copies, blocked labels) -----
// more: { from, to, company_id, consumers } (see securityController).
export const getSecurityInsights = async (token, days = 90, more = {}) => {
    try {
        const res = await axios.get(`${Backend_URL}security/insights`, {
            params: { days, tz: new Date().getTimezoneOffset(), ...more },
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data || null };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The security overview could not be loaded. Please try again.' };
    }
};

// Marks a label as a suspected copy (consumers who scan it are warned) or clears that.
export const setItemBlocked = async (token, product_id, qrcode_id, blocked, note = '') => {
    try {
        await axios.post(`${Backend_URL}security/item-status`, { product_id, qrcode_id, blocked, note }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The label could not be updated. Please try again.' };
    }
};

// ----- Service requests (repair, resale, rental, recycling) sent from the app -----
// { ok, data: [...], counts: { new: 2, ... }, canWrite }
export const getServiceRequests = async (token, { status = '', kind = '' } = {}) => {
    try {
        const res = await axios.get(`${Backend_URL}circular/requests`, {
            params: { status: status || undefined, kind: kind || undefined },
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data || [], counts: res.data?.counts || {}, canWrite: !!res.data?.canWrite };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || 'The requests could not be loaded. Please try again.' };
    }
};

// Answers a request: a new status, a message to the consumer, or both.
export const updateServiceRequest = async (token, id, { status, reply }) => {
    try {
        const res = await axios.put(`${Backend_URL}circular/requests/${id}`, { status: status || undefined, reply }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || 'The request could not be updated. Please try again.' };
    }
};

// ----- Bulk work: import products from a spreadsheet, pair tags with items -----
// rows: one product object per spreadsheet row (see utils/productCsv.js).
export const bulkImportProducts = async (token, rows) => {
    try {
        const res = await axios.post(`${Backend_URL}product/bulk-import`, { rows }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data || { created: 0, updated: 0, errors: [] } };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The import could not be completed. Please try again.' };
    }
};

// pairs: [{ qrcode_id, raw_value }] — ties each tag to one item of the product.
export const pairTagsWithItems = async (token, product_id, source_type, pairs) => {
    try {
        const res = await axios.post(`${Backend_URL}product-identifier/pair`, { product_id, source_type, pairs }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data || { paired: 0, unchanged: 0, errors: [] } };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The tags could not be paired. Please try again.' };
    }
};

// ----- Brand details (entered once per company, used to fill in new products) -----
// Returns { brand, saved } — `saved` is false while the company has not
// stored any yet (the brand then comes from its latest product).
export const getBrand = async (token) => {
    try {
        const res = await axios.get(`${Backend_URL}company/brand`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return res.data?.data || null;
    } catch (err) {
        console.log(err);
        return null;
    }
};

export const updateBrand = async (token, brand) => {
    try {
        const res = await axios.put(`${Backend_URL}company/brand`, { brand }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data?.brand || brand };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The brand details could not be saved. Please try again.' };
    }
};

// ----- Brands (a company can sell under several; each has its details and its design) -----
const brandCall = async (token, method, path, data) => {
    try {
        const res = await axios({
            method,
            url: `${Backend_URL}brand${path}`,
            data,
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The brand could not be saved. Please try again.' };
    }
};

// Returns { brands, canWrite } — or null when the list could not be loaded.
// The super admin may pass a companyId for that one brand company.
export const listBrands = async (token, companyId) => {
    const res = await brandCall(token, 'get', companyId ? `?companyId=${encodeURIComponent(companyId)}` : '');
    return res.ok ? res.data : null;
};
export const createBrand = (token, data) => brandCall(token, 'post', '', data);
export const updateBrandById = (token, id, data) => brandCall(token, 'put', `/${encodeURIComponent(id)}`, data);
export const deleteBrand = (token, id) => brandCall(token, 'delete', `/${encodeURIComponent(id)}`);

// ----- Shipment Inspection (manifest expected-item lists + RFID gate-scan matching) -----

export const listShipmentManifests = async (token) => {
    try {
        const res = await axios.get(`${Backend_URL}shipment-manifest`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data || [] };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The shipment manifests could not be loaded. Please try again.' };
    }
};

export const createShipmentManifest = async (token, { product_id, from_item, to_item, label }) => {
    try {
        const res = await axios.post(`${Backend_URL}shipment-manifest`, { product_id, from_item, to_item, label }, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'This shipment manifest could not be created. Please try again.' };
    }
};

export const getShipmentManifestHistory = async (token, id) => {
    try {
        const res = await axios.get(`${Backend_URL}shipment-manifest/${id}/history`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true, data: res.data?.data || [] };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'The inspection history could not be loaded. Please try again.' };
    }
};

export const deleteShipmentManifest = async (token, id) => {
    try {
        await axios.delete(`${Backend_URL}shipment-manifest/${id}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return { ok: true };
    } catch (err) {
        return { ok: false, message: err.response?.data?.message || err.message || 'This shipment manifest could not be deleted. Please try again.' };
    }
};
