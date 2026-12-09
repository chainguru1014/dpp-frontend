import React, { useEffect, useRef } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, IconButton, Typography, useMediaQuery } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AppDraftPhone from './AppDraftPhone';
import { usePreviewFrame, usePreviewPages } from './previewPages';
import PreviewPageTabs, { previewNote } from './PreviewPageTabs';

// Preview: the consumer app's own pages for this product in a phone, with
// the page tabs (Product, Summary, Details) beside it, Edit product and
// Done. A product not saved yet shows the draft passport.
// 2026-12-09 (client): the tabs follow the page on the phone, pages switch
// without reloading the app, and the dialog stays loaded in the background
// (keepMounted) so it opens at once. A header with the product, the phone
// and its page on the left, the tabs and what the page shows on the right,
// the buttons along the foot.
// Same props as before (open, setOpen, onClose, productInfo, onEdit).
export default function ProductPreviewDialog({ open, setOpen, onClose, productInfo, onEdit }) {
  const pages = usePreviewPages();
  const preview = usePreviewFrame('product');
  const small = useMediaQuery('(max-width:760px)');
  const short = useMediaQuery('(max-height:800px)');
  const productId = productInfo?._id || productInfo?.id;
  const qrcodeId = productInfo?.token_id ?? productInfo?.qrcodeId;
  const name = productInfo?.name || 'this product';
  // Opening (again): start on the first page.
  const wasOpen = useRef(false);
  const { go } = preview;
  useEffect(() => {
    if (open && !wasOpen.current) go('product');
    wasOpen.current = !!open;
  }, [open, go]);
  const close = () => { if (setOpen) setOpen(false); if (onClose) onClose(); };
  const phoneW = short ? 260 : 300;
  const page = pages.find((p) => p.key === preview.view);
  const sectionLabel = page?.sections?.find((s) => s.key === preview.section)?.label;
  // Nothing to load until there is a product.
  if (!productInfo) return null;
  return (
    <Dialog open={!!open} onClose={close} keepMounted maxWidth="md" fullWidth
      PaperProps={{ sx: { borderRadius: '24px', bgcolor: '#f4f6f9', maxWidth: 820 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, px: 3, pt: 2.25, pb: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h2" sx={{ fontSize: 22, fontWeight: 300, color: '#1c1c1e', lineHeight: 1.25 }}>Preview</Typography>
          <Typography noWrap sx={{ fontSize: 15, color: '#5f6b78' }}>{name}</Typography>
        </Box>
        <IconButton onClick={close} aria-label="Close the preview" sx={{ bgcolor: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', '&:hover': { bgcolor: '#fff' } }}>
          <CloseIcon />
        </IconButton>
      </Box>
      <DialogContent sx={{ px: 3, py: 1, display: 'flex', flexDirection: small ? 'column' : 'row', gap: 3, alignItems: small ? 'center' : 'flex-start' }}>
        <AppDraftPhone product={productInfo} productId={productId} qrcodeId={qrcodeId} preview={preview} width={phoneW} />
        <Box sx={{ flex: 1, minWidth: 0, width: small ? '100%' : 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {productId && <PreviewPageTabs pages={pages} view={preview.view} onView={(v) => preview.go(v)} />}
          <Box sx={{ bgcolor: '#fff', borderRadius: '24px', p: 2.5 }}>
            <Typography sx={{ fontSize: 18, fontWeight: 300, color: '#16324a', mb: 0.75 }}>
              {[page?.label || 'Product', sectionLabel].filter(Boolean).join(' · ')}
            </Typography>
            <Typography sx={{ fontSize: 15, color: '#5f6b78', lineHeight: 1.5 }}>
              {productId
                ? previewNote(pages, preview.view, preview.section)
                : `This is the passport consumers will see for ${name}. Save the product to try it in the app.`}
            </Typography>
            {productId && (
              <Typography sx={{ fontSize: 14, color: '#7b8591', lineHeight: 1.5, mt: 1.5 }}>
                The phone works as on a real phone: tap and scroll in it. The tabs above follow the page it shows.
              </Typography>
            )}
          </Box>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pt: 1.5, pb: 2.5 }}>
        {onEdit && <Button variant="outlined" onClick={() => { close(); onEdit(); }}>Edit product</Button>}
        <Button variant="contained" onClick={close} sx={{ px: 4 }}>Done</Button>
      </DialogActions>
    </Dialog>
  );
}
