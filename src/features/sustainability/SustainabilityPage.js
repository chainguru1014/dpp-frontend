import React, { useEffect, useMemo, useRef, useState } from 'react';
import ProductBar from '../../components/ProductBar';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ProductChooser from '../../components/ProductChooser';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  IconButton,
  LinearProgress,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import useSmallLaptop from '../../hooks/useSmallLaptop';
import EcoIcon from '@mui/icons-material/Spa';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import BalanceIcon from '@mui/icons-material/Balance';
import Co2Icon from '@mui/icons-material/Co2';
import PublicIcon from '@mui/icons-material/Public';
import VerifiedIcon from '@mui/icons-material/Verified';
import RecyclingIcon from '@mui/icons-material/Recycling';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import FactoryIcon from '@mui/icons-material/Factory';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import CheckroomIcon from '@mui/icons-material/Checkroom';
import GrassIcon from '@mui/icons-material/Grass';
import GroupsIcon from '@mui/icons-material/Groups';
import GavelIcon from '@mui/icons-material/Gavel';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import EditIcon from '@mui/icons-material/Edit';
import PageHeader from '../../components/PageHeader';
import { passportCompleteness } from '../../utils/passportCompleteness';
import Loader from '../../components/Loader';
import { getFileUrl } from '../../helper';
import lcaImage from '../../assets/LCA.png';
import esgImage from '../../assets/ESG.png';
import { pageProductChoice, rememberPageProduct } from '../../utils/selectionMemory';

const LCA_LEARN_MORE_URL =
  'https://www.greenstory.io/blogs/how-leo-workwear-uses-verified-data-to-showcase-sustainability-with-green-story';

// CO2 values are typed as free text on the product form ("25 kg",
// "0.2 t", "18.6 kg CO2e"). Read them as kilograms where possible.
const parseKg = (value) => {
  const text = String(value || '').replace(/,/g, '').toLowerCase();
  const m = text.match(/(-?\d+(?:\.\d+)?)\s*(kg|g|t|tonnes?|tons?)?/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n)) return null;
  const unit = m[2] || 'kg';
  if (unit === 'g') return n / 1000;
  if (unit.startsWith('t')) return n * 1000;
  return n;
};
const formatKg = (kg) => (kg == null ? '—' : `${kg >= 100 ? Math.round(kg) : Math.round(kg * 10) / 10} kg CO₂e`);

const DISPOSAL_LINKS = [
  { key: 'repairUrl', label: 'Repair' },
  { key: 'reuseUrl', label: 'Resell / reuse' },
  { key: 'rentalUrl', label: 'Rent' },
  { key: 'disposeUrl', label: 'Recycle / dispose' },
];

// Everything the page shows for one product, derived from the fields the
// product form already collects (no invented figures).
const summarise = (p) => {
  const esg = p.traceabilityEsg || {};
  const route = esg.route || {};
  const materials = Array.isArray(p.materialSize?.materials) ? p.materialSize.materials.filter((m) => m && m.material) : [];
  const origins = Array.isArray(esg.materialOrigins) ? esg.materialOrigins.filter((o) => o && (o.material || o.companyName)) : [];
  const certs = (Array.isArray(p.certifications) ? p.certifications : [])
    .map((c) => (typeof c === 'string' ? { title: c } : c))
    .filter((c) => c && c.title);
  const impact = p.sustainabilityImpact || {};
  const impactItems = Array.isArray(impact.items) ? impact.items.filter((i) => i && (i.value || i.label)) : [];
  const disposal = p.disposal || {};
  const endOfLife = DISPOSAL_LINKS.filter((d) => disposal[d.key]);
  const co2Production = parseKg(esg.co2Production);
  const co2Transport = parseKg(esg.co2Transportation) ?? parseKg(route.emissions);
  const co2Total = co2Production == null && co2Transport == null ? null : (co2Production || 0) + (co2Transport || 0);
  const madeIn = esg.madeIn || esg.originCountry || '';
  const careCount = (p.maintenance?.iconIds || []).length + (p.maintenance?.tips || []).length;

  // Data completeness: the sustainability facts a DPP should carry.
  const checks = [
    ['Materials', materials.length > 0],
    ['Country of manufacture', !!madeIn],
    ['Material suppliers', origins.length > 0],
    ['CO₂ from production', co2Production != null],
    ['CO₂ from transport', co2Transport != null],
    ['Shipping route', !!(route.origin || route.destination || esg.shippingLog)],
    ['Certifications', certs.length > 0],
    ['Care instructions', careCount > 0],
    ['Repair / reuse / recycling links', endOfLife.length > 0],
    ['Impact figures', impactItems.length > 0 || !!(impact.co2Avoided || impact.waterSaved || impact.energySaved)],
  ];
  const passport = passportCompleteness(p);

  return {
    p, esg, route, materials, origins, certs, impact, impactItems, endOfLife, disposal,
    co2Production, co2Transport, co2Total, madeIn, careCount,
    // The same Passport score as on the Products page, so a product never
    // shows two different "how complete" numbers.
    checks, completeness: passport.percent,
    missing: passport.missing.map((m) => m.label),
  };
};

