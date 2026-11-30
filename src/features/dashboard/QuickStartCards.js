import React, { useMemo, useState } from 'react';
import { Box, ButtonBase, Dialog, DialogContent, DialogTitle, IconButton, InputAdornment, Pagination, TextField, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import AddBoxIcon from '@mui/icons-material/AddBox';
import ListAltIcon from '@mui/icons-material/ListAlt';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import GroupsIcon from '@mui/icons-material/Groups';
import BusinessIcon from '@mui/icons-material/Business';
import BadgeIcon from '@mui/icons-material/Badge';
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered';
import InsightsIcon from '@mui/icons-material/Insights';
import { getFileUrl } from '../../helper';

// One large, plainly labelled card: an icon, what it does, one line of help.
function BigCard({ icon: Icon, title, text, onClick, wrap = false }) {
  return (
    <ButtonBase
      onClick={onClick}
      focusRipple
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        textAlign: 'left',
        gap: 0.75,
        px: 2,
        py: 1.25,
        minHeight: 0,
        width: '100%',
        bgcolor: '#fff',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        boxShadow: 1,
        transition: 'box-shadow 120ms, border-color 120ms, transform 120ms',
        '&:hover': { boxShadow: 4, borderColor: 'primary.main', transform: 'translateY(-2px)' },
        '&:focus-visible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      {/* The icon on the left; the title and the help line on its right. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%', minWidth: 0 }}>
        <Box sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: 2.5, bgcolor: 'rgba(47,128,200,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon sx={{ fontSize: 26, color: 'primary.main' }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" component="span" noWrap={!wrap} sx={{ display: 'block', lineHeight: 1.25, fontSize: 17 }}>{title}</Typography>
          <Typography variant="body2" color="text.secondary" component="span" noWrap={!wrap} sx={{ display: 'block', fontSize: 13.5 }}>{text}</Typography>
        </Box>
      </Box>
    </ButtonBase>
  );
}

// A dialog that offers a couple of BigCards to choose between.
function ChoiceDialog({ open, title, options, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        {title}
        <IconButton onClick={onClose} aria-label="Close" sx={{ color: 'inherit' }}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        {/* One under another (client 2026-11-30: side by side they were cut off). */}
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: '1fr', pt: 0.5, pb: 1 }}>
          {options.map((o) => (
            <BigCard key={o.title} {...o} wrap onClick={() => { onClose(); o.onClick(); }} />
          ))}
        </Box>
      </DialogContent>
    </Dialog>
  );
}

const PER_BRAND = 2;

// Pick one product from the account's list (with a search box once the list is long).
function ProductPickerDialog({ open, products, onClose, onPick }) {
  const [filter, setFilter] = useState('');
  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => [p.name, p.model, p.brandInfo?.name, p.skuStyleNumber].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [products, filter]);
  const [pageOf, setPageOf] = useState({});
  const groups = useMemo(() => {
    const m = new Map();
    shown.forEach((p) => {
      const name = String(p.brandInfo?.name || p.company_id?.name || 'Other').trim();
      if (!m.has(name)) m.set(name, { name, logo: p.brandInfo?.logoUrl || '', items: [] });
      m.get(name).items.push(p);
    });
    return [...m.values()].sort((x, y) => x.name.localeCompare(y.name));
  }, [shown]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        Which product do you want to analyze?
        <IconButton onClick={onClose} aria-label="Close" sx={{ color: 'inherit' }}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        {products.length > 6 && (
          <TextField
            fullWidth
            autoFocus
            placeholder="Search by product or company"
            inputProps={{ 'aria-label': 'Search products' }}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            sx={{ mb: 1.5 }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }}
          />
        )}
        {products.length === 0 && <Typography color="text.secondary">You have no products yet. Add a product first.</Typography>}
        {products.length > 0 && shown.length === 0 && <Typography color="text.secondary">No products match your search.</Typography>}
        {/* By company brand, two products a page each (client 2026-11-30). */}
        {groups.map((g) => {
          const pages = Math.max(1, Math.ceil(g.items.length / PER_BRAND));
          const page = Math.min(pageOf[g.name] || 1, pages);
          return (
            <Box key={g.name} sx={{ mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1 }}>
                <Box sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: '#fff', border: '1px solid #dfe5ec', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  {g.logo ? <Box component="img" alt="" src={getFileUrl(g.logo)} sx={{ width: '84%', height: '84%', objectFit: 'contain' }} /> : <Typography sx={{ fontSize: 15, color: '#16324a' }}>{g.name.charAt(0)}</Typography>}
                </Box>
                <Typography sx={{ fontSize: 17, color: '#16324a' }}>{g.name}</Typography>
                <Typography variant="body2" color="text.secondary">{`${g.items.length} ${g.items.length === 1 ? 'product' : 'products'}`}</Typography>
                <Box sx={{ flex: 1, height: '1px', bgcolor: '#e3e8ef', ml: 1 }} />
                {pages > 1 && <Pagination size="small" count={pages} page={page} onChange={(e, v) => setPageOf((m) => ({ ...m, [g.name]: v }))} color="primary" shape="rounded" siblingCount={0} />}
              </Box>
              <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' } }}>
                {g.items.slice((page - 1) * PER_BRAND, page * PER_BRAND).map((p) => {
                  const thumb = Array.isArray(p.images) ? p.images[0] : null;
                  return (
                    <ButtonBase
                      key={p._id}
                      onClick={() => { onClose(); onPick(p); }}
                      sx={{
                        display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 1.5, p: 1.25, textAlign: 'left', width: '100%',
                        border: '1px solid', borderColor: 'divider', borderRadius: 2,
                        '&:hover': { borderColor: 'primary.main', bgcolor: 'rgba(47,128,200,0.06)' },
                      }}
                    >
                      <Box component="img" alt="" src={thumb ? getFileUrl(thumb) : undefined} sx={{ width: 56, height: 56, borderRadius: 1.5, objectFit: 'cover', bgcolor: '#eef1f6', flexShrink: 0, visibility: thumb ? 'visible' : 'hidden' }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap sx={{ fontWeight: 400 }}>{p.name || 'Untitled product'}</Typography>
                        <Typography noWrap variant="body2" color="text.secondary">{p.model || p.productType || ''}</Typography>
                      </Box>
                    </ButtonBase>
                  );
                })}
              </Box>
            </Box>
          );
        })}
      </DialogContent>
    </Dialog>
  );
}

