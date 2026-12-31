import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Loader from '../Loader';
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  Button,
  Divider,
  Pagination,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import AddIcon from '@mui/icons-material/Add';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import SensorsIcon from '../icons/RfidIcon';
import NfcIcon from '@mui/icons-material/Nfc';
import qrcode from 'qrcode';
import { QR_PRINT_OPTIONS } from '../printModal/qrPrintOptions';
import {
  registerProductIdentifier,
  bulkRegisterProductIdentifiers,
  listProductIdentifiers,
  deleteProductIdentifier,
  printProductIdentifiers,
} from '../../helper';
import { renderEan13ToDataUrl, toValidEan13 } from '../../utils/barcodeRenderer';
import CodeTable, { CodeEmptyState, ImageThumb, QrThumb, useCodesPerPage } from '../../features/products/CodeTable';
import CircularProgressWithLabel from '../CircularProgressBar';
import ViewWeekIcon from '@mui/icons-material/ViewWeek';
import LinkIcon from '@mui/icons-material/Link';
import { readCsvFile, parseIdentifierCsvText } from '../../utils/identifierCsv';
import CsvImportProblems from '../CsvImportProblems';
import PrintDialog from '../printModal/PrintDialog';
import { confirmAction } from '../../utils/feedbackBus';

const SOURCE_TYPES = [
  { value: 'barcode', label: 'Barcode / GTIN' },
  { value: 'nfc', label: 'NFC tag' },
  { value: 'rfid', label: 'RFID tag' },
  { value: 'gs1dl', label: 'GS1 Digital Link' },
];

// Five a page, as the QR codes (client 2026-12-03).
// Codes per page: 5, small laptops 3 (client 2026-12-05).
// The field for a code the brand already has, per type.
const EXISTING_LABEL = {
  barcode: 'Existing barcode',
  gs1dl: 'Existing GS1 link',
  rfid: 'Tag number (EPC)',
  nfc: 'Tag ID',
};
const MAX_GENERATE = 500;
// The empty state per type (client 2026-12-04): its icon, title and next step.
const EMPTY = {
  barcode: { icon: ViewWeekIcon, title: 'No barcodes yet', text: 'Press Create to make new barcodes, or use Import CSV for barcodes already printed on your packaging.' },
  gs1dl: { icon: LinkIcon, title: 'No GS1 Digital Links yet', text: 'Press Create to make new links, or use Import CSV for links you already use.' },
  rfid: { icon: SensorsIcon, title: 'No RFID tags yet', text: 'Press Create to make tag numbers to write onto tags, or use Import CSV for a list of tag numbers (EPC).' },
  nfc: { icon: NfcIcon, title: 'No NFC tags yet', text: 'Press Create to make the links to write onto tags, or use Import CSV for the IDs of tags you already have. Phones read a tag by touching it.' },
};
const PLURAL = { barcode: 'barcodes', nfc: 'NFC tags', rfid: 'RFID tags', gs1dl: 'GS1 Digital Links' };
// What Create makes, per type, in the button ("Create 10 barcodes"), as on
// the QR tab's "Create 10 QR codes" (client 2026-12-03).
const CREATE_NOUN = { nfc: ['NFC tag link', 'NFC tag links'], barcode: ['barcode', 'barcodes'], gs1dl: ['GS1 Digital Link', 'GS1 Digital Links'], rfid: ['RFID tag number', 'RFID tag numbers'] };

/* global BigInt */
// An SGTIN-96 EPC (the standard number written onto an RFID tag) for a
// GTIN-14 and a serial number: header 0x30, filter 1 (item), partition 5
// (7-digit company prefix, 6-digit item reference), 38-bit serial. Readers
// decode the same GTIN whatever the real prefix length is.
const sgtin96 = (gtin14, serial) => {
  const g = String(gtin14).padStart(14, '0');
  const company = BigInt(g.slice(1, 8));
  const item = BigInt(g[0] + g.slice(8, 13));
  let v = BigInt(0x30);
  v = (v << BigInt(3)) | BigInt(1);
  v = (v << BigInt(3)) | BigInt(5);
  v = (v << BigInt(24)) | company;
  v = (v << BigInt(20)) | item;
  v = (v << BigInt(38)) | BigInt(serial);
  return v.toString(16).toUpperCase().padStart(24, '0');
};
const sgtinSerial = (epc) => {
  const hex = String(epc || '').replace(/[^0-9a-f]/gi, '');
  if (hex.length !== 24 || !/^30/i.test(hex)) return 0;
  return Number(BigInt(`0x${hex}`) & ((BigInt(1) << BigInt(38)) - BigInt(1)));
};

