/* global BigInt */
// Checks a CSV file of codes before it is imported on a Generate codes tab
// (client 2026-12-11): the file must be a real CSV (not a renamed Excel
// workbook, a picture or a PDF), and every row must be a code of the tab's
// kind, in the format our own Create makes, for this product.
import { parseCsv } from './csv';

export const CSV_MAX_BYTES = 2 * 1024 * 1024;
export const CSV_MAX_ROWS = 5000;
const NOTE_MAX = 200;

// What each tab imports: the column names a header may use, a sample row, and
// how a value is written.
export const CSV_KINDS = {
  rfid: {
    noun: 'RFID tag number (EPC)',
    headers: ['epc', 'rfid', 'tag', 'tag_id', 'tag id', 'raw_value', 'value', 'code'],
    header: 'epc,note',
    sample: ['3034E61A8C0034400000000D', 'Item #13'],
    rule: 'a tag number (EPC) in hexadecimal, e.g. 3034E61A8C0034400000000D (24 characters for a standard SGTIN-96 tag)',
  },
  nfc: {
    noun: 'NFC tag ID',
    headers: ['uid', 'nfc', 'tag', 'tag_id', 'tag id', 'id', 'raw_value', 'value', 'code'],
    header: 'uid,note',
    sample: ['04:A2:3B:1C:5D:80:00', 'Item #1'],
    rule: 'a tag ID (UID) in hexadecimal, 4, 7, 8 or 10 bytes, e.g. 04:A2:3B:1C:5D:80:00',
  },
  barcode: {
    noun: 'barcode',
    headers: ['barcode', 'gtin', 'ean', 'ean13', 'ean-13', 'upc', 'raw_value', 'value', 'code'],
    header: 'barcode,note',
    sample: ['4006381333931', 'Care label'],
    rule: 'a barcode number of 8, 12, 13 or 14 digits with a correct check digit (EAN-8, UPC-A, EAN-13 or GTIN-14)',
  },
  gs1dl: {
    noun: 'GS1 Digital Link',
    headers: ['link', 'url', 'digital_link', 'digital link', 'gs1_digital_link', 'gs1 digital link', 'raw_value', 'value', 'code'],
    header: 'link,note',
    sample: ['https://id.gs1.org/01/04006381333931/21/000001', 'Item #1'],
    rule: 'a web link with the GTIN after /01/ and the serial number after /21/, e.g. https://id.gs1.org/01/04006381333931/21/000001',
  },
};
const NOTE_HEADERS = ['note', 'notes', 'description', 'comment', 'item'];