// The dashboard's starting points: up to four large cards in one row, one per
// job a brand comes here to do. A card either goes straight to its page or,
// when there is a choice to make, asks with a small dialog first. Cards and
// choices a role cannot use are left out.
export default function QuickStartCards({
  products = [],
  // The platform admin sees every company: the wording says so.
  platform = false, onManageCompanies,
  onAddProduct, onManageProducts, onGenerateCodes, onManageStaff, onManageWorkerSteps, onAnalyzeProduct,
}) {
  const [dialog, setDialog] = useState('');
  const close = () => setDialog('');

  const productOptions = [
    onAddProduct && { icon: AddBoxIcon, title: 'Add a product', text: 'Enter a new product’s details and photos.', onClick: onAddProduct },
    onManageProducts && (onAddProduct
      ? { icon: ListAltIcon, title: 'Manage products', text: 'See, edit or remove the products you have.', onClick: onManageProducts }
      : { icon: ListAltIcon, title: 'See products', text: 'Your company’s products and their passports.', onClick: onManageProducts }),
    // Codes are made for a product: here with the products (client 2026-11-30).
    onGenerateCodes && { icon: QrCode2Icon, title: 'Generate codes', text: 'Create and print QR codes, barcodes and RFID tags for a product.', onClick: onGenerateCodes },
  ].filter(Boolean);
  const organizationOptions = [
    onManageCompanies && { icon: BusinessIcon, title: 'Manage companies', text: 'Add a company or change its details.', onClick: onManageCompanies },
    onManageStaff && { icon: BadgeIcon, title: 'Manage employees', text: platform ? 'Choose a company to see its employees and who has signed in.' : 'Add people and see who has signed in.', onClick: onManageStaff },
    onManageWorkerSteps && { icon: FormatListNumberedIcon, title: 'Manage workflows', text: 'The steps your employees choose from in the app.', onClick: onManageWorkerSteps },
  ].filter(Boolean);

  // One option: no need to ask. Several: ask.
  const openOrGo = (name, options) => () => (options.length === 1 ? options[0].onClick() : setDialog(name));

  const cards = [
    productOptions.length > 0 && {
      icon: Inventory2Icon,
      title: productOptions.length > 1 ? 'Add / Manage products' : productOptions[0].title,
      text: platform ? 'All products and their passports' : 'Your products and their passports',
      onClick: openOrGo('products', productOptions),
    },
    productOptions.length === 0 && onGenerateCodes && {
      icon: QrCode2Icon,
      title: 'Generate / Print codes',
      text: 'Create and print item codes',
      onClick: onGenerateCodes,
    },
    organizationOptions.length > 0 && {
      icon: GroupsIcon,
      title: 'Manage organization',
      text: platform ? 'Companies, their workflows and employees' : 'Your employees and workflows',
      onClick: openOrGo('organization', organizationOptions),
    },
    onAnalyzeProduct && {
      icon: InsightsIcon,
      title: 'Analyze products',
      text: 'Follow a product’s journey',
      // One product: nothing to choose, go straight to its journey.
      onClick: () => (products.length === 1 ? onAnalyzeProduct(products[0]) : setDialog('analyze')),
    },
  ].filter(Boolean);

  if (!cards.length) return null;

  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: `repeat(${cards.length}, 1fr)` } }}>
        {cards.map((c) => <BigCard key={c.title} {...c} />)}
      </Box>
      <ChoiceDialog open={dialog === 'products'} title="Products" options={productOptions} onClose={close} />
      <ChoiceDialog open={dialog === 'organization'} title="Organization" options={organizationOptions} onClose={close} />
      <ProductPickerDialog open={dialog === 'analyze'} products={products} onClose={close} onPick={onAnalyzeProduct || (() => {})} />
    </Box>
  );
}
