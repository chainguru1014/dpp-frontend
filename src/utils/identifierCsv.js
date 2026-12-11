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
    plural: 'RFID tag numbers',
    title: 'RFID tags',
    headers: ['epc', 'rfid', 'tag', 'tag_id', 'tag id', 'raw_value', 'value', 'code'],
    header: 'epc,note',
    sample: ['3034E61A8C0034400000000D', 'Item #13'],
    examples: [['3034E61A8C0034400000000D', 'Item #13'], ['3034E61A8C0034400000000E', 'Item #14'], ['3034E61A8C0034400000000F', '']],
    rule: 'The tag number (EPC) in hexadecimal: the digits 0–9 and the letters A–F, 24 characters for a standard 96-bit tag. A tag for a GS1 product (SGTIN) must carry this product’s GTIN.',
  },
  nfc: {
    noun: 'NFC tag ID',
    plural: 'NFC tag IDs',
    title: 'NFC tags',
    headers: ['uid', 'nfc', 'tag', 'tag_id', 'tag id', 'id', 'raw_value', 'value', 'code'],
    header: 'uid,note',
    sample: ['04:A2:3B:1C:5D:80:00', 'Item #1'],
    examples: [['04:A2:3B:1C:5D:80:00', 'Item #1'], ['04A23B1C5D8101', 'Item #2'], ['04-A2-3B-1C-5D-82-00', '']],
    rule: 'The tag ID (UID) in hexadecimal, 4, 7, 8 or 10 bytes; the bytes may be written together or separated by colons, dashes or spaces. Or the GS1 Digital Link written onto the tag.',
  },
  barcode: {
    noun: 'barcode number',
    plural: 'barcode numbers',
    title: 'barcodes',
    headers: ['barcode', 'gtin', 'ean', 'ean13', 'ean-13', 'upc', 'raw_value', 'value', 'code'],
    header: 'barcode,note',
    sample: ['4006381333931', 'Care label'],
    examples: [['4006381333931', 'Care label'], ['2000000000015', 'Store label'], ['04006381333931', '']],
    rule: 'The barcode number: 8, 12, 13 or 14 digits (EAN-8, UPC-A, EAN-13 or GTIN-14) with a correct check digit. A GS1 number must be this product’s GTIN; in-store numbers starting with 2 are also accepted.',
  },
  gs1dl: {
    noun: 'GS1 Digital Link',
    plural: 'GS1 Digital Links',
    title: 'GS1 Digital Links',
    headers: ['link', 'url', 'digital_link', 'digital link', 'gs1_digital_link', 'gs1 digital link', 'raw_value', 'value', 'code'],
    header: 'link,note',
    sample: ['https://id.gs1.org/01/04006381333931/21/000001', 'Item #1'],
    examples: [['https://id.gs1.org/01/04006381333931/21/000001', 'Item #1'], ['https://id.gs1.org/01/04006381333931/21/000002', 'Item #2'], ['https://id.gs1.org/01/04006381333931/21/000003', '']],
    rule: 'A web address starting with https:// that contains this product’s GTIN after /01/ and the item’s serial number after /21/.',
  },
};
// Long text cut short in a message.
const short = (t, n = 60) => (String(t).length > n ? `${String(t).slice(0, n - 1)}…` : String(t));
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
  if (!v) return { value: '', error: 'This row has no code.' };
  // Excel shows a long number as 5.79001E+12 and saves it that way.
  if (/^\d+(\.\d+)?E\+\d+$/i.test(v)) {
    return { value: v, error: `“${v}” is how Excel shortens a long number, so the full code is lost. In Excel, format the column as Text (or start from the sample file), enter the full codes and save the file again.` };
  }
  // An NFC row may also be the link written onto the tag (Create makes those).
  if (kind === 'nfc' && /^https?:\/\//i.test(v)) return checkIdentifier('gs1dl', v, gtin14);
  if (kind === 'rfid' || kind === 'nfc') {
    const hex = v.replace(/[:\s-]/g, '').toUpperCase();
    if (!/^[0-9A-F]+$/.test(hex)) return { value: v, error: `“${v}” is not a valid ${kind === 'nfc' ? 'tag ID' : 'tag number'}: it may contain only the digits 0–9 and the letters A–F.` };
    if (kind === 'nfc') {
      if (![8, 14, 16, 20].includes(hex.length)) return { value: hex, error: `“${v}” has ${hex.length / 2} bytes. An NFC tag ID has 4, 7, 8 or 10 bytes.` };
      return { value: hex, error: '' };
    }
    if (hex.length < 24 || hex.length > 124 || hex.length % 4) return { value: hex, error: `“${v}” has ${hex.length} characters. A tag number (EPC) has 24 characters for a standard 96-bit tag (longer tags in steps of 4).` };
    if (/^30/.test(hex) && hex.length === 24) {
      const g = sgtinGtin(hex);
      if (!g) return { value: hex, error: `“${v}” could not be read as a GS1 tag number (SGTIN-96). Please check the number.` };
      if (gtin14 && g !== to14(gtin14)) return { value: hex, error: `“${v}” belongs to GTIN ${g}, not to this product (GTIN ${to14(gtin14)}).` };
    }
    return { value: hex, error: '' };
  }
  if (kind === 'barcode') {
    if (!/^\d+$/.test(v)) return { value: v, error: `“${v}” is not a valid barcode number: it may contain only digits.` };
    if (![8, 12, 13, 14].includes(v.length)) return { value: v, error: `“${v}” has ${v.length} digits. A barcode number has 8, 12, 13 or 14 digits.` };
    if (!gtinCheckOk(v)) return { value: v, error: `“${v}” is not a valid barcode number: its last digit (the check digit) does not match. Please check the number.` };
    // A GS1 GTIN (not the in-house range starting with 2) must be this product's.
    const g14 = to14(v);
    if (gtin14 && !/^0?2/.test(g14.slice(1)) && g14 !== to14(gtin14)) return { value: v, error: `“${v}” belongs to GTIN ${g14}, not to this product (GTIN ${to14(gtin14)}).` };
    return { value: v, error: '' };
  }
  if (kind === 'gs1dl') {
    let url;
    try { url = new URL(v); } catch (e) { return { value: v, error: `“${v}” is not a web address. A GS1 Digital Link starts with https://.` }; }
    if (!/^https?:$/.test(url.protocol)) return { value: v, error: `“${v}” must start with https://.` };
    const m = url.pathname.match(/\/01\/(\d{8,14})(?:\/(?:10|22)\/[^/]+)*\/21\/([^/]{1,20})\/?$/);
    if (!m) return { value: v, error: `“${v}” is missing the GTIN (after /01/) or the item’s serial number (after /21/).` };
    if (!gtinCheckOk(m[1])) return { value: v, error: `The GTIN ${m[1]} in “${v}” is not valid: its last digit (the check digit) does not match.` };
    if (gtin14 && to14(m[1]) !== to14(gtin14)) return { value: v, error: `“${v}” belongs to GTIN ${to14(m[1])}, not to this product (GTIN ${to14(gtin14)}).` };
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
    return { error: `“${name}” is not a CSV file${ext ? ` (it is a .${ext} file)` : ''}. Please save it as a CSV file and import it again. In Excel, choose File › Save As › “CSV UTF-8 (Comma delimited)”.` };
  }
  if (!file.size) return { error: `“${name}” is empty. Please add the codes and import it again.` };
  if (file.size > CSV_MAX_BYTES) return { error: `“${name}” is too large (${(file.size / 1048576).toFixed(1)} MB). A file can be up to 2 MB; please split it into smaller files.` };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const head = String.fromCharCode(...bytes.slice(0, 5));
  if (head.startsWith('PK')) return { error: `“${name}” is an Excel workbook (or another zipped file) with a .csv name, not a CSV file. Please open it in Excel, choose File › Save As › “CSV UTF-8 (Comma delimited)”, and import the new file.` };
  if (head.startsWith('%PDF')) return { error: `“${name}” is a PDF document with a .csv name, not a CSV file. Please export the codes as a CSV file and import it again.` };
  if (bytes.includes(0)) return { error: `“${name}” could not be read as text, so it is not a CSV file. Please save the codes as a CSV file and import it again.` };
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
  // A cell written as ="0123" (how the sample file stops Excel changing long
  // numbers) counts as 0123.
  const table = parseCsv(text).map((cells) => cells.map((c) => String(c).trim().replace(/^="(.*)"$/, '$1').replace(/^=(?=[0-9A-Za-z])/, '')));
  if (!table.length) return { rows: [], errors: [{ line: 0, message: 'The file has no rows. Please add one code per row.' }] };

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
      return { rows: [], errors: [{ line: 1, message: `The heading row has no column for the ${spec.noun}. Please name that column “${spec.headers[0]}”, for example “${spec.header}”.` }] };
    }
    if (unknown.length) {
      return { rows: [], errors: [{ line: 1, message: `The column${unknown.length > 1 ? 's' : ''} ${unknown.map((c) => `“${c}”`).join(', ')} ${unknown.length > 1 ? 'are' : 'is'} not used for ${spec.plural}. Please keep only “${spec.headers[0]}” and, if you like, “note”.` }] };
    }
    start = 1;
  } else if (checkIdentifier(kind, table[0][0], gtin14).error && table[0].some((c) => /[a-z]{3,}/i.test(c) && !/^[0-9a-f:\s-]+$/i.test(c)) && kind !== 'gs1dl') {
    // A first row of words that are not our column names.
    return { rows: [], errors: [{ line: 1, message: `The first row, “${short(table[0].join(','))}”, is neither a column heading nor a valid ${spec.noun}. Please use the heading “${spec.header}”, or leave the heading out.` }] };
  }

  const data = table.slice(start);
  if (!data.length) return { rows: [], errors: [{ line: 0, message: `The file has a heading row but no ${spec.plural}. Please add one per row.` }] };
  if (data.length > CSV_MAX_ROWS) return { rows: [], errors: [{ line: 0, message: `The file has ${data.length.toLocaleString('en-US')} rows. Up to ${CSV_MAX_ROWS.toLocaleString('en-US')} can be imported at once; please split it into smaller files.` }] };

  const seen = new Map();
  const rows = [];
  data.forEach((cells, i) => {
    const line = i + start + 1;
    const extra = cells.filter((c, j) => c && j !== valueCol && j !== noteCol);
    if (!isHeader && extra.length) { errors.push({ line, message: `This row has ${cells.filter(Boolean).length} columns. Please use only the ${spec.noun} and, if you like, a note.` }); return; }
    const { value, error } = checkIdentifier(kind, cells[valueCol], gtin14);
    if (error) { errors.push({ line, message: error }); return; }
    const note = noteCol >= 0 ? (cells[noteCol] || '') : '';
    if (note.length > NOTE_MAX) { errors.push({ line, message: `The note is longer than ${NOTE_MAX} characters. Please shorten it.` }); return; }
    if (seen.has(value)) { errors.push({ line, message: `“${cells[valueCol]}” is already on row ${seen.get(value)}. Please list each code only once.` }); return; }
    seen.set(value, line);
    rows.push({ raw_value: value, note, line });
  });
  return { rows, errors };
};