// GS1 check digit for 8–14 digits.
export const gtinCheckOk = (digits) => {
  if (!/^\d{8,14}$/.test(digits)) return false;
  const body = digits.slice(0, -1);
  const sum = body.split('').reverse().reduce((s, d, i) => s + Number(d) * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(digits.slice(-1));
};
const to14 = (g) => String(g || '').padStart(14, '0');

// SGTIN-96 EPC -> its GTIN-14, or '' when it is not one.
export const sgtinGtin = (hex) => {
  if (!/^30[0-9A-F]{22}$/i.test(hex)) return '';
  const b = BigInt(`0x${hex}`).toString(2).padStart(96, '0');
  const P = { 0: [40, 12, 4, 1], 1: [37, 11, 7, 2], 2: [34, 10, 10, 3], 3: [30, 9, 14, 4], 4: [27, 8, 17, 5], 5: [24, 7, 20, 6], 6: [20, 6, 24, 7] }[parseInt(b.slice(11, 14), 2)];
  if (!P) return '';
  const cp = String(parseInt(b.slice(14, 14 + P[0]), 2)).padStart(P[1], '0');
  const ir = String(parseInt(b.slice(14 + P[0], 14 + P[0] + P[2]), 2)).padStart(P[3], '0');
  if (cp.length !== P[1] || ir.length !== P[3]) return '';
  const body = ir[0] + cp + ir.slice(1);
  const sum = body.split('').reverse().reduce((s, d, i) => s + Number(d) * (i % 2 === 0 ? 3 : 1), 0);
  return body + String((10 - (sum % 10)) % 10);
};

// One value of a kind: { value (as stored), error } — error '' when fine.
// gtin14: the product's GTIN-14 (its own, or the in-house one Create uses);
// a code that names another GTIN belongs to another product.
export const checkIdentifier = (kind, raw, gtin14 = '') => {
  const v = String(raw ?? '').trim();
  if (!v) return { value: '', error: 'The code is empty.' };
  if (kind === 'rfid' || kind === 'nfc') {
    const hex = v.replace(/[:\s-]/g, '').toUpperCase();
    if (!/^[0-9A-F]+$/.test(hex)) return { value: v, error: `“${v}” is not hexadecimal (only 0–9 and A–F).` };
    if (kind === 'nfc') {
      if (![8, 14, 16, 20].includes(hex.length)) return { value: hex, error: `“${v}” has ${hex.length / 2} bytes; an NFC tag ID has 4, 7, 8 or 10.` };
      return { value: hex, error: '' };
    }
    if (hex.length < 24 || hex.length > 124 || hex.length % 4) return { value: hex, error: `“${v}” has ${hex.length} characters; a tag number (EPC) has 24 (96-bit) or more, in steps of 4.` };
    if (/^30/.test(hex) && hex.length === 24) {
      const g = sgtinGtin(hex);
      if (!g) return { value: hex, error: `“${v}” starts like an SGTIN-96 tag number but cannot be read as one.` };
      if (gtin14 && g !== to14(gtin14)) return { value: hex, error: `“${v}” is a tag for GTIN ${g}, not this product’s GTIN ${to14(gtin14)}.` };
    }
    return { value: hex, error: '' };
  }
  if (kind === 'barcode') {
    if (!/^\d+$/.test(v)) return { value: v, error: `“${v}” is not a barcode number (digits only).` };
    if (![8, 12, 13, 14].includes(v.length)) return { value: v, error: `“${v}” has ${v.length} digits; a barcode has 8, 12, 13 or 14.` };
    if (!gtinCheckOk(v)) return { value: v, error: `“${v}” has a wrong check digit (its last digit).` };
    // A GS1 GTIN (not the in-house range starting with 2) must be this product's.
    const g14 = to14(v);
    if (gtin14 && !/^0?2/.test(g14.slice(1)) && g14 !== to14(gtin14)) return { value: v, error: `“${v}” is GTIN ${g14}, not this product’s GTIN ${to14(gtin14)}.` };
    return { value: v, error: '' };
  }
  if (kind === 'gs1dl') {
    let url;
    try { url = new URL(v); } catch (e) { return { value: v, error: `“${v}” is not a web link.` }; }
    if (!/^https?:$/.test(url.protocol)) return { value: v, error: `“${v}” must start with https://.` };
    const m = url.pathname.match(/\/01\/(\d{8,14})(?:\/(?:10|22)\/[^/]+)*\/21\/([^/]{1,20})\/?$/);
    if (!m) return { value: v, error: `“${v}” needs the GTIN after /01/ and the serial number after /21/.` };
    if (!gtinCheckOk(m[1])) return { value: v, error: `The GTIN ${m[1]} in “${v}” has a wrong check digit.` };
    if (gtin14 && to14(m[1]) !== to14(gtin14)) return { value: v, error: `“${v}” is for GTIN ${to14(m[1])}, not this product’s GTIN ${to14(gtin14)}.` };
    return { value: v, error: '' };
  }
  return { value: v, error: '' };
};

// Reads a picked file as CSV text, or explains why it is not a CSV file.
export const readCsvFile = async (file) => {
  if (!file) return { error: 'No file was chosen.' };
  const name = String(file.name || '');
  if (!/\.csv$/i.test(name)) {
    const ext = (name.match(/\.([^.]+)$/) || [])[1];
    return { error: `“${name}” is not a CSV file${ext ? ` (it is a .${ext} file)` : ''}. Please choose a file ending in .csv. In Excel: File › Save As › “CSV UTF-8 (Comma delimited)”.` };
  }
  if (!file.size) return { error: `“${name}” is empty.` };
  if (file.size > CSV_MAX_BYTES) return { error: `“${name}” is too large (${(file.size / 1048576).toFixed(1)} MB). The most is 2 MB.` };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const head = String.fromCharCode(...bytes.slice(0, 5));
  if (head.startsWith('PK')) return { error: `“${name}” is an Excel or zip file renamed to .csv, not a CSV file. In Excel: File › Save As › “CSV UTF-8 (Comma delimited)”.` };
  if (head.startsWith('%PDF')) return { error: `“${name}” is a PDF renamed to .csv, not a CSV file.` };
  if (bytes.includes(0)) return { error: `“${name}” is not a text file, so it is not a CSV file.` };
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (e) {
    text = new TextDecoder('windows-1252').decode(bytes);
  }
  return { text: text.replace(/^\uFEFF/, '') };
};

// CSV text -> { rows: [{ raw_value, note, line }], errors: [{ line, message }] }
// for one kind. Structure: an optional header row (e.g. "epc,note"), then
// one code per row with an optional note in the second column.
export const parseIdentifierCsvText = (text, kind, gtin14 = '') => {
  const spec = CSV_KINDS[kind];
  const errors = [];
  const table = parseCsv(text).map((cells) => cells.map((c) => String(c).trim()));
  if (!table.length) return { rows: [], errors: [{ line: 0, message: 'The file has no rows.' }] };

  let valueCol = 0;
  let noteCol = 1;
  let start = 0;
  const first = table[0].map((c) => c.toLowerCase());
  const isHeader = first.some((c) => spec.headers.includes(c) || NOTE_HEADERS.includes(c));
  if (isHeader) {
    valueCol = first.findIndex((c) => spec.headers.includes(c));
    noteCol = first.findIndex((c) => NOTE_HEADERS.includes(c));
    const unknown = table[0].filter((c, i) => c && i !== valueCol && i !== noteCol);
    if (valueCol < 0) {
      return { rows: [], errors: [{ line: 1, message: `The header row has no column for the ${spec.noun}. Please name it “${spec.headers[0]}”, e.g. “${spec.header}”.` }] };
    }
    if (unknown.length) {
      return { rows: [], errors: [{ line: 1, message: `Unknown column${unknown.length > 1 ? 's' : ''} ${unknown.map((c) => `“${c}”`).join(', ')}. This file may have only “${spec.headers[0]}” and “note”.` }] };
    }
    start = 1;
  } else if (checkIdentifier(kind, table[0][0], gtin14).error && table[0].some((c) => /[a-z]{3,}/i.test(c) && !/^[0-9a-f:\s-]+$/i.test(c)) && kind !== 'gs1dl') {
    // A first row of words that are not our column names.
    return { rows: [], errors: [{ line: 1, message: `The first row “${table[0].join(',')}” is neither a header we know nor a ${spec.noun}. Use the header “${spec.header}”, or no header at all.` }] };
  }

  const data = table.slice(start);
  if (!data.length) return { rows: [], errors: [{ line: 0, message: `The file has a header but no ${spec.noun}s.` }] };
  if (data.length > CSV_MAX_ROWS) return { rows: [], errors: [{ line: 0, message: `The file has ${data.length} rows; the most in one import is ${CSV_MAX_ROWS}.` }] };

  const seen = new Map();
  const rows = [];
  data.forEach((cells, i) => {
    const line = i + start + 1;
    const extra = cells.filter((c, j) => c && j !== valueCol && j !== noteCol);
    if (!isHeader && extra.length) { errors.push({ line, message: `Row has ${cells.filter(Boolean).length} columns; only the ${spec.noun} and a note are allowed.` }); return; }
    const { value, error } = checkIdentifier(kind, cells[valueCol], gtin14);
    if (error) { errors.push({ line, message: error }); return; }
    const note = noteCol >= 0 ? (cells[noteCol] || '') : '';
    if (note.length > NOTE_MAX) { errors.push({ line, message: `The note is longer than ${NOTE_MAX} characters.` }); return; }
    if (seen.has(value)) { errors.push({ line, message: `“${cells[valueCol]}” is already on row ${seen.get(value)}.` }); return; }
    seen.set(value, line);
    rows.push({ raw_value: value, note, line });
  });
  return { rows, errors };
};

// The sample file offered when a file is refused.
export const sampleCsv = (kind) => `${CSV_KINDS[kind].header}\r\n${CSV_KINDS[kind].sample.join(',')}\r\n`;
