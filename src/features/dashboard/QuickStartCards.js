import React, { useState } from 'react';
import { Box, ButtonBase, Dialog, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import AddBoxIcon from '@mui/icons-material/AddBox';
import ListAltIcon from '@mui/icons-material/ListAlt';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import GroupsIcon from '@mui/icons-material/Groups';
import BusinessIcon from '@mui/icons-material/Business';
import BadgeIcon from '@mui/icons-material/Badge';
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered';
import InsightsIcon from '@mui/icons-material/Insights';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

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
        border: '1.5px solid',
        borderColor: 'rgba(47,128,200,0.35)',
        borderRadius: 3,
        boxShadow: 1,
        cursor: 'pointer',
        transition: 'box-shadow 120ms, border-color 120ms, transform 120ms',
        '&:hover': { boxShadow: 4, borderColor: 'primary.main', transform: 'translateY(-2px)' },
        '&:hover .qs-go': { transform: 'translateX(3px)' },
        '&:focus-visible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      {/* The icon on the left; the title and the help line on its right. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%', minWidth: 0 }}>
        <Box sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: 2.5, bgcolor: 'rgba(47,128,200,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon sx={{ fontSize: 26, color: 'primary.main' }} />
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="h6" component="span" noWrap={!wrap} sx={{ display: 'block', lineHeight: 1.25, fontSize: 17 }}>{title}</Typography>
          <Typography variant="body2" color="text.secondary" component="span" noWrap={!wrap} sx={{ display: 'block', fontSize: 13.5 }}>{text}</Typography>
        </Box>
        {/* A round › in the theme colour: plainly something to click
            (client 2026-12-02). */}
        <Box className="qs-go" sx={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', bgcolor: 'primary.main', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'transform 120ms' }}>
          <ChevronRightIcon sx={{ fontSize: 26 }} />
        </Box>
      </Box>
    </ButtonBase>
  );
}

// One choice in a dialog: upright, the icon in a round on top, the name,
// then one line on what it does, all centred.
function ChoiceCard({ icon: Icon, title, text, onClick }) {
  return (
    <ButtonBase
      onClick={onClick}
      focusRipple
      sx={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', textAlign: 'center',
        gap: 1, px: 2.5, py: 3, width: '100%', height: '100%',
        bgcolor: '#fff', border: '1px solid', borderColor: 'divider', borderRadius: 3,
        transition: 'box-shadow 120ms, border-color 120ms, transform 120ms',
        '&:hover': { boxShadow: 4, borderColor: 'primary.main', transform: 'translateY(-2px)' },
        '&:focus-visible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      <Box sx={{ width: 64, height: 64, borderRadius: '50%', bgcolor: 'rgba(47,128,200,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 0.5 }}>
        <Icon sx={{ fontSize: 32, color: 'primary.main' }} />
      </Box>
      <Typography component="span" sx={{ fontSize: 18, lineHeight: 1.3, color: '#16324a' }}>{title}</Typography>
      <Typography component="span" variant="body2" color="text.secondary" sx={{ fontSize: 14, lineHeight: 1.45 }}>{text}</Typography>
    </ButtonBase>
  );
}

// A dialog with its choices side by side (client 2026-12-02), one under
// another only on a narrow screen.
function ChoiceDialog({ open, title, options, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth={options.length > 2 ? 'md' : 'sm'} PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        {title}
        <IconButton onClick={onClose} aria-label="Close" sx={{ color: 'inherit' }}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: `repeat(${options.length}, 1fr)` }, pt: 0.5, pb: 1 }}>
          {options.map((o) => (
            <ChoiceCard key={o.title} {...o} onClick={() => { onClose(); o.onClick(); }} />
          ))}
        </Box>
      </DialogContent>
    </Dialog>
  );
}

// The dashboard's starting points: up to four large cards in one row, one per
// job a brand comes here to do. A card either goes straight to its page or,
// when there is a choice to make, asks with a small dialog first. Cards and
// choices a role cannot use are left out.
export default function QuickStartCards({
  // The platform admin sees every company: the wording says so.
  platform = false, onManageCompanies,
  onAddProduct, onManageProducts, onGenerateCodes, onManageStaff, onManageWorkerSteps, onAnalyzeProduct,
}) {
  const [dialog, setDialog] = useState('');
  const close = () => setDialog('');

  // Three cards (client 2026-12-02): products; codes and analysis;
  // organization. Each opens a short choice when it holds more than one job.
  const productOptions = [
    onAddProduct && { icon: AddBoxIcon, title: 'Add a product', text: 'Enter a new product’s details and photos.', onClick: onAddProduct },
    onManageProducts && (onAddProduct
      ? { icon: ListAltIcon, title: 'Manage products', text: 'View, edit or remove your products and their passports.', onClick: onManageProducts }
      : { icon: ListAltIcon, title: 'View products', text: 'Your company’s products and their passports.', onClick: onManageProducts }),
  ].filter(Boolean);
  const codeOptions = [
    onGenerateCodes && { icon: QrCode2Icon, title: 'Generate codes', text: 'Create and print QR codes, barcodes and RFID tags for a product.', onClick: onGenerateCodes },
    // To the Product Journey page, which asks which product.
    onAnalyzeProduct && { icon: InsightsIcon, title: 'Analyze a product', text: 'Choose a product and follow its journey and scans.', onClick: () => onAnalyzeProduct(null) },
  ].filter(Boolean);
  const organizationOptions = [
    onManageCompanies && { icon: BusinessIcon, title: 'Manage companies', text: 'Add a company or update its details.', onClick: onManageCompanies },
    onManageStaff && { icon: BadgeIcon, title: 'Manage employees', text: platform ? 'Choose a company to see its employees and their sign-ins.' : 'Add employees and see their sign-ins.', onClick: onManageStaff },
    onManageWorkerSteps && { icon: FormatListNumberedIcon, title: 'Manage workflows', text: 'The steps your employees choose from in the app.', onClick: onManageWorkerSteps },
  ].filter(Boolean);

  // One option: no need to ask. Several: ask.
  const openOrGo = (name, options) => () => (options.length === 1 ? options[0].onClick() : setDialog(name));
  const titleOf = (options, both) => (options.length > 1 ? both : options[0].title);

  const cards = [
    productOptions.length > 0 && {
      icon: Inventory2Icon,
      title: titleOf(productOptions, 'Add and manage products'),
      text: platform ? 'Every company’s products and their passports' : 'Your products and their passports',
      onClick: openOrGo('products', productOptions),
    },
    codeOptions.length > 0 && {
      icon: QrCode2Icon,
      title: titleOf(codeOptions, 'Generate codes and analyze products'),
      text: 'Item codes, and each product’s journey',
      onClick: openOrGo('codes', codeOptions),
    },
    organizationOptions.length > 0 && {
      icon: GroupsIcon,
      title: 'Manage organization',
      text: platform ? 'Companies, their employees and workflows' : 'Your employees and workflows',
      onClick: openOrGo('organization', organizationOptions),
    },
  ].filter(Boolean);

  if (!cards.length) return null;

  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: `repeat(${cards.length}, 1fr)` } }}>
        {cards.map((c) => <BigCard key={c.title} {...c} wrap />)}
      </Box>
      <ChoiceDialog open={dialog === 'products'} title="Add and manage products" options={productOptions} onClose={close} />
      <ChoiceDialog open={dialog === 'codes'} title="Generate codes and analyze products" options={codeOptions} onClose={close} />
      <ChoiceDialog open={dialog === 'organization'} title="Manage organization" options={organizationOptions} onClose={close} />
    </Box>
  );
}