// The sample file offered when a file is refused.
// Number codes are written as ="…", so Excel opens them as text (no
// 5.79E+12, no lost leading zero) and saves them in full (client 2026-12-11).
export const downloadSampleCsv = (kind, rows) => {
  const spec = CSV_KINDS[kind];
  if (!spec) return;
  const cell = (c) => {
    const t = String(c ?? '');
    if (/^\d+$/.test(t)) return `="${t}"`;
    return /[",;\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const text = [spec.header, ...rows.map((r) => r.map(cell).join(','))].join('\r\n');
  const blob = new Blob([`﻿${text}\r\n`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sample-${kind}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// An SGTIN-96 tag number for a GTIN-14 and a serial (as Create makes them).
const sgtin96 = (gtin14, serial) => {
  const g = to14(gtin14);
  let v = BigInt(0x30);
  v = (v << BigInt(3)) | BigInt(1);
  v = (v << BigInt(3)) | BigInt(5);
  v = (v << BigInt(24)) | BigInt(g.slice(1, 8));
  v = (v << BigInt(20)) | BigInt(g[0] + g.slice(8, 13));
  v = (v << BigInt(38)) | BigInt(serial);
  return v.toString(16).toUpperCase().padStart(24, '0');
};

// Example rows for this product, so the example in the help passes the check
// (client 2026-12-11). Falls back to the generic examples without a GTIN.
export const examplesFor = (kind, gtin14) => {
  const spec = CSV_KINDS[kind];
  if (!spec) return [];
  const g = /^\d{8,14}$/.test(String(gtin14 || '')) && gtinCheckOk(String(gtin14)) ? to14(gtin14) : '';
  if (!g) return spec.examples;
  if (kind === 'rfid') return [[sgtin96(g, 1), 'Item #1'], [sgtin96(g, 2), 'Item #2'], [sgtin96(g, 3), '']];
  if (kind === 'barcode') return [[g.slice(1), 'Care label'], ['2000000000015', 'Store label'], [g, '']];
  if (kind === 'gs1dl') return [1, 2, 3].map((n) => [`https://id.gs1.org/01/${g}/21/${String(n).padStart(6, '0')}`, n < 3 ? `Item #${n}` : '']);
  return spec.examples;
};