// Small laptops (client 2026-12-05): shorter figure cards, one-line labels.
const Kpi = ({ icon: Icon, value, label }) => {
  const small = useSmallLaptop();
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ py: small ? 0.75 : 1.25, '&:last-child': { pb: small ? 0.75 : 1.25 }, display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <Box sx={{ width: small ? 36 : 44, height: small ? 36 : 44, borderRadius: 2, bgcolor: '#eef5fd', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon sx={{ color: '#1b4f72', fontSize: small ? 20 : 24 }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 300, fontSize: small ? '1.15rem' : '1.35rem', color: 'primary.main', lineHeight: 1.2 }}>{value}</Typography>
          <Typography color="text.secondary" noWrap={small} title={small ? label : undefined} sx={{ fontSize: small ? '0.85rem' : '0.95rem', lineHeight: 1.3 }}>{label}</Typography>
        </Box>
      </CardContent>
    </Card>
  );
};

const Completeness = ({ value, dense }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: dense ? 120 : 200 }}>
    <LinearProgress
      variant="determinate"
      value={value}
      sx={{ flex: 1, height: dense ? 8 : 10, borderRadius: 5, bgcolor: '#eef1f6', '& .MuiLinearProgress-bar': { bgcolor: value >= 70 ? '#1b4f72' : value >= 40 ? '#1b4f72' : '#1b4f72' } }}
      aria-label={`Sustainability data ${value}% complete`}
    />
    <Typography sx={{ fontWeight: 300, width: 44, textAlign: 'right' }}>{value}%</Typography>
  </Box>
);

