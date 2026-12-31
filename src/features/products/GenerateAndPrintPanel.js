import React, { useEffect, useMemo, useState } from 'react';
import { useBackTrail } from '../../utils/pageBack';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography, Pagination } from '@mui/material';
import { BarTabs } from '../../components/PageHeader';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import LanguageIcon from '@mui/icons-material/Language';
import SensorsIcon from '../../components/icons/RfidIcon';
import NfcIcon from '@mui/icons-material/Nfc';
import ViewWeekIcon from '@mui/icons-material/ViewWeek';
import CodeTable, { CodeEmptyState, QrThumb, useCodesPerPage } from './CodeTable';
import AddIcon from '@mui/icons-material/Add';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import MessageDialog from '../../components/MessageDialog';
import LinkIcon from '@mui/icons-material/Link';
import qrcode from 'qrcode';
import { QR_PRINT_OPTIONS } from '../../components/printModal/qrPrintOptions';
import CircularProgressWithLabel from '../../components/CircularProgressBar';
import QRCode from '../../components/displayQRCode';
import RegisterIdentifierPanel from '../../components/RegisterIdentifierPanel';
import PrintDialog from '../../components/printModal/PrintDialog';
import { printSecurityQRCodes, getProductQRcodes, getProductIdentifiers } from '../../helper';
import PairTagsDialog from './PairTagsDialog';
import Loader from '../../components/Loader';

const SECURITY_BASE_URL = process.env.REACT_APP_SECURITY_BASE_URL || process.env.REACT_APP_WEB_BASE_URL || 'https://dpp.innosynch.com';

// `help` is one plain sentence under the tabs so a first-time user knows
// which code type to pick.
// Every code follows GS1 (client 2026-12-10, for the EU Digital Product
// Passport): a QR code IS the GS1 Digital Link (GTIN + item number), an
// RFID tag carries the same item as an SGTIN-96 EPC, the barcode is the
// GTIN as EAN-13. "GS1 Digital Link" (back since 2026-12-24) lists the links
// themselves, to create, import or print.
const TABS = [
  { key: 'qr', tab: 'QR', label: 'QR code', icon: QrCode2Icon, short: 'The usual choice: one label per item', help: 'The usual choice. Each QR code is a GS1 Digital Link for one item (its GTIN and item number), the standard the EU Digital Product Passport expects. Scanning it with a phone opens this product’s passport.' },
  { key: 'securityQr', tab: 'Security QR', label: 'Security QR code', icon: VerifiedUserIcon, short: 'Consumers can check it is genuine', help: 'A QR code with a hidden security key, so consumers can check the product is genuine. Use it for valuable items.' },
  { key: 'gs1dl', tab: 'GS1 Digital Link', label: 'GS1 Digital Link', icon: LinkIcon, short: 'One web link per item, by the GS1 standard', help: 'A web link for each item that holds the product’s GTIN and the item’s serial number, by the GS1 standard. Opening or scanning it shows this product’s passport. Create new links, or import links you already use from a CSV file.' },
  { key: 'rfid', tab: 'RFID', label: 'RFID tag', icon: SensorsIcon, short: 'Tags sewn in or attached', help: 'For RFID tags sewn into or attached to the product. Each tag carries the item’s GS1 SGTIN-96 number (EPC), built from the product’s GTIN and the item number. You can also import tag numbers from a CSV file.' },
  { key: 'nfc', tab: 'NFC', label: 'NFC tag', icon: NfcIcon, short: 'Phones read it by touch', help: 'For NFC tags that phones read by touching them. Write the item’s GS1 Digital Link onto the tag, then import the tag IDs from a CSV file.' },
  { key: 'barcode', tab: 'Barcode', label: 'Barcode', icon: ViewWeekIcon, short: 'The product’s GTIN as EAN-13', help: 'The product’s GTIN as an EAN-13 barcode, as printed on packaging and care labels. It names the product model, not one item.' },
];

