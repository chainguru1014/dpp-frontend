import axios from 'axios';
import { Backend_URL } from '../../helper';

// The second-life API (backend routes/secondLifeRoutes): repair, resale and
// recycling requests, pre-owned pieces, recycling bags and settings.
const auth = (token) => (token ? { Authorization: `Bearer ${token}` } : undefined);
const call = async (method, path, token, { params, body, quiet } = {}, fallback = 'This could not be loaded. Please try again.') => {
  try {
    const res = await axios({ method, url: `${Backend_URL}secondlife/${path}`, params, data: body, headers: auth(token), background: !!quiet });
    return { ok: true, data: res.data?.data };
  } catch (err) {
    return { ok: false, message: err.response?.data?.message || fallback };
  }
};
const k = (key) => encodeURIComponent(key);

export const secondLifeApi = {
  summary: (t, quiet) => call('get', 'summary', t, { quiet }),
  // Newest first in every admin table (client 2026-12-21).
  requests: (t, params, quiet) => call('get', 'requests', t, { params: { order: 'recent', ...params }, quiet }),
  request: (t, key) => call('get', `requests/${k(key)}`, t),
  action: (t, key, body) => call('put', `requests/${k(key)}`, t, { body }, 'This could not be saved. Please try again.'),
  pieces: (t, status) => call('get', 'pieces', t, { params: { status } }),
  piece: (t, key) => call('get', `pieces/${k(key)}`, t),
  pieceAction: (t, key, body) => call('put', `pieces/${k(key)}`, t, { body }, 'This could not be saved. Please try again.'),
  bags: (t) => call('get', 'bags', t, { params: { order: 'recent' } }),
  bag: (t, key) => call('get', `bags/${k(key)}`, t),
  bagAction: (t, key, body) => call('put', `bags/${k(key)}`, t, { body }, 'This could not be saved. Please try again.'),
  settings: (t) => call('get', 'settings', t),
  saveSettings: (t, body) => call('put', 'settings', t, { body }, 'The settings could not be saved. Please try again.'),
};

export const STAGE = {
  // The same words as the consumer and staff apps (simple flow 2026-12-23).
  requested: 'Requested', received: 'Handed in', at_atelier: 'At the atelier', quote_sent: 'Quote sent', in_repair: 'In repair',
  ready: 'Ready to collect', collected: 'Collected', offer_sent: 'Final offer', paid: 'Paid', returning: 'To give back', returned: 'Given back',
  in_bag: 'In the bag', sent: 'Sent to recycle', recycled: 'Recycled', declined: 'Declined', cancelled: 'Cancelled',
};
// Stages where the house has something to do: a dark badge.
export const HOUSE_TURN = ['received', 'at_atelier', 'in_repair', 'returning'];
export const DONE = ['collected', 'paid', 'returned', 'recycled', 'declined', 'cancelled'];

// Another page asks a second-life page to open one item when it shows next.
const opening = { requests: null, preOwned: null, recycling: null };
export const openSecondLifeItem = (page, value) => { opening[page] = value; };
export const takeSecondLifeItem = (page) => { const v = opening[page]; opening[page] = null; return v; };
