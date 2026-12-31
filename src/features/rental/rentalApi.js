import axios from 'axios';
import { Backend_URL } from '../../helper';

// The rental API (backend routes/rentalRoutes): pieces, rentals, cleaning
// batches, stock counts and settings of the signed-in company.
const auth = (token) => (token ? { Authorization: `Bearer ${token}` } : undefined);
const call = async (method, path, token, { params, body, quiet } = {}, fallback = 'This could not be loaded. Please try again.') => {
  try {
    const res = await axios({ method, url: `${Backend_URL}rental/${path}`, params, data: body, headers: auth(token), background: !!quiet });
    return { ok: true, data: res.data?.data };
  } catch (err) {
    return { ok: false, message: err.response?.data?.message || fallback, code: err.response?.data?.code, extra: err.response?.data || {} };
  }
};

export const rentalApi = {
  summary: (t, quiet) => call('get', 'summary', t, { quiet }),
  stats: (t) => call('get', 'stats', t),
  places: (t) => call('get', 'places', t),
  consumers: (t, q) => call('get', 'consumers', t, { params: { q } }),
  settings: (t) => call('get', 'settings', t),
  saveSettings: (t, body) => call('put', 'settings', t, { body }, 'The settings could not be saved. Please try again.'),
  units: (t, params) => call('get', 'units', t, { params: { order: 'recent', ...params } }),
  unit: (t, key) => call('get', `units/${encodeURIComponent(key)}`, t),
  addUnits: (t, body) => call('post', 'units', t, { body }, 'The pieces could not be added. Please try again.'),
  unitAction: (t, key, body) => call('put', `units/${encodeURIComponent(key)}`, t, { body }, 'This could not be saved. Please try again.'),
  // Newest first in every admin table (client 2026-12-21).
  rentals: (t, params, quiet) => call('get', 'rentals', t, { params: { order: 'recent', ...params }, quiet }),
  rental: (t, key) => call('get', `rentals/${encodeURIComponent(key)}`, t),
  createRental: (t, body) => call('post', 'rentals', t, { body }, 'The rental could not be created. Please try again.'),
  rentalAction: (t, key, body) => call('put', `rentals/${encodeURIComponent(key)}`, t, { body }, 'This could not be saved. Please try again.'),
  batches: (t, params) => call('get', 'batches', t, { params: { order: 'recent', ...params } }),
  batch: (t, key) => call('get', `batches/${encodeURIComponent(key)}`, t),
  createBatch: (t, body) => call('post', 'batches', t, { body }, 'The batch could not be created. Please try again.'),
  batchAction: (t, key, body) => call('put', `batches/${encodeURIComponent(key)}`, t, { body }, 'This could not be saved. Please try again.'),
  counts: (t) => call('get', 'counts', t),
};

// Another page asks a rental page to open one item when it shows next
// (e.g. Home's "Approve a rental" opens that request).
export const rentalOpen = { inventory: null, rentals: null, cleaning: null };
export const openRentalItem = (page, value) => { rentalOpen[page] = value; };
export const takeRentalItem = (page) => { const v = rentalOpen[page]; rentalOpen[page] = null; return v; };