// One stage / pillar (client 2026-12-03, a better look): a soft card, the
// icon in a tinted round with the step over the name, then each fact as a
// small gray label over its value. `arrow`: a › to the next stage (wide
// screens), so the life cycle reads left to right.
// Small laptops: tighter, and the name never broken mid-word (client 2026-12-05).
const Stage = ({ icon: Icon, step, title, children, empty, arrow, canEdit = false }) => {
  const small = useSmallLaptop();
  // Small laptops (client 2026-12-06, "clear and beautiful"): a white card
  // with a soft header strip (the step number in a dark blue round, the
  // name, the step's icon), then one fact a row, label left, value right.
  if (small) {
    return (
      <Box sx={{ position: 'relative', height: '100%' }}>
        <Box sx={{ height: '100%', borderRadius: '14px', bgcolor: '#fff', border: '1px solid #e3e8ef', boxShadow: '0 1px 3px rgba(22,50,74,0.05)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5, py: 1, bgcolor: '#f4f7fb', borderBottom: '1px solid #e8edf3' }}>
            {step ? (
              <Box sx={{ width: 22, height: 22, borderRadius: '50%', bgcolor: '#1b4f72', color: '#fff', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }} aria-label={`Step ${step}`}>{step}</Box>
            ) : (
              <Icon sx={{ color: '#1b4f72', fontSize: 20, flexShrink: 0 }} />
            )}
            <Typography component="h3" noWrap title={title} sx={{ flex: 1, minWidth: 0, fontSize: 15, lineHeight: 1.3, color: '#16324a' }}>{title}</Typography>
            {!!step && <Icon aria-hidden sx={{ color: '#8a97aa', fontSize: 18, flexShrink: 0 }} />}
          </Box>
          <Box sx={{ px: 1.5, py: 1.25, flex: 1, minHeight: 0 }}>
            {empty ? (
              <>
                <Typography sx={{ fontSize: 13.5, color: '#5f6b78', lineHeight: 1.4 }}>Not added yet.</Typography>
                {canEdit && <Typography sx={{ fontSize: 12.5, color: '#8a97aa', lineHeight: 1.4, mt: 0.25 }}>You can add it with Edit product.</Typography>}
              </>
            ) : children}
          </Box>
        </Box>
        {arrow && (
          <Box aria-hidden sx={{ display: { xs: 'none', lg: 'flex' }, position: 'absolute', right: -14, top: 10, zIndex: 1, width: 20, height: 20, borderRadius: '50%', bgcolor: '#fff', border: '1px solid #dfe5ec', alignItems: 'center', justifyContent: 'center', color: '#5f6b78' }}>
            <ChevronRightIcon sx={{ fontSize: 16 }} />
          </Box>
        )}
      </Box>
    );
  }
  return (
  <Box sx={{ position: 'relative', height: '100%' }}>
    <Box sx={{ p: 2, height: '100%', borderRadius: 3, bgcolor: '#f6f8fb', border: '1px solid #e6ebf1' }}>
      <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.5 }}>
        <Box sx={{ width: 40, height: 40, borderRadius: '50%', bgcolor: '#e3eefa', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon sx={{ color: 'primary.main', fontSize: 22 }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          {!!step && <Typography sx={{ fontSize: 11.5, letterSpacing: 0.6, color: 'text.secondary', textTransform: 'uppercase', lineHeight: 1.2 }}>Step {step}</Typography>}
          <Typography component="h3" sx={{ fontSize: 16, lineHeight: 1.3, color: '#16324a', overflowWrap: 'anywhere' }}>{title}</Typography>
        </Box>
      </Stack>
      {empty ? <Typography variant="body2" color="text.secondary">Not added yet</Typography> : children}
    </Box>
    {arrow && (
      <Box aria-hidden sx={{ display: { xs: 'none', lg: 'flex' }, position: 'absolute', right: -15, top: 28, zIndex: 1, width: 20, height: 20, borderRadius: '50%', bgcolor: '#fff', border: '1px solid #dfe5ec', alignItems: 'center', justifyContent: 'center', color: 'text.secondary' }}>
        <ChevronRightIcon sx={{ fontSize: 16 }} />
      </Box>
    )}
  </Box>
  );
};

const Line = ({ label, value }) => {
  const small = useSmallLaptop();
  if (!value) return null;
  // Small laptops: one row, the label in gray on the left, the value on the right.
  if (small) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1, py: 0.4, borderBottom: '1px dashed #edf1f5', '&:last-child': { borderBottom: 0 } }}>
        <Typography sx={{ fontSize: 12.5, lineHeight: 1.35, color: '#5f6b78', flexShrink: 0 }}>{label}</Typography>
        <Typography title={String(value)} sx={{ fontSize: 13.5, lineHeight: 1.35, color: '#1c2430', textAlign: 'right', minWidth: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{value}</Typography>
      </Box>
    );
  }
  return (
    <Box sx={{ mb: 1, '&:last-child': { mb: 0 } }}>
      <Typography sx={{ fontSize: 12, lineHeight: 1.3, color: 'text.secondary' }}>{label}</Typography>
      <Typography sx={{ fontSize: 14.5, lineHeight: 1.35, color: '#1c2430', overflowWrap: 'anywhere' }}>{value}</Typography>
    </Box>
  );
};

// What differs between the two pages this component draws.
const VIEWS = {
  lca: {
    title: 'LCA',
    image: lcaImage,
    imageBg: '#123a56',
    heading: 'Life Cycle Assessment (LCA)',
    text: 'The environmental impact of a product at every stage: materials, manufacturing, transport, use and end of life.',
    description: 'Each product’s life cycle: materials, manufacturing, transport, use and end of life.',
    appUserDescription: 'Where your products come from, how they were made and shipped, and how to repair, reuse or recycle them.',
  },
  esg: {
    title: 'ESG',
    image: esgImage,
    imageBg: '#ffffff',
    heading: 'ESG analysis',
    text: 'Environmental, Social and Governance performance of the product and its supply chain.',
    description: 'Each product’s environmental, social and governance information.',
    appUserDescription: 'The environmental, social and governance information of your products.',
  },
};

// The LCA page and the ESG page (`view`: 'lca' | 'esg') for the products
// this account can see. Both read the same product information; LCA shows
// it stage by stage along the life cycle, ESG under Environmental, Social
// and Governance. (They used to be one "Sustainability" page.)
// selectedProductId / onSelectProduct: the chosen product kept by the page
// around it, so switching Life cycle <-> ESG keeps it (client 2026-11-28).
export default function SustainabilityPage({ view = 'lca', products = [], loading = false, canEdit = false, isAppUser = false, showOwner = false, onEditProduct, selectedProductId, onSelectProduct }) {
  const small = useSmallLaptop();
  const isLca = view !== 'esg';
  const v = VIEWS[isLca ? 'lca' : 'esg'];
  const rows = useMemo(() => products.map(summarise), [products]);
  const [ownSelectedId, setOwnSelectedId] = useState('');
  const controlled = selectedProductId !== undefined;
  const selectedId = controlled ? (selectedProductId || '') : ownSelectedId;
  const setSelectedId = (id) => (controlled ? onSelectProduct?.(id) : setOwnSelectedId(id));
  // Set by "Change product": show the chooser, don't pick the remembered
  // product again straight away (it brought the same product back, so the
  // chooser never showed; 2026-12-04).
  const choosingRef = useRef(false);
  useEffect(() => {
    if (!rows.length) return;
    if (selectedId && !rows.some((r) => r.p._id === selectedId)) setSelectedId('');
    else if (!selectedId && !choosingRef.current) {
      // As this page was left last time (client 2026-12-04): its product, or
      // the chooser (''); a first visit picks the only product, if just one.
      const carried = pageProductChoice('sustainability');
      if (carried && rows.some((r) => String(r.p._id) === carried)) setSelectedId(carried);
      else if (carried == null && rows.length === 1) setSelectedId(rows[0].p._id);
    }
  }, [rows, selectedId]);
  useEffect(() => { if (rows.length) rememberPageProduct('sustainability', selectedId || ''); }, [selectedId, rows.length]);
  const current = rows.find((r) => r.p._id === selectedId) || null;

  const withCo2 = rows.filter((r) => r.co2Total != null);
  const avgCo2 = withCo2.length ? withCo2.reduce((s, r) => s + r.co2Total, 0) / withCo2.length : null;
  const countries = new Set(rows.map((r) => r.madeIn).filter(Boolean));
  const certified = rows.filter((r) => r.certs.length > 0).length;
  const circular = rows.filter((r) => r.endOfLife.length > 0).length;
  const avgCompleteness = rows.length ? Math.round(rows.reduce((s, r) => s + r.completeness, 0) / rows.length) : 0;
  // Where the footprint comes from (products with both figures).
  const split = rows.filter((r) => r.co2Production != null && r.co2Transport != null);
  const prodKg = split.reduce((s, r) => s + r.co2Production, 0);
  const transKg = split.reduce((s, r) => s + r.co2Transport, 0);
  const prodShare = prodKg + transKg > 0 ? Math.round((prodKg / (prodKg + transKg)) * 100) : null;
  const withImpact = rows.filter((r) => r.co2Total != null || r.impactItems.length || r.impact.co2Avoided || r.impact.waterSaved || r.impact.energySaved).length;
  // Under each product in the chooser: what this page is about.
  const byId = useMemo(() => new Map(rows.map((r) => [r.p._id, r])), [rows]);
  const cardInfo = (p) => {
    const r = byId.get(p._id);
    if (!r) return [];
    // Short lines, so a card never cuts them off.
    const country = String(r.madeIn || '').split(',').pop().trim();
    const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
    return isLca
      ? [[r.co2Total != null ? formatKg(r.co2Total) : '', country].filter(Boolean).join(' · ') || 'No footprint yet',
        r.endOfLife.length ? n(r.endOfLife.length, 'second-life service', 'second-life services') : 'No second-life services']
      : [r.certs.length ? `${n(r.certs.length, 'certificate', 'certificates')} · ${n(r.origins.length, 'supplier', 'suppliers')}` : 'No certificates yet',
        `Passport ${r.completeness}%`];
  };

  return (
    <Box>
      <PageHeader
        title={v.title}
        icon={isLca ? EcoIcon : BalanceIcon}
        description={isAppUser ? v.appUserDescription : v.description}
      />

      {loading && !rows.length ? (
        <Loader label="Loading products…" />
      ) : !rows.length ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography color="text.secondary">
            {isAppUser
              ? `You don’t own any products yet. ${v.title} information appears here for products you own.`
              : `No products yet. ${v.title} information appears here once you add products.`}
          </Typography>
        </Paper>
      ) : (
        <>
          {current && (
            <ProductBar
              product={current.p}
              onChange={rows.length > 1 ? () => { choosingRef.current = true; setSelectedId(''); } : undefined}
              // Small laptops: an edit icon, so Change product stays on the
              // card's line at the right (client 2026-12-05).
              right={canEdit && onEditProduct && current.missing.length > 0 ? (small ? (
                <Tooltip title="Add missing information">
                  <IconButton aria-label="Add missing information" onClick={() => onEditProduct(current.p)} sx={{ border: '1px solid', borderColor: 'divider', width: 42, height: 42, color: 'primary.main' }}>
                    <EditIcon />
                  </IconButton>
                </Tooltip>
              ) : (
                <Button variant="outlined" startIcon={<EditIcon />} onClick={() => onEditProduct(current.p)}>
                  Add missing information
                </Button>
              )) : null}
            />
          )}
          {/* The product first, then the figures for all products
              (client 2026-12-03). */}
          <Grid container spacing={small ? 1.5 : 2} sx={{ mb: small ? 1.5 : 2 }}>
            {/* Life cycle: the footprint and where it comes from, where
                products are made, and their second life. ESG: one figure
                per pillar (no figure repeated from Life cycle). */}
            {isLca ? (
              <>
                <Grid item xs={12} sm={6} lg={3}><Kpi icon={Co2Icon} value={avgCo2 == null ? '—' : formatKg(avgCo2)} label="Average carbon footprint" /></Grid>
                <Grid item xs={12} sm={6} lg={3}><Kpi icon={FactoryIcon} value={prodShare == null ? '—' : `${prodShare}% / ${100 - prodShare}%`} label="From production / transport" /></Grid>
                <Grid item xs={12} sm={6} lg={3}><Kpi icon={PublicIcon} value={countries.size} label={countries.size === 1 ? 'Country of manufacture' : 'Countries of manufacture'} /></Grid>
                <Grid item xs={12} sm={6} lg={3}><Kpi icon={RecyclingIcon} value={`${circular} of ${rows.length}`} label="Offer repair, resale or recycling" /></Grid>
              </>
            ) : (
              <>
                <Grid item xs={12} sm={6} md={4}><Kpi icon={EcoIcon} value={`${withImpact} of ${rows.length}`} label="Environmental · have impact figures" /></Grid>
                <Grid item xs={12} sm={6} md={4}><Kpi icon={GroupsIcon} value={`${certified} of ${rows.length}`} label="Social · certified" /></Grid>
                <Grid item xs={12} sm={12} md={4}><Kpi icon={GavelIcon} value={`${avgCompleteness}%`} label="Governance · passports complete" /></Grid>
              </>
            )}
          </Grid>

          {/* The same product chooser and product bar as on every page. */}
          {!current && (
            <ProductChooser
              products={rows.map((r) => r.p)}
              selectedId={selectedId}
              showOwner={showOwner}
              isAppUser={isAppUser}
              onSelect={(p) => { choosingRef.current = false; setSelectedId(p._id); }}
              cardInfo={cardInfo}
            />
          )}
          {current && (
            <>
            <Paper sx={{ p: small ? 2 : 2.5, mb: 2 }}>

              {/* LCA: the five life-cycle stages */}
              {isLca && (
              <>
              <Typography variant="h6" component="h2">Life cycle (LCA)</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: small ? 1.25 : 2 }}>From its materials to its second life, step by step.</Typography>
              <Grid container spacing={small ? 1.5 : 2}>
                <Grid item xs={12} sm={6} lg={2.4}>
                  <Stage canEdit={canEdit && !!onEditProduct} icon={GrassIcon} step={1} title="Materials" arrow empty={!current.materials.length && !current.origins.length}>
                    {/* Each material: its share on the right, where it comes from under it. */}
                    {/* Small laptops: one line each, the top four (where it comes
                        from on mouse-over) (client 2026-12-05). */}
                    {small && current.materials.slice(0, 4).map((m, i) => {
                      const o = current.origins.find((x) => x.material && m.material && x.material.toLowerCase() === m.material.toLowerCase());
                      const from = [o?.companyName, m.origin || o?.country].filter(Boolean).join(' · ');
                      return (
                        <Box key={i} title={from ? `${m.material} — ${from}` : m.material} sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1, py: 0.4, borderBottom: '1px dashed #edf1f5', '&:last-of-type': { borderBottom: 0 } }}>
                          <Typography noWrap sx={{ fontSize: 13.5, lineHeight: 1.35, color: '#1c2430', minWidth: 0 }}>{m.material}</Typography>
                          {!!m.percent && <Typography sx={{ fontSize: 13.5, lineHeight: 1.35, color: 'primary.main', flexShrink: 0 }}>{m.percent}%</Typography>}
                        </Box>
                      );
                    })}
                    {small && current.materials.length > 4 && (
                      <Typography sx={{ fontSize: 12.5, color: '#5f6b78', mt: 0.5 }}>{`and ${current.materials.length - 4} more`}</Typography>
                    )}
                    {!small && current.materials.map((m, i) => {
                      const o = current.origins.find((x) => x.material && m.material && x.material.toLowerCase() === m.material.toLowerCase());
                      return (
                        <Box key={i} sx={{ mb: 1, '&:last-child': { mb: 0 } }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                            <Typography sx={{ fontSize: 14.5, lineHeight: 1.4, color: '#1c2430' }}>{m.material}</Typography>
                            {!!m.percent && <Typography sx={{ fontSize: 14.5, lineHeight: 1.4, color: 'primary.main' }}>{m.percent}%</Typography>}
                          </Box>
                          <Typography sx={{ fontSize: 12.5, lineHeight: 1.35, color: 'text.secondary' }}>
                            {[o?.companyName, m.origin || o?.country].filter(Boolean).join(' · ')}
                          </Typography>
                        </Box>
                      );
                    })}
                    {!current.materials.length && current.origins.map((o, i) => (
                      <Line key={`o${i}`} label={o.material || 'Supplier'} value={[o.companyName, o.country].filter(Boolean).join(' · ')} />
                    ))}
                  </Stage>
                </Grid>
                <Grid item xs={12} sm={6} lg={2.4}>
                  <Stage canEdit={canEdit && !!onEditProduct} icon={FactoryIcon} step={2} title="Manufacturing" arrow empty={!current.madeIn && current.co2Production == null && !current.p.manufactureDate}>
                    <Line label="Made in" value={current.madeIn} />
                    <Line label="Date" value={current.p.manufactureDate} />
                    <Line label="CO₂" value={current.co2Production != null ? formatKg(current.co2Production) : ''} />
                  </Stage>
                </Grid>
                <Grid item xs={12} sm={6} lg={2.4}>
                  <Stage canEdit={canEdit && !!onEditProduct} icon={LocalShippingIcon} step={3} title="Transport" arrow empty={!current.route.origin && !current.route.destination && !current.esg.shippingLog && current.co2Transport == null}>
                    {small && (current.route.origin || current.route.destination) ? (
                      <>
                        <Line label="From" value={current.route.origin} />
                        <Line label="To" value={current.route.destination} />
                      </>
                    ) : (
                      <Line label="Route" value={[current.route.origin, current.route.destination].filter(Boolean).join(' → ') || current.esg.shippingLog} />
                    )}
                    <Line label="By" value={current.route.mode} />
                    <Line label="Distance" value={current.esg.distance} />
                    <Line label="CO₂" value={current.co2Transport != null ? formatKg(current.co2Transport) : ''} />
                  </Stage>
                </Grid>
                <Grid item xs={12} sm={6} lg={2.4}>
                  <Stage canEdit={canEdit && !!onEditProduct} icon={CheckroomIcon} step={4} title="Use" arrow empty={!current.careCount && !current.p.warrantyStatus && !current.p.warrantyValidYears}>
                    <Line label="Care" value={current.careCount ? [
                      (current.p.maintenance?.iconIds || []).length ? `${(current.p.maintenance?.iconIds || []).length} care symbols` : '',
                      (current.p.maintenance?.tips || []).length ? `${(current.p.maintenance?.tips || []).length} care tips` : '',
                    ].filter(Boolean).join(', ') : ''} />
                    <Line label="Warranty" value={current.p.warrantyValidYears ? `${current.p.warrantyValidYears} years` : current.p.warrantyStatus} />
                  </Stage>
                </Grid>
                <Grid item xs={12} sm={12} lg={2.4}>
                  <Stage canEdit={canEdit && !!onEditProduct} icon={RecyclingIcon} step={5} title="End of life" empty={!current.endOfLife.length}>
                    {/* One link a line, with the "opens elsewhere" icon. */}
                    <Stack spacing={0.75}>
                      {current.endOfLife.map((d) => (
                        <Link key={d.key} href={current.disposal[d.key]} target="_blank" rel="noopener noreferrer" underline="hover"
                          sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, fontSize: 14.5, color: '#1c2430' }}>
                          {d.label}<OpenInNewIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        </Link>
                      ))}
                    </Stack>
                  </Stage>
                </Grid>
              </Grid>

              </>
              )}

              {/* ESG */}
              {!isLca && (
              <>
              <Typography variant="h6" component="h2">ESG</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: small ? 1.25 : 2 }}>Environmental, social and governance information for this product.</Typography>
              <Grid container spacing={small ? 1.5 : 2}>
                <Grid item xs={12} md={4}>
                  <Stage canEdit={canEdit && !!onEditProduct} icon={EcoIcon} title="Environmental" empty={current.co2Total == null && !current.impactItems.length && !current.impact.waterSaved && !current.impact.energySaved && !current.impact.co2Avoided}>
                    <Line label="Carbon footprint" value={current.co2Total != null ? formatKg(current.co2Total) : ''} />
                    {current.impactItems.map((it, i) => (
                      <Line key={i} label={it.label || 'Impact'} value={it.value} />
                    ))}
                    {!current.impactItems.length && (
                      <>
                        <Line label="CO₂ avoided" value={current.impact.co2Avoided} />
                        <Line label="Water saved" value={current.impact.waterSaved} />
                        <Line label="Energy saved" value={current.impact.energySaved} />
                      </>
                    )}
                  </Stage>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Stage canEdit={canEdit && !!onEditProduct} icon={GroupsIcon} title="Social" empty={!current.certs.length && !current.origins.length}>
                    {small && current.certs.slice(0, 3).map((c, i) => (
                      <Line key={`c${i}`} label="Certificate" value={c.title} />
                    ))}
                    {!small && current.certs.length > 0 && (
                      <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                        {current.certs.map((c, i) => (
                          <Chip
                            key={i}
                            label={c.title}
                            icon={c.icon ? <Box component="img" src={getFileUrl(c.icon)} alt="" sx={{ width: 18, height: 18, borderRadius: '50%' }} /> : <VerifiedIcon />}
                            sx={{ bgcolor: '#fff', border: '1px solid #dfe5ec', color: '#1c2430', '& .MuiChip-icon': { color: 'primary.main' } }}
                          />
                        ))}
                      </Stack>
                    )}
                    <Line label={small ? 'Suppliers' : 'Known suppliers'} value={current.origins.length ? `${current.origins.length} named in the supply chain` : ''} />
                  </Stage>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Stage canEdit={canEdit && !!onEditProduct} icon={GavelIcon} title="Governance">
                    <Line label={small ? 'Codes issued' : 'Traceable codes issued'} value={String(current.p.total_minted_amount || 0)} />
                    <Line label="Style / SKU" value={current.p.skuStyleNumber} />
                    <Line label="Brand" value={current.p.brandInfo?.name} />
                    <Line label="Passport complete" value={`${current.completeness}%`} />
                  </Stage>
                </Grid>
              </Grid>
              </>
              )}
              {/* What is still missing, under the figures. */}
              {current.missing.length > 0 && (
                // Only dark blue, gray, black and white (client 2026-12-03):
                // a quiet gray line, each missing item as an outlined tag.
                <Box sx={{ mt: small ? 1.25 : 2, px: 2, py: small ? 0.6 : 1, borderRadius: 2, bgcolor: '#f4f6f9', border: '1px solid #e3e8ee', display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
                  <InfoOutlinedIcon sx={{ fontSize: 20, color: '#5f6b78' }} />
                  <Typography variant="body2" sx={{ color: '#5f6b78' }}>Still to add</Typography>
                  {current.missing.map((m) => (
                    <Box key={m} component="span" sx={{ px: 1.25, py: 0.25, borderRadius: 10, border: '1px solid #c9d1db', bgcolor: '#fff', fontSize: 13, color: '#1c2430' }}>{m}</Box>
                  ))}
                </Box>
              )}
            </Paper>
            </>
          )}

          {/* No "All products" table (client 2026-12-03): the product chooser does that job. */}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            Figures come from the information entered for each product.{' '}
            <Link href={LCA_LEARN_MORE_URL} target="_blank" rel="noopener noreferrer">
              Learn more about life-cycle data
            </Link>.
          </Typography>
        </>
      )}
    </Box>
  );
}