// 5 per row, filling the dialog's full width — same sizing for every tab
// that shows an image (QR, Security QR, and RegisterIdentifierPanel's own
// grid for GS1-DL/Barcode/RFID/NFC).
const GRID_SX = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 2, width: '100%' };
// Every code type's content in the same white card, with the same rows:
// Create / Add on one line, then "Showing a–b of n" with the pages on the
// right, then the table (client 2026-12-03: each tab looked different).
export const CODE_CARD_SX = { p: 2, borderRadius: '24px', bgcolor: '#fff', border: '1px solid', borderColor: 'divider' };
// The inputs and buttons above each code list on one line (client 2026-12-06).
export const CODE_ROW_SX = { display: 'flex', alignItems: 'center', flexWrap: 'nowrap', gap: 1.25, mb: 2 };
export const CODE_BTN_H = 44;

// Replaces the old single-section print view (ProductMintSection) with one
// tab per identifier format. QR/Security QR keep the existing mint+print
// flow; the other four reuse RegisterIdentifierPanel locked to one source
// type each. Every tab's generated/registered codes are always visible below
// its generate-or-register controls — no show/hide toggle.
const GenerateAndPrintPanel = ({
  selectedProduct,
  setSelectedProduct,
  companyId,
  mintAmount,
  setMintAmount,
  isMinting,
  mintingProgress,
  totalAmount,
  page,
  setPage,
  batchMintHandler,
  qrcodes,
  identifiers,
  onOpenPrint,
  securityQRCodes,
  onGenerateSecurityQR,
  onDeleteQrCode,
  onDeleteSecurityQrCode,
  canGenerate = true,
  codesLoading = false,
}) => {
  const [tab, setTab] = useState('qr');
  useBackTrail(tab, setTab);
  const [securityPrintOpen, setSecurityPrintOpen] = useState(false);
  const [pairOpen, setPairOpen] = useState(false);
  // Security QR codes can't be created yet: Create says so (client 2026-12-06).
  const [securitySoonOpen, setSecuritySoonOpen] = useState(false);
  // QR codes as a list (the Pictures view was removed, client 2026-12-03).
  const qrView = 'list';

  // Same 10-per-display-page / 100-per-backend-batch split ProductMintSection
  // used — the backend serves codes in batches of 100 (parent's page/setPage).
  // qrcodes/identifiers are now { qrcode_id, ... } objects (only for ids that
  // actually still have a QRcode document — see backend qrcodeController),
  // not bare strings keyed by array position, so a deleted item just stops
  // appearing instead of leaving a positional gap.
  // Five a page, so the table fits without scrolling (client 2026-12-03).
  // Codes per page: 5, small laptops 3 (client 2026-12-05).
  // 8 cards a row, as many rows as fit the window (client 2026-12-09).
  const [codesRef, PAGE_SIZE, codeCardH] = useCodesPerPage();
  const BACKEND_SIZE = 100;
  const total = Number(totalAmount) || 0;
  const [displayPage, setDisplayPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Security QR codes are already fully loaded client-side (no backend
  // batching to coordinate) — just paginate the array in place.
  const [securityPage, setSecurityPage] = useState(1);
  const securityTotal = (securityQRCodes || []).length;
  const securityTotalPages = Math.max(1, Math.ceil(securityTotal / PAGE_SIZE));
  const securityPageCodes = (securityQRCodes || []).slice((securityPage - 1) * PAGE_SIZE, securityPage * PAGE_SIZE);
  const securityOffset = (securityPage - 1) * PAGE_SIZE;

  useEffect(() => {
    setDisplayPage(1);
    setSecurityPage(1);
  }, [selectedProduct?._id, totalAmount]);

  const backendPageFor = Math.floor(((displayPage - 1) * PAGE_SIZE) / BACKEND_SIZE) + 1;
  useEffect(() => {
    if (backendPageFor !== page) setPage(backendPageFor);
  }, [backendPageFor, page, setPage]);

  const offsetInBackend = ((displayPage - 1) * PAGE_SIZE) % BACKEND_SIZE;
  const printedCount = Number(selectedProduct?.printed_amount) || 0;
  // A page of 16 can run over the server's batches of 100: each page loads
  // exactly its own codes (and their tags), the batch slice showing meanwhile.
  const [own, setOwn] = useState(null);
  useEffect(() => {
    const id = selectedProduct?._id;
    const from = (displayPage - 1) * PAGE_SIZE + 1;
    const to = Math.min(displayPage * PAGE_SIZE, total);
    setOwn(null);
    if (!id || total === 0 || to < from) return undefined;
    let alive = true;
    Promise.all([getProductQRcodes(id, 0, from, to), getProductIdentifiers(id, 0, from, to)])
      .then(([codes, ids]) => { if (alive && Array.isArray(codes)) setOwn({ codes, ids: Array.isArray(ids) ? ids : [] }); })
      .catch(() => {});
    return () => { alive = false; };
  }, [selectedProduct?._id, displayPage, total, PAGE_SIZE, qrcodes]);
  const pageCodes = own ? own.codes : (qrcodes || []).slice(offsetInBackend, offsetInBackend + PAGE_SIZE);
  const startItem = total === 0 ? 0 : (displayPage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(displayPage * PAGE_SIZE, total);

  // identifiers is the { qrcode_id, identifiers }[] batch for the same
  // backend page qrcodes came from — match by id, not position.
  const identifiersByQrcodeId = useMemo(
    () => new Map([...(identifiers || []), ...((own && own.ids) || [])].map((entry) => [entry.qrcode_id, entry.identifiers])),
    [identifiers, own]
  );

  // Renders one PDF-ready item per Security QR code in the requested
  // 1-indexed position range — securityQRCodes is already sorted ascending
  // by security_qrcode_id (see backend getSecurityQRCodes), so position
  // matches that stable, never-reused sequence the same way a regular QR
  // code's position matches its qrcode_id. Carries the URL as `code` (printed
  // truncated under the image) and the item's `pmc` code (printed below
  // that) so the physical PMC is visible on the printed sheet.
  const securityItemsSource = async (fromN, toN) => {
    const slice = (securityQRCodes || []).slice(Math.max(0, fromN - 1), toN);
    return Promise.all(slice.map(async (item) => {
      const url = `${SECURITY_BASE_URL}/product/${item.encrypted_key}`;
      const img = await qrcode.toDataURL(url, QR_PRINT_OPTIONS).catch(() => null);
      return { img, code: url, pmc: item.pmc_code };
    }));
  };

  const onMarkSecurityPrinted = async (count) => {
    const updated = await printSecurityQRCodes(selectedProduct._id, count);
    if (updated && setSelectedProduct) setSelectedProduct(updated);
    return updated?.security_printed_amount;
  };

  if (!selectedProduct) {
    return (
      <Typography color="text.secondary" sx={{ fontStyle: 'italic', pt: 2 }}>
        Please select a product to generate or register codes.
      </Typography>
    );
  }

  return (
    <Box>
      {/* The code types as tabs in the top bar, as on the other pages
          (client 2026-12-03). */}
      <BarTabs value={tab} onChange={setTab} label="Type of code" tabs={TABS.map((t) => [t.key, t.tab])} />
      {/* No explanation line under the product on any tab (client 2026-12-11). */}
      <Box sx={{ mb: 2, '@media (max-height:800px)': { mb: 0 } }} />

      {tab === 'qr' && (
        <Box sx={CODE_CARD_SX}>
          {canGenerate && (
            <Box sx={CODE_ROW_SX}>
              <TextField
                type="number"
                label="How many?"
                value={mintAmount}
                onChange={(e) => setMintAmount(e.target.value)}
                inputProps={{ min: 1 }}
                sx={{ width: 110 }}
              />
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={batchMintHandler}
                disabled={!mintAmount || mintAmount <= 0 || isMinting}
                sx={{ height: CODE_BTN_H, whiteSpace: 'nowrap' }}
              >
                {isMinting ? 'Creating…' : `Create ${Number(mintAmount) > 0 ? Number(mintAmount) : ''} QR codes`}
              </Button>
              {isMinting && <CircularProgressWithLabel value={mintingProgress} />}
              <Box sx={{ flexGrow: 1 }} />
              {/* Tie RFID / NFC tags to individual items (one tag per QR code). */}
              {/* Pair tags with items: hidden (client 2026-12-10). */}
              {false && <Button variant="outlined" startIcon={<LinkIcon />} onClick={() => setPairOpen(true)} disabled={total === 0} sx={{ height: CODE_BTN_H, whiteSpace: 'nowrap' }}>
                Pair tags with items
              </Button>}
              <Button variant="outlined" startIcon={<PrintIcon />} onClick={onOpenPrint} disabled={total === 0} sx={{ height: CODE_BTN_H, whiteSpace: 'nowrap' }}>
                Print
              </Button>
            </Box>
          )}
          {total === 0 && codesLoading && <Loader label="Loading the codes…" />}
          {total === 0 && !codesLoading && (
            <CodeEmptyState icon={QrCode2Icon} title="No QR codes yet" text="Enter how many you need above and press Create. Each QR code is a unique label for one item." />
          )}
          {total > 0 && (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1.5, mb: 1.5, '@media (max-height:800px)': { mb: 0.75 } }}>
            <Typography variant="body2" color="text.secondary">
              {`${total > PAGE_SIZE ? `Showing ${startItem}–${endItem} of ${total}` : total} QR code${total === 1 ? '' : 's'} · ${Math.min(total, Number(selectedProduct?.printed_amount) || 0)} printed`}
            </Typography>
            {/* No All / Not printed / Printed filter (client 2026-12-04). */}
            {total > PAGE_SIZE && (
              <Pagination
                count={totalPages}
                page={displayPage}
                onChange={(e, p) => setDisplayPage(p)}
                color="primary"
                shape="rounded"
                size="small"
                siblingCount={1}
                boundaryCount={1}
              />
            )}
          </Box>
          )}
          <PairTagsDialog open={pairOpen} onClose={() => setPairOpen(false)} product={selectedProduct} totalItems={total} />
          {qrView === 'list' ? (
            // The same table as the GS1 Digital Link tab: the link and its
            // QR picture with "Item #n" under it, then No. / PMC,
            // Printed, and Copy / Download / Remove.
            <CodeTable
              listRef={codesRef}
              fit={codeCardH}
              codeLabel="QR code"
              numberLabel="No. / PMC"
              copyNoun="link"
              rows={pageCodes.map((item) => {
                const tags = identifiersByQrcodeId.get(item.qrcode_id) || [];
                const passportId = item.pmc_code || tags.find((x) => x.type === 'PMC Code')?.serial || '';
                const otherTags = tags.filter((x) => x.type !== 'PMC Code').map((x) => `${x.type}: ${x.serial}`).filter(Boolean);
                return {
                  key: item.qrcode_id,
                  thumb: <QrThumb data={item.url} />,
                  code: item.url,
                  sub: [`Item #${item.qrcode_id}`, ...otherTags].join(' · '),
                  number: [`#${item.qrcode_id}`, passportId].filter(Boolean).join(' · '),
                  pmc: passportId,
                  previewQr: item.url,
                  printed: Number(item.qrcode_id) <= printedCount,
                  downloadQr: item.url,
                  downloadName: `qr-code-${item.qrcode_id}.png`,
                  onDelete: onDeleteQrCode ? () => onDeleteQrCode(item.qrcode_id) : undefined,
                };
              })}
            />
          ) : (
          <Box sx={GRID_SX}>
            {pageCodes.map((item) => (
              <QRCode
                key={item.qrcode_id}
                data={item.url}
                identifer={identifiersByQrcodeId.get(item.qrcode_id) || []}
                onDelete={onDeleteQrCode ? () => onDeleteQrCode(item.qrcode_id) : undefined}
              />
            ))}
          </Box>
          )}
        </Box>
      )}

      {tab === 'securityQr' && (
        <Box sx={CODE_CARD_SX}>
          {canGenerate && (
            <Box sx={CODE_ROW_SX}>
              <TextField
                type="number"
                label="How many?"
                value={mintAmount}
                onChange={(e) => setMintAmount(e.target.value)}
                inputProps={{ min: 1 }}
                sx={{ width: 110 }}
              />
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setSecuritySoonOpen(true)}
                disabled={!mintAmount || mintAmount <= 0 || isMinting}
                sx={{ height: CODE_BTN_H, whiteSpace: 'nowrap' }}
              >
                {isMinting ? 'Creating…' : `Create ${Number(mintAmount) > 0 ? Number(mintAmount) : ''} Security QR codes`}
              </Button>
              {isMinting && <CircularProgressWithLabel value={mintingProgress} />}
              <Box sx={{ flexGrow: 1 }} />
              <Button
                variant="outlined"
                startIcon={<PrintIcon />}
                onClick={() => setSecurityPrintOpen(true)}
                disabled={securityTotal === 0}
                sx={{ height: CODE_BTN_H, whiteSpace: 'nowrap' }}
              >
                Print
              </Button>
            </Box>
          )}
          {securityTotal > 0 ? (
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1.5, mb: 1.5, '@media (max-height:800px)': { mb: 0.75 } }}>
                <Typography variant="body2" color="text.secondary">
                  {securityTotal > PAGE_SIZE ? `Showing ${securityOffset + 1}–${Math.min(securityOffset + PAGE_SIZE, securityTotal)} of ${securityTotal} Security QR codes` : `${securityTotal} Security QR code${securityTotal === 1 ? '' : 's'}`}
                </Typography>
                {securityTotal > PAGE_SIZE && (
                  <Pagination
                    count={securityTotalPages}
                    page={securityPage}
                    onChange={(e, p) => setSecurityPage(p)}
                    color="primary"
                    shape="rounded"
                    size="small"
                    siblingCount={1}
                    boundaryCount={1}
                  />
                )}
              </Box>
              {/* The same table as QR codes. */}
              <CodeTable
                listRef={codesRef}
              fit={codeCardH}
                codeLabel="Security QR code"
                copyNoun="link"
                rows={securityPageCodes.map((item) => {
                  const url = `${SECURITY_BASE_URL}/product/${item.encrypted_key}`;
                  return {
                    key: item.security_qrcode_id,
                    thumb: <QrThumb data={url} />,
                    code: url,
                    sub: '',
                    number: [`#${item.security_qrcode_id}`, item.pmc_code].filter(Boolean).join(' · '),
                    pmc: item.pmc_code || '',
                    previewQr: url,
                    printed: Number(item.security_qrcode_id) <= Number(selectedProduct?.security_printed_amount || 0),
                    downloadQr: url,
                    downloadName: `security-qr-${item.security_qrcode_id}.png`,
                    onDelete: onDeleteSecurityQrCode ? () => onDeleteSecurityQrCode(item.security_qrcode_id) : undefined,
                  };
                })}
              />
            </Box>
          ) : codesLoading ? (
            <Loader label="Loading the codes…" />
          ) : (
            <CodeEmptyState icon={VerifiedUserIcon} title="No Security QR codes yet" text="Enter how many you need above and press Create. Each one carries a check that shows whether a scan is genuine." />
          )}
          <MessageDialog
            open={securitySoonOpen}
            onClose={() => setSecuritySoonOpen(false)}
            icon={VerifiedUserIcon}
            title="Security QR codes are coming soon"
            message="We are finishing this feature. Until then, please use QR codes for this product — they already open its passport. We will let you know as soon as Security QR codes are ready."
          />
          <PrintDialog
            open={securityPrintOpen}
            setOpen={setSecurityPrintOpen}
            title="Print Security QR codes"
            subtitle={selectedProduct?.name}
            totalAmount={securityTotal}
            printedAmount={selectedProduct?.security_printed_amount || 0}
            itemsSource={securityItemsSource}
            onMarkPrinted={onMarkSecurityPrinted}
            fileNamePrefix={`${selectedProduct?.name || 'product'}-security-qr`}
          />
        </Box>
      )}

      {tab === 'rfid' && (
        <RegisterIdentifierPanel
          productId={selectedProduct._id}
          companyId={companyId}
          lockedSourceType="rfid"
          product={selectedProduct}
          onProductChange={setSelectedProduct}
          enableCsvImport
          readOnly={!canGenerate}
        />
      )}
      {tab === 'nfc' && (
        <RegisterIdentifierPanel
          productId={selectedProduct._id}
          companyId={companyId}
          lockedSourceType="nfc"
          product={selectedProduct}
          onProductChange={setSelectedProduct}
          enableCsvImport
          readOnly={!canGenerate}
        />
      )}
      {tab === 'gs1dl' && (
        <RegisterIdentifierPanel
          productId={selectedProduct._id}
          companyId={companyId}
          lockedSourceType="gs1dl"
          product={selectedProduct}
          onProductChange={setSelectedProduct}
          enableCsvImport
          readOnly={!canGenerate}
        />
      )}
      {tab === 'barcode' && (
        <RegisterIdentifierPanel
          productId={selectedProduct._id}
          companyId={companyId}
          lockedSourceType="barcode"
          product={selectedProduct}
          onProductChange={setSelectedProduct}
          enableCsvImport
          readOnly={!canGenerate}
        />
      )}
    </Box>
  );
};

export default GenerateAndPrintPanel;
