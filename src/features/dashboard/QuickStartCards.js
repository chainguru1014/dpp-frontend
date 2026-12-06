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
import PeopleIcon from '@mui/icons-material/People';
import FactCheckIcon from '@mui/icons-material/FactCheck';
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
        justifyContent: 'center',
        textAlign: 'left',
        gap: 0.75,
        px: 2,
        py: 1.25,
        // Small laptops: the title alone, a shorter card (client 2026-12-05).
        '@media (max-width:1366px)': { py: 1.25 },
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
        {/* Small laptops (1366 wide and less): no icon, a smaller title (client 2026-12-05). */}
        <Box sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: 2.5, bgcolor: 'rgba(47,128,200,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', '@media (max-width:1366px)': { display: 'none' } }}>
          <Icon sx={{ fontSize: 26, color: 'primary.main' }} />
        </Box>
        <Box sx={{ minWidth: 0, flex: 1, '@media (max-width:1366px)': { ml: '10px' } }}>
          {/* A little bigger and weight 400, always one line (client 2026-12-06). */}
          <Typography variant="h6" component="span" noWrap title={title} sx={{ display: 'block', lineHeight: 1.25, fontSize: 18, fontWeight: 400, '@media (max-width:1366px)': { fontSize: 17 } }}>{title}</Typography>
          <Typography variant="body2" color="text.secondary" component="span" noWrap={!wrap} sx={{ display: 'block', fontSize: 13.5, '@media (max-width:1366px)': { display: 'none' } }}>{text}</Typography>
        </Box>
        {/* The › alone, no round background (client 2026-12-04). */}
        <Box className="qs-go" sx={{ width: 36, height: 36, '@media (max-width:1366px)': { width: 30, height: 30 }, flexShrink: 0, color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'transform 120ms' }}>
          <ChevronRightIcon sx={{ fontSize: 30 }} />
        </Box>
      </Box>
    </ButtonBase>
  );
}

// One choice in a dialog (client 2026-12-03, redesigned): a row in one
// grouped list, as Apple's settings - the icon in a tinted square, the name
// and one line on what it does, and a chevron that says it opens.
function ChoiceRow({ icon: Icon, title, text, onClick, first }) {
  return (
    <ButtonBase
      onClick={onClick}
      focusRipple
      sx={{
        display: 'flex', alignItems: 'center', gap: 2, width: '100%', textAlign: 'left',
        px: 2, py: 1.75, bgcolor: '#fff',
        borderTop: first ? 0 : '1px solid', borderColor: 'divider',
        transition: 'background-color 120ms',
        '&:hover': { bgcolor: 'rgba(47,128,200,0.06)' },
        '&:hover .qs-row-go': { transform: 'translateX(3px)', color: 'primary.main' },
        '&:focus-visible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: -3 },
      }}
    >
      <Box sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: 2.5, bgcolor: 'rgba(47,128,200,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon sx={{ fontSize: 26, color: 'primary.main' }} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography component="span" sx={{ display: 'block', fontSize: 17, lineHeight: 1.3, color: '#16324a' }}>{title}</Typography>
        <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block', fontSize: 14, lineHeight: 1.4, mt: 0.25 }}>{text}</Typography>
      </Box>
      <ChevronRightIcon className="qs-row-go" sx={{ fontSize: 26, color: 'text.secondary', flexShrink: 0, transition: 'transform 120ms, color 120ms' }} />
    </ButtonBase>
  );
}

// A dialog with its choices as one grouped list under a short line on what
// to pick (client 2026-12-03: the side-by-side cards left large empty boxes).
function ChoiceDialog({ open, title, subtitle, options, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 4, bgcolor: '#f5f7fa' } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1, pr: 1.5, pb: 0.5 }}>
        <Box>
          <Typography component="span" sx={{ display: 'block', fontSize: 21, lineHeight: 1.3, color: '#16324a' }}>{title}</Typography>
          {!!subtitle && <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block', fontSize: 14, mt: 0.25 }}>{subtitle}</Typography>}
        </Box>
        <IconButton onClick={onClose} aria-label="Close" sx={{ color: 'text.secondary', bgcolor: 'rgba(0,0,0,0.05)', '&:hover': { bgcolor: 'rgba(0,0,0,0.09)' } }} size="small"><CloseIcon fontSize="small" /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ pt: '12px !important', pb: 2.5 }}>
        <Box sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider', bgcolor: '#fff' }}>
          {options.map((o, i) => (
            <ChoiceRow key={o.title} {...o} first={i === 0} onClick={() => { onClose(); o.onClick(); }} />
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
  // Super admin: Manage consumers in place of employees (client 2026-12-04).
  onManageConsumers,
  // Working employees: a Work records card of its own (client 2026-12-04).
  onWorkRecords,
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
    onManageConsumers
      ? { icon: PeopleIcon, title: 'Manage consumers', text: 'See the people who use the app and their activity.', onClick: onManageConsumers }
      : onManageStaff && { icon: BadgeIcon, title: 'Manage employees', text: platform ? 'Choose a company to see its employees and their sign-ins.' : 'Add employees and see their sign-ins.', onClick: onManageStaff },
    onManageWorkerSteps && { icon: FormatListNumberedIcon, title: 'Manage workflows', text: 'The steps your employees choose from in the app.', onClick: onManageWorkerSteps },
  ].filter(Boolean);

  // One option: no need to ask. Several: ask.
  const openOrGo = (name, options) => () => (options.length === 1 ? options[0].onClick() : setDialog(name));
  const titleOf = (options, both) => (options.length > 1 ? both : options[0].title);
  // Says what is managed (client 2026-12-04, was "Manage organization").
  const orgTitle = onManageConsumers ? 'Companies and consumers' : platform ? 'Companies and teams' : 'Team and workflows';

  const cards = [
    productOptions.length > 0 && {
      icon: Inventory2Icon,
      title: titleOf(productOptions, 'Add and manage products'),
      text: platform ? 'Every company’s products and their passports' : 'Your products and their passports',
      onClick: openOrGo('products', productOptions),
    },
    codeOptions.length > 0 && {
      icon: QrCode2Icon,
      // Clearer names (client 2026-12-04).
      title: titleOf(codeOptions, 'Product codes and traceability'),
      text: 'Create product codes and trace each product’s journey',
      onClick: openOrGo('codes', codeOptions),
    },
    organizationOptions.length > 0 && {
      icon: GroupsIcon,
      title: orgTitle,
      text: onManageConsumers ? 'Company accounts and the consumers who use the app' : platform ? 'Companies, their employees and workflows' : 'Your employees and their capture workflows',
      onClick: openOrGo('organization', organizationOptions),
    },
    onWorkRecords && {
      icon: FactCheckIcon,
      title: 'Work records',
      text: 'Your captures, record by record',
      onClick: onWorkRecords,
    },
  ].filter(Boolean);

  if (!cards.length) return null;

  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: `repeat(${cards.length}, 1fr)` } }}>
        {cards.map((c) => <BigCard key={c.title} {...c} wrap />)}
      </Box>
      <ChoiceDialog open={dialog === 'products'} title="Add and manage products" subtitle="What would you like to do?" options={productOptions} onClose={close} />
      <ChoiceDialog open={dialog === 'codes'} title="Product codes and traceability" subtitle="What would you like to do?" options={codeOptions} onClose={close} />
      <ChoiceDialog open={dialog === 'organization'} title={orgTitle} subtitle="What would you like to manage?" options={organizationOptions} onClose={close} />
    </Box>
  );
}
