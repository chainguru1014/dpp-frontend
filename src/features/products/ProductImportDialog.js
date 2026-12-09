import React, { useEffect, useRef } from 'react';
import { bulkImportProducts } from '../../helper';
import { parseCsv } from '../../utils/csv';
import { csvRowsToProducts } from '../../utils/productCsv';
import { notify, notifyError, notifySuccess } from '../../utils/feedbackBus';

const MAX_ROWS = 500;

// Import on the Products page (client 2026-12-09): no window first. The
// button opens the computer's file picker straight away, as Import CSV on
// Generate codes does; the chosen CSV is checked and imported, and the
// result (or what is wrong in the file) shows as a message.
// `open` going true opens the picker once; onClose is called at once so the
// next click opens it again.
export default function ProductImportDialog({ open, onClose, token, categoryOptions, onImported }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.click();
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const loadFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    let parsed;
    try {
      parsed = csvRowsToProducts(parseCsv(await file.text()), categoryOptions);
    } catch (e) {
      notifyError('This file could not be read. Please save the spreadsheet as CSV and try again.');
      return;
    }
    const blocking = parsed.problems.filter((p) => !p.warning);
    if (!parsed.products.length) {
      notifyError('No products were found in this file. Please check it and try again.');
      return;
    }
    if (parsed.products.length > MAX_ROWS) {
      notifyError(`Import at most ${MAX_ROWS} rows at a time. Please split the file into smaller parts.`);
      return;
    }
    if (blocking.length) {
      const first = blocking.slice(0, 3).map((p) => `Row ${p.row}: ${p.message}`).join(' · ');
      notifyError(`${file.name} could not be imported. ${first}${blocking.length > 3 ? ` (and ${blocking.length - 3} more)` : ''}`);
      return;
    }
    notify(`Importing ${parsed.products.length} row${parsed.products.length === 1 ? '' : 's'} from ${file.name}…`);
    const res = await bulkImportProducts(token, parsed.products);
    if (!res.ok) {
      notifyError(res.message || 'The products could not be imported. Please try again.');
      return;
    }
    const { created = 0, updated = 0, errors = [] } = res.data || {};
    const summary = `${created} product${created === 1 ? '' : 's'} added, ${updated} updated`;
    if (errors.length) {
      const first = errors.slice(0, 2).map((e) => `Row ${e.row}${e.name ? ` (${e.name})` : ''}: ${e.message}`).join(' · ');
      notifyError(`${summary}, ${errors.length} row${errors.length === 1 ? '' : 's'} not imported. ${first}`);
    } else {
      notifySuccess(`${summary}.`);
    }
    if ((created || updated) && onImported) onImported();
  };

  return <input ref={inputRef} type="file" accept=".csv,text/csv" hidden onChange={loadFile} aria-hidden="true" tabIndex={-1} />;
}