// Just enough width for each type's actual value shape (short numeric
// barcode vs. a full GS1 Digital Link URL) instead of one wide field sized
// for the longest case.
const VALUE_WIDTH = {
  barcode: 160,
  nfc: 200,
  rfid: 220,
  gs1dl: 340,
};
const DEFAULT_VALUE_WIDTH = 240;

// Lets a company register a barcode/GTIN/NFC/RFID identifier against a
// product ahead of time. Without this, scanning one of these in the app has
// no product_id to resolve against at all — unlike our own minted QR codes,
// which encode it directly (see backend productIdentifierController).
//
// `lockedSourceType`: when set (the Generate & Print page uses this — one
// tab per identifier type), the type picker is replaced with a fixed label
// and the list below only shows identifiers of that type, instead of a
// mixed list with a type dropdown.
// readOnly: the super admin sees every company's codes but makes, imports,
// prints or removes none (client 2026-12-21: only the company's Supervisor).
const PASSPORT_BASE_URL = (process.env.REACT_APP_WEB_BASE_URL || 'https://dpp.innosynch.com').replace(/\/+$/, '');
const RegisterIdentifierPanel = ({ productId, companyId, lockedSourceType, product, onProductChange, enableCsvImport: csvAllowed = false, readOnly = false }) => {
  const enableCsvImport = csvAllowed && !readOnly;
  // 8 cards a row, as many rows as fit the window (client 2026-12-09).
  const [codesRef, PAGE_SIZE, codeCardH] = useCodesPerPage();
  const [identifiers, setIdentifiers] = useState([]);
  const [sourceType, setSourceType] = useState(lockedSourceType || 'barcode');
  const [rawValue, setRawValue] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvSummary, setCsvSummary] = useState(null);
  // Why a picked file was refused (client 2026-12-11).
  const [csvProblems, setCsvProblems] = useState(null);
  const [page, setPage] = useState(1);
  const [printOpen, setPrintOpen] = useState(false);

  const activeLabel = SOURCE_TYPES.find((t) => t.value === sourceType)?.label || sourceType;
  const visibleIdentifiers = useMemo(
    () => (lockedSourceType ? identifiers.filter((item) => item.source_type === lockedSourceType) : identifiers),
    [identifiers, lockedSourceType]
  );
  // Stable oldest-first order for the print dialog's position-based ranges —
  // listProductIdentifiers returns newest-first (for the on-screen grid), but
  // a printed "position" needs to mean the same item forever, the same way a
  // regular QR code's position is its permanent qrcode_id.
  const printOrderIdentifiers = useMemo(
    () => [...visibleIdentifiers].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    [visibleIdentifiers]
  );
  // Each code's place in the print order (1 = printed first).
  const printPosition = useMemo(() => new Map(printOrderIdentifiers.map((item, i) => [item._id, i + 1])), [printOrderIdentifiers]);
  const printedCount = Number(product?.identifier_printed_amounts?.[lockedSourceType] || 0);
  const totalPages = Math.max(1, Math.ceil(visibleIdentifiers.length / PAGE_SIZE));
  const pageItems = visibleIdentifiers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [lockedSourceType, productId]);

  // Loading first, never "No … yet" while the codes are still coming (client 2026-12-09).
  const [loadingIds, setLoadingIds] = useState(true);
  const refresh = useCallback(async () => {
    if (!productId) {
      setIdentifiers([]);
      setLoadingIds(false);
      return;
    }
    try { setIdentifiers(await listProductIdentifiers(productId)); } finally { setLoadingIds(false); }
  }, [productId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleRegister = async () => {
    if (!productId || !companyId || !rawValue.trim()) return;
    setSubmitting(true);
    try {
      const created = await registerProductIdentifier(productId, companyId, sourceType, rawValue.trim(), note.trim());
      if (created) {
        setRawValue('');
        setNote('');
        setPage(1);
        await refresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Create new codes (GS1 Digital Link, Barcode), like Create on QR codes:
  //  - Barcode: EAN-13 numbers in GS1's in-store range (prefix 2), which a
  //    company may use for its own items without registering them;
  //  - GS1 Digital Link: the product's GTIN with a serial number per item
  //    (https://dpp.innosynch.com/01/<GTIN-14>/21/<serial>).
  //  - RFID: SGTIN-96 tag numbers (EPCs) to write onto blank tags.
  //  - NFC: as RFID (client 2026-12-11): the item's GS1 Digital Link to
  //    write onto a blank tag, serials N000001… so they never equal a GS1
  //    Digital Link of the same item; the phone reads the link off the tag.
  const canGenerate = !readOnly && ['barcode', 'gs1dl', 'rfid', 'nfc'].includes(lockedSourceType);
  const gtinDigits = String(product?.gtin || '').replace(/\D/g, '');
  const ownGtin14 = gtinDigits.length >= 8 && gtinDigits.length <= 14 ? gtinDigits.padStart(14, '0') : '';
  // No GTIN on the product yet: an in-house one (GS1's restricted range,
  // starting with 2, as Barcode's Create uses), fixed per product so its
  // serial numbers continue. Adding the product's own GS1 GTIN replaces it.
  const internalGtin14 = useMemo(() => {
    const hex = String(productId || '').replace(/[^0-9a-f]/gi, '').slice(-10);
    if (!hex) return '';
    const body = String(parseInt(hex, 16) % 100000000000).padStart(11, '0');
    return toValidEan13(`2${body}`).padStart(14, '0');
  }, [productId]);
  const gtin14 = ownGtin14 || internalGtin14;
  const [genAmount, setGenAmount] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState(0);
  const handleGenerate = async () => {
    const amount = Math.max(1, Math.min(MAX_GENERATE, Number(genAmount) || 0));
    if (!productId || !companyId || !amount) return;
    const taken = new Set(identifiers.map((i) => i.raw_value));
    const values = [];
    if (lockedSourceType === 'barcode') {
      let guard = 0;
      while (values.length < amount && guard < amount * 20) {
        guard += 1;
        const d12 = `2${Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join('')}`;
        const code = toValidEan13(d12);
        if (!taken.has(code) && !values.includes(code)) values.push(code);
      }
    } else if (lockedSourceType === 'rfid' && gtin14) {
      // Next free serial numbers after this product's own SGTIN tags.
      const prefix = sgtin96(gtin14, 0).slice(0, 14);
      const used = identifiers.filter((i) => i.source_type === 'rfid' && String(i.raw_value).toUpperCase().startsWith(prefix)).map((i) => sgtinSerial(i.raw_value));
      let serial = Math.max(0, ...used);
      while (values.length < amount) {
        serial += 1;
        const epc = sgtin96(gtin14, serial);
        if (!taken.has(epc)) values.push(epc);
      }
    } else if (lockedSourceType === 'nfc' && gtin14) {
      // Next free N-serials after this product's own NFC tag links.
      const used = identifiers
        .filter((i) => i.source_type === 'nfc')
        .map((i) => { const m = String(i.raw_value).match(/\/21\/N(\d+)\/?$/); return m ? Number(m[1]) : 0; });
      let serial = Math.max(0, ...used);
      while (values.length < amount) {
        serial += 1;
        const link = `https://id.gs1.org/01/${gtin14}/21/N${String(serial).padStart(6, '0')}`;
        if (!taken.has(link)) values.push(link);
      }
    } else if (gtin14) {
      // Next free serial numbers after the ones this product already has.
      const used = identifiers
        .filter((i) => i.source_type === 'gs1dl')
        .map((i) => Number(String(i.raw_value).split('/21/')[1]) || 0);
      let serial = Math.max(0, ...used);
      while (values.length < amount) {
        serial += 1;
        // On our own address, so any phone that opens it sees the passport.
        const link = `${PASSPORT_BASE_URL}/01/${gtin14}/21/${serial}`;
        if (!taken.has(link)) values.push(link);
      }
    }
    if (!values.length) return;
    // Sent in parts, so Create shows its progress as QR codes do
    // (client 2026-12-09: progress for every code type).
    setGenerating(true);
    setGenProgress(0);
    const PART = 25;
    let done = 0;
    let any = false;
    try {
      for (let i = 0; i < values.length; i += PART) {
        const part = values.slice(i, i + PART);
        // eslint-disable-next-line no-await-in-loop
        const result = await bulkRegisterProductIdentifiers(productId, companyId, lockedSourceType, part.map((v) => ({ raw_value: v, note: '' })));
        if (!result) break;
        any = true;
        done += part.length;
        setGenProgress(Math.round((done * 100) / values.length));
      }
      if (any) {
        setPage(1);
        await refresh();
      }
    } finally {
      setGenerating(false);
      setGenProgress(0);
    }
  };

  // CSV import — a real-world alternative to handleBulkGenerate's random
  // stub values, for identifier types that come pre-generated by an outside
  // party (e.g. RFID tags a hardware vendor ships as a CSV of EPCs). Parses
  // client-side and sends the whole file as one bulk request rather than
  // looping registerProductIdentifier per row.
  const handleCsvFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same file again later
    if (!file || !productId || !companyId) return;
    const kind = lockedSourceType || sourceType;
    setCsvImporting(true);
    setCsvSummary(null);
    setCsvProblems(null);
    try {
      // The file must be a real CSV, and every row a code of this tab's
      // kind for this product; otherwise nothing is imported and the
      // reasons are shown (client 2026-12-11).
      const read = await readCsvFile(file);
      if (read.error) { setCsvProblems({ fileName: file.name, message: read.error }); return; }
      const { rows, errors } = parseIdentifierCsvText(read.text, kind, gtin14);
      if (errors.length || !rows.length) {
        setCsvProblems({ fileName: file.name, errors: errors.length ? errors : [{ line: 0, message: 'No codes were found in the file.' }] });
        return;
      }
      const result = await bulkRegisterProductIdentifiers(productId, companyId, kind, rows.map(({ raw_value, note }) => ({ raw_value, note })));
      if (result) {
        setCsvSummary(result);
        setPage(1);
        await refresh();
      }
    } finally {
      setCsvImporting(false);
    }
  };

  const handleDelete = async (id) => {
    const sure = await confirmAction({
      title: `Remove this ${activeLabel || 'identifier'}?`,
      message: 'Scanning it will no longer open this product.',
      confirmText: 'Remove',
      danger: true,
    });
    if (!sure) return;
    if (await deleteProductIdentifier(id)) {
      await refresh();
    }
  };

  // Renders one PDF-ready item per identifier in the requested 1-indexed
  // position range (see printOrderIdentifiers above) — barcode/gs1dl render
  // an image the same way CodeImage above does, with the raw value carried
  // as `code` so MyDocument can print a truncated reference under it; NFC/RFID
  // have no visual code, so the bare tag value is printed as truncated text
  // instead.
  const printItemsSource = async (fromN, toN) => {
    const slice = printOrderIdentifiers.slice(Math.max(0, fromN - 1), toN);
    return Promise.all(slice.map(async (item) => {
      if (item.source_type === 'barcode') {
        return { img: renderEan13ToDataUrl(item.raw_value), code: item.raw_value };
      }
      if (item.source_type === 'gs1dl' && item.raw_value) {
        const img = await qrcode.toDataURL(item.raw_value, QR_PRINT_OPTIONS).catch(() => null);
        return { img, code: item.raw_value };
      }
      return { code: item.raw_value };
    }));
  };

  const onMarkPrinted = async (count) => {
    const updated = await printProductIdentifiers(productId, lockedSourceType, count);
    if (updated && onProductChange) onProductChange(updated);
    return updated?.identifier_printed_amounts?.[lockedSourceType];
  };

  if (!productId) return null;

  return (
    <Box sx={{ mb: 2, p: 2, borderRadius: '24px', bgcolor: '#fff', border: '1px solid', borderColor: 'divider' }}>
      {!lockedSourceType && (
        <Typography variant="h6" sx={{ mb: 1, fontWeight: 300 }}>Codes you already have</Typography>
      )}
      {!lockedSourceType && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Register this product’s own barcode, GTIN, NFC tag or RFID tag so scanning it in the app opens this product. Use this for codes printed outside this platform.
        </Typography>
      )}
      {/* One line above the table:
          - GS1 Digital Link / Barcode: Create N new codes (like QR codes);
          - a code you already have: its number, a note, Add;
          - at the right: Print, Import CSV (RFID). */}
      {/* One line (client 2026-12-06); the type tabs no longer show a field
          to type in a code you already have — use Import CSV instead. */}
      {!readOnly && (
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: lockedSourceType ? 'nowrap' : 'wrap', gap: 1.25, mb: 2 }}>
        {canGenerate && (
          <>
            <TextField
              type="number"
              label="How many?"
              value={genAmount}
              onChange={(e) => setGenAmount(e.target.value)}
              inputProps={{ min: 1, max: MAX_GENERATE }}
              sx={{ width: 110 }}
            />
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleGenerate}
              disabled={generating || !companyId || !(Number(genAmount) > 0) || (lockedSourceType !== 'barcode' && !gtin14)}
              title={lockedSourceType !== 'barcode' && !gtin14 ? 'Save the product first.' : undefined}
              sx={{ whiteSpace: 'nowrap' }}
            >
              {generating ? 'Creating…' : `Create ${Number(genAmount) > 0 ? Number(genAmount) : ''} ${(CREATE_NOUN[lockedSourceType] || ['code', 'codes'])[Number(genAmount) === 1 ? 0 : 1]}`}
            </Button>
            {generating && <CircularProgressWithLabel value={genProgress} />}
            {!lockedSourceType && <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />}
          </>
        )}
        {!lockedSourceType && (
          <TextField
            select
            label="Type"
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value)}
            sx={{ minWidth: 160 }}
          >
            {SOURCE_TYPES.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
            ))}
          </TextField>
        )}
        {!lockedSourceType && (<>
        <TextField
          label={lockedSourceType ? (EXISTING_LABEL[lockedSourceType] || 'Code you have') : 'Barcode / GTIN / tag number'}
          value={rawValue}
          onChange={(e) => setRawValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleRegister(); }}
          sx={{ flex: '1 1 220px', minWidth: 190, maxWidth: 320 }}
        />
        <TextField
          label="Note"
          placeholder="Optional"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          sx={{ flex: '0 1 140px', minWidth: 110 }}
        />
        <Button
          variant="outlined"
          onClick={handleRegister}
          disabled={submitting || !rawValue.trim() || !companyId}
          sx={{ px: 2.5 }}
        >
          Add
        </Button>
        </>)}
        <Box sx={{ flexGrow: 1 }} />
        {/* No Print on the RFID and NFC tabs: those tags are written by a
            reader, not printed (client 2026-12-11). */}
        {!['rfid', 'nfc'].includes(lockedSourceType) && (
        <Button
          variant="outlined"
          startIcon={<PrintIcon />}
          onClick={() => setPrintOpen(true)}
          disabled={visibleIdentifiers.length === 0}
          sx={{ whiteSpace: 'nowrap' }}
        >
          Print
        </Button>
        )}
        {enableCsvImport && (
          <Button
            variant="outlined"
            component="label"
            startIcon={<UploadFileIcon />}
            disabled={csvImporting || !companyId}
            sx={{ whiteSpace: 'nowrap' }}
          >
            {csvImporting ? 'Importing…' : 'Import CSV'}
            <input
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={handleCsvFile}
            />
          </Button>
        )}
      </Box>
      )}
      {canGenerate && lockedSourceType !== 'barcode' && !ownGtin14 && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: -1, mb: 1.5 }}>
          This product has no GTIN yet, so Create uses an in-house number ({gtin14}). To use your GS1 number, add the GTIN in Edit product &gt; Basics.
        </Typography>
      )}
      {enableCsvImport && csvSummary && (
        <Typography
          variant="body2"
          color={csvSummary.errors?.length ? 'error' : 'text.secondary'}
          sx={{ mb: 2 }}
        >
          Imported {csvSummary.inserted}{csvSummary.skipped ? `; ${csvSummary.skipped} ${csvSummary.skipped === 1 ? 'was' : 'were'} already registered` : ''}
          {csvSummary.errors?.length ? `; ${csvSummary.errors.length} could not be imported` : ''}.
        </Typography>
      )}
      {enableCsvImport && <CsvImportProblems problems={csvProblems} kind={lockedSourceType || sourceType} gtin14={gtin14} onClose={() => setCsvProblems(null)} />}
      <PrintDialog
        open={printOpen}
        setOpen={setPrintOpen}
        title={`Print ${activeLabel}`}
        totalAmount={visibleIdentifiers.length}
        printedAmount={product?.identifier_printed_amounts?.[lockedSourceType] || 0}
        itemsSource={printItemsSource}
        onMarkPrinted={onMarkPrinted}
        fileNamePrefix={`${product?.name || 'product'}-${lockedSourceType || sourceType}`}
      />

      {!companyId && (
        <Typography variant="body2" color="error" sx={{ mb: 2 }}>
          Company details are missing, so codes can’t be registered.
        </Typography>
      )}
      {pageItems.length > 0 ? (
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1.5, mb: 1.5 }}>
            <Typography variant="body2" color="text.secondary">
              {totalPages > 1
                ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, visibleIdentifiers.length)} of ${visibleIdentifiers.length} ${PLURAL[lockedSourceType] || 'codes'}`
                : `${visibleIdentifiers.length} ${PLURAL[lockedSourceType] || 'codes'}`}
            </Typography>
            {totalPages > 1 && (
              <Pagination
                count={totalPages}
                page={page}
                onChange={(e, p) => setPage(p)}
                color="primary"
                shape="rounded"
                size="small"
                siblingCount={1}
                boundaryCount={1}
              />
            )}
          </Box>
          {/* The same table as QR codes: the code and its picture, its
              position (printing goes in this order), printed or not. */}
          <CodeTable
            listRef={codesRef}
              fit={codeCardH}
            codeLabel={lockedSourceType ? activeLabel : 'Code'}
            numberLabel="No. / PMC"
            rows={pageItems.map((item) => {
              const position = printPosition.get(item._id) || 0;
              const type = item.source_type;
              const barcodeImg = type === 'barcode' ? renderEan13ToDataUrl(item.raw_value) : '';
              return {
                key: item._id,
                thumb: type === 'barcode' ? <ImageThumb src={barcodeImg} wide />
                  : type === 'gs1dl' ? <QrThumb data={item.raw_value} />
                    : <ImageThumb icon={type === 'nfc' ? NfcIcon : SensorsIcon} />,
                code: item.raw_value,
                sub: [item.note && item.note.trim().toLowerCase() !== 'test value' ? item.note : '', !lockedSourceType ? (SOURCE_TYPES.find((x) => x.value === type)?.label || type) : ''].filter(Boolean).join(' · '),
                number: [position ? `#${position}` : '', item.pmc_code].filter(Boolean).join(' · '),
                pmc: item.pmc_code || '',
                previewQr: type === 'gs1dl' ? item.raw_value : undefined,
                previewSrc: type === 'barcode' ? barcodeImg : undefined,
                printed: lockedSourceType ? position > 0 && position <= printedCount : undefined,
                downloadUrl: barcodeImg || undefined,
                downloadQr: type === 'gs1dl' ? item.raw_value : undefined,
                downloadName: `${type}-${item.raw_value}.png`,
                onDelete: readOnly ? undefined : () => handleDelete(item._id),
              };
            })}
          />
        </>
      ) : loadingIds ? (
        <Loader label="Loading the codes…" />
      ) : (
        <CodeEmptyState {...(EMPTY[lockedSourceType] || { icon: SensorsIcon, title: 'No codes yet', text: 'Codes you add to this product are listed here.' })} />
      )}
    </Box>
  );
};

export default RegisterIdentifierPanel;
