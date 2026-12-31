import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { ORIGINAL_VARS } from '../../themes/colorThemes';
import {
  Alert, Box, Button, CircularProgress, Dialog, DialogContent, DialogTitle, Grid, IconButton, InputAdornment, Link, MenuItem, Stack, TextField, Tooltip, Typography,
} from '@mui/material';
import AccountTreeIcon from '@mui/icons-material/AccountTreeOutlined';
import FactCheckIcon from '@mui/icons-material/FactCheckOutlined';
import CloseIcon from '@mui/icons-material/Close';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import ShortTextIcon from '@mui/icons-material/ShortText';
import NotesIcon from '@mui/icons-material/Notes';
import LanguageIcon from '@mui/icons-material/Language';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import AlternateEmailIcon from '@mui/icons-material/AlternateEmail';
import FactRows from '../../components/FactRows';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SaveIcon from '@mui/icons-material/Save';
import Inventory2Icon from '@mui/icons-material/Inventory2Outlined';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import { BrandBar, BrandPickerGrid, companyInfo, companyOptionsFrom } from '../../components/BrandPicker';
import CoverCropDialog from '../../components/CoverCropDialog';
import { CROP, cropImage } from '../../components/ImageCrop';
import PageHeader from '../../components/PageHeader';
import Loader from '../../components/Loader';
import DppThemeEditor from '../products/DppThemeEditor';
import { getAdminUserData, getCompanyById, getFileUrl, listBrands, removeCompany, updateBrandById, updateCompany, uploadFile } from '../../helper';
import { confirmAction, notifyError, notifySuccess } from '../../utils/feedbackBus';
import { normalizeDppTheme } from '../../utils/dppTheme';
import { COMPANY_TYPES, companyTypeLabel } from '../../constants/companyTypes';
import { BrandMark } from '../admin/CompanyManagementSection';
import ProcessStepsPage from '../process-steps/ProcessStepsPage';
import useSmallLaptop from '../../hooks/useSmallLaptop';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import { NAVY_OUTLINED } from '../../theme';

// The same phone view the Preview dialog shows.
const DppPhoneView = React.lazy(() => import('../../components/PreviewModal').then((m) => ({ default: m.DppPhoneView })));

const DETAIL_KEYS = ['name', 'tagline', 'detail', 'websiteUrl', 'logoUrl', 'coverUrl'];
const detailsOf = (brand) => Object.fromEntries(DETAIL_KEYS.map((key) => [key, brand?.[key] || '']));
const COLOR_KEYS = ['pageBg', 'cardBg', 'accent', 'buttonText', 'textColor', 'headerColor', 'badgeColor'];
// While a colour is being typed it is briefly not a full #rrggbb value —
// keep what the user typed in the field instead of snapping it back.
const normalizeThemeDraft = (draft) => ({
  ...normalizeDppTheme(draft),
  ...Object.fromEntries(COLOR_KEYS.filter((key) => typeof draft[key] === 'string' && draft[key].length <= 7).map((key) => [key, draft[key]])),
});
// A stand-in when the brand has no product yet, so the preview is not empty.
const SAMPLE_PRODUCT = {
  name: 'Your product',
  model: 'Model name',
  productType: 'Product type',
  color: 'Colour',
  size: 'M',
  aboutProduct: 'A short description of your product appears here.',
};
// What a finished brand has, in the words of the page.
const DETAIL_WORDS = { name: 'the brand name', tagline: 'a tagline', detail: 'a few words about the brand', websiteUrl: 'your website', logoUrl: 'a logo', coverUrl: 'a cover image' };
const stillMissing = (details) => DETAIL_KEYS.filter((k) => !String(details[k] || '').trim()).map((k) => DETAIL_WORDS[k]);
const inWords = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0] || '');
const icon = (Icon, top) => ({ startAdornment: <InputAdornment position="start" sx={top ? { alignSelf: 'flex-start', mt: '12px', height: 'auto', maxHeight: 'none' } : undefined}><Icon sx={{ color: '#1b4f72' }} /></InputAdornment> });
const FIELD = { '& .MuiOutlinedInput-root': { borderRadius: '14px' } };
const domainsText = (list) => (list || []).join(', ');

// Brand profile: each company is a brand company with one brand. Its
// profile (name, tagline, description, website, logo, cover), its product
// page design and its team / sign-in details. Every product of the company
// shows this brand; a change reaches all of them when saved.
//
// Company account and Supervisor: their own brand. Working employees: read
// only. Super admin: opened from the Brands page (companyId), with a brand
// picker, and may also change Industry and the sign-in details.
export default function BrandPage({
  token, isAdmin = false, products = [], account, companyId, onCompanyChange, onBack, onOpenProducts, onOpenEmployees, onOpenWorkRecords, onBrandsChanged, onOpenProfile,
  // The company's workflows (the app's Select workflow steps) are edited here
  // since 2026-11-25 (no Workflows menu item): super admin, the company
  // account and its Supervisors.
  canManageWorkflows = false,
  // Set (a time stamp) when the Dashboard's "Manage workflows" was chosen:
  // the Workflows dialog opens straight away (client 2026-11-30).
  openWorkflowsAt = 0,
}) {
  // Small laptops (client 2026-12-06): no Brand sub-line, smaller fields and
  // a lower cover, so both cards show whole without scrolling.
  const small = useSmallLaptop();
  const fieldSize = small ? 'small' : 'medium';
  const [brands, setBrands] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const tab = 'profile';
  const [details, setDetails] = useState(detailsOf(null));
  const [theme, setTheme] = useState(() => normalizeDppTheme(null));
  const [signIn, setSignIn] = useState({ email: '', allowedEmailDomains: '', companyType: '' });
  const [saving, setSaving] = useState('');
  const [uploading, setUploading] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [previewId, setPreviewId] = useState('');
  const [workflowsOpen, setWorkflowsOpen] = useState(false);
  const workflowsAsked = React.useRef(0);

  // The brand shown: the chosen company's (super admin) or the account's own.
  const brand = useMemo(() => {
    if (isAdmin) return companyId ? brands.find((b) => String(b.company_id) === String(companyId)) || null : null;
    return brands[0] || null;
  }, [brands, isAdmin, companyId]);
  // Opened from the Dashboard's "Manage workflows": the dialog at once,
  // once the company is known (a super admin chooses one first).
  useEffect(() => {
    if (!openWorkflowsAt || workflowsAsked.current === openWorkflowsAt || !canManageWorkflows || !brand) return;
    workflowsAsked.current = openWorkflowsAt;
    setWorkflowsOpen(true);
  }, [openWorkflowsAt, canManageWorkflows, brand]);
  // A Supervisor signs in as an employee: their account is not the company,
  // so the company itself is read (its industry, Supervisor email, domains).
  const [ownCompany, setOwnCompany] = useState(null);
  const ownCompanyId = !isAdmin && brand?.company_id && (account?.actorKind === 'Employee' || String(account?._id) !== String(brand.company_id)) ? String(brand.company_id) : '';
  useEffect(() => {
    if (!ownCompanyId) return undefined;
    let alive = true;
    getCompanyById(ownCompanyId).then((c) => { if (alive) setOwnCompany(c); });
    return () => { alive = false; };
  }, [ownCompanyId]);
  const companyRecord = useMemo(() => {
    if (isAdmin) return companies.find((c) => String(c._id) === String(brand?.company_id || companyId)) || null;
    return ownCompanyId ? ownCompany : (account || null);
  }, [isAdmin, companies, brand, companyId, account, ownCompanyId, ownCompany]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([listBrands(token), isAdmin ? getAdminUserData() : Promise.resolve(null)]).then(([res, admin]) => {
      if (cancelled) return;
      const list = res?.brands || [];
      setBrands(list);
      if (onBrandsChanged) onBrandsChanged(list);
      setCanEdit(!!res?.canWrite);
      if (admin) setCompanies((admin.companies || []).filter((c) => c.role !== 'super' && c.name !== 'admin'));
      setLoading(false);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, isAdmin]);

  useEffect(() => {
    setDetails(detailsOf(brand));
    setTheme(normalizeDppTheme(brand?.dppTheme));
    setShowErrors(false);
    setPreviewId('');
  }, [brand]);
  useEffect(() => {
    setSignIn({
      email: companyRecord?.email || '',
      allowedEmailDomains: domainsText(companyRecord?.allowedEmailDomains),
      companyType: companyRecord?.companyType || '',
    });
  }, [companyRecord]);

  const detailsDirty = !!brand && JSON.stringify(details) !== JSON.stringify(detailsOf(brand));
  const themeDirty = !!brand && JSON.stringify(theme) !== JSON.stringify(normalizeDppTheme(brand.dppTheme));
  const signInDirty = !!companyRecord && (
    signIn.email !== (companyRecord.email || '')
    || signIn.allowedEmailDomains !== domainsText(companyRecord.allowedEmailDomains)
    || signIn.companyType !== (companyRecord.companyType || ''));

  const replaceBrand = (updated) => {
    const merged = { ...brand, ...updated };
    const list = brands.map((b) => (b._id === merged._id ? merged : b));
    setBrands(list);
    if (onBrandsChanged) onBrandsChanged(list);
    return merged;
  };

  const setField = (key) => (e) => setDetails((d) => ({ ...d, [key]: e.target.value }));
  // A cover is cut to the cover shape first (CoverCropDialog), then uploaded.
  const [coverFile, setCoverFile] = useState(null);
  const uploadImage = async (key, event) => {
    let file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (key === 'coverUrl') {
      setCoverFile(file);
      return;
    }
    // The logo: cropped square first.
    file = await cropImage(file, CROP.logo);
    if (!file) return;
    await uploadPicked(key, file);
  };
  const uploadPicked = async (key, file) => {
    setUploading(key);
    try {
      const body = new FormData();
      body.append('file', file);
      const url = await uploadFile(body);
      if (url) setDetails((d) => ({ ...d, [key]: url }));
      else notifyError('The image could not be uploaded. Please try another one.');
    } catch (e) {
      notifyError('The image could not be uploaded. Please try another one.');
    } finally {
      setUploading('');
    }
  };

  const saveTheme = async () => {
    setSaving('theme');
    const res = await updateBrandById(token, brand._id, { dppTheme: theme });
    setSaving('');
    if (!res.ok) {
      notifyError(res.message);
      return;
    }
    setTheme(normalizeDppTheme(replaceBrand(res.data).dppTheme));
    notifySuccess('Design saved. It now applies to all your product pages.');
  };

  // Profile tab: the brand's details and (super admin) the sign-in details,
  // saved together.
  const profileDirty = (canEdit && detailsDirty) || (isAdmin && signInDirty);
  const undoProfile = () => {
    setDetails(detailsOf(brand));
    setSignIn({
      email: companyRecord?.email || '',
      allowedEmailDomains: domainsText(companyRecord?.allowedEmailDomains),
      companyType: companyRecord?.companyType || '',
    });
    setShowErrors(false);
  };
  const saveProfile = async () => {
    if (canEdit && detailsDirty && !details.name.trim()) {
      setShowErrors(true);
      return;
    }
    let domains = [];
    if (isAdmin && signInDirty) {
      domains = signIn.allowedEmailDomains.split(',').map((d) => d.trim().toLowerCase().replace(/^@/, '')).filter(Boolean);
      const bad = domains.find((d) => !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d));
      if (bad) {
        notifyError(`“${bad}” is not a domain. Enter only the part after the @, for example hm.com.`);
        return;
      }
      if (signIn.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signIn.email.trim())) {
        notifyError('Please enter a valid Supervisor email.');
        return;
      }
    }
    setSaving('profile');
    try {
      if (canEdit && detailsDirty) {
        const res = await updateBrandById(token, brand._id, details);
        if (!res.ok) {
          notifyError(res.message);
          return;
        }
        setDetails(detailsOf(replaceBrand(res.data)));
      }
      if (isAdmin && signInDirty && companyRecord) {
        const ok = await updateCompany(companyRecord._id, {
          email: signIn.email.trim() || undefined,
          allowedEmailDomains: domains,
          companyType: signIn.companyType || undefined,
        });
        if (!ok) {
          notifyError('The sign-in details could not be saved. Please try again.');
          return;
        }
        setCompanies((list) => list.map((c) => (c._id === companyRecord._id ? { ...c, email: signIn.email.trim(), allowedEmailDomains: domains, companyType: signIn.companyType } : c)));
      }
      notifySuccess('Saved. Every product page shows the changes now.');
    } finally {
      setSaving('');
    }
  };

  // The brand's products: its company's, and products saved under its name
  // by the platform account (demo products).
  const brandProducts = useMemo(() => {
    if (!brand) return [];
    const key = String(brand.name || '').trim().toLowerCase();
    return products.filter((p) => String(p.company_id?._id || p.company_id || '') === String(brand.company_id)
      || (key && String(p.brandInfo?.name || '').trim().toLowerCase() === key));
  }, [products, brand]);
  const previewProduct = brandProducts.find((p) => p._id === previewId) || brandProducts[0] || { ...SAMPLE_PRODUCT, brandInfo: details };

  // Super admin: remove the company (its account and staff sign-in).
  const removeThisCompany = async () => {
    const sure = await confirmAction({
      title: `Remove ${details.name || brand?.name || 'this company'}?`,
      message: 'The company account is removed and its staff can no longer sign in. This cannot be undone.',
      confirmText: 'Remove company',
      danger: true,
    });
    if (!sure) return;
    await removeCompany(brand.company_id);
    notifySuccess('Company removed.');
    if (onBack) onBack();
  };

  if (loading) return <Loader label="Loading the company…" />;

  // Under the fields it saves (client 2026-12-31).
  const missing = stillMissing(details);
  const saveBar = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap', borderTop: '1px solid #e3e8ee', mt: small ? 1.25 : 2, pt: small ? 1.25 : 2 }}>
      <Typography variant="body2" color="text.secondary" sx={{ flex: '1 1 220px' }}>
        {profileDirty ? 'You have changes that are not saved yet.'
          : canEdit && missing.length ? `To complete the brand, please add ${inWords(missing)}.`
            : 'Saved changes appear on every product page at once.'}
      </Typography>
      {profileDirty && <Button onClick={undoProfile}>Undo</Button>}
      <Button variant="contained" startIcon={<SaveIcon />} onClick={saveProfile} disabled={saving === 'profile' || !profileDirty} sx={{ flexShrink: 0 }}>
        {saving === 'profile' ? 'Saving…' : profileDirty ? 'Save changes' : 'Saved'}
      </Button>
    </Box>
  );

  // Super admin: brands to choose from (one per brand company).
  const brandOptions = companyOptionsFrom(companies, brands);

  return (
    <Box>
      <PageHeader
        title={isAdmin ? 'Company' : 'Company brand'}
        // The company bar is the super admin's; a Supervisor's own company
        // needs none (client 2026-12-31).
        actions={!isAdmin && brand && canManageWorkflows ? (
          <Button variant="outlined" startIcon={<AccountTreeIcon />} onClick={() => setWorkflowsOpen(true)}>Workflows</Button>
        ) : undefined}
        description={isAdmin
          ? 'A company on Yometel: its brand (what consumers see), its account details, workflows and team.'
          : 'Your company on Yometel: your brand (what consumers see), your account details, workflows and team.'}
      />

      {isAdmin && !brand ? (
        // Opened without a company: the same cards as the Companies page.
        <BrandPickerGrid
          aiPage="brand"
          options={brandOptions}
          selectedId=""
          onPick={(id) => { if (onCompanyChange) onCompanyChange(id); }}
        />
      ) : !brand ? (
        <Alert severity="info">Your company brand is being set up. Please reload this page in a moment.</Alert>
      ) : (
        <>
          {/* The company in one bar (as a chosen product is shown), with
              everything to do with it: its products, workflows, employees,
              Change company and Remove company. */}
          {isAdmin && <BrandBar
            option={{
              id: String(brand.company_id),
              name: details.name || brand.name,
              brand: details,
              companyType: companyRecord?.companyType,
              info: companyInfo(brandProducts.length, details),
            }}
            onChange={isAdmin && onBack ? onBack : undefined}
            full={isAdmin}
            right={(
              <>
                {/* Line one: Products, Employees, Scan records; line two, at
                    the right: Workflows and Change company. No Remove here
                    (client 2026-12-10). */}
                {isAdmin && onOpenProducts && (
                  <Button variant="outlined" sx={NAVY_OUTLINED} startIcon={<Inventory2Icon />} onClick={() => onOpenProducts(brand.company_id)}>Products</Button>
                )}
                {onOpenEmployees && (
                  <Button variant="outlined" sx={NAVY_OUTLINED} startIcon={<GroupsIcon />} onClick={() => onOpenEmployees(brand.company_id)}>Employees</Button>
                )}
                {/* This company's scan records (client 2026-12-04). */}
                {onOpenWorkRecords && (
                  <Button variant="outlined" sx={NAVY_OUTLINED} startIcon={<FactCheckIcon />} onClick={() => onOpenWorkRecords(brand.company_id)}>Staff scans</Button>
                )}
                {isAdmin && onBack && <Box aria-hidden />}
                {canManageWorkflows && (
                  <Button variant="outlined" sx={NAVY_OUTLINED} startIcon={<AccountTreeIcon />} onClick={() => setWorkflowsOpen(true)}>Workflows</Button>
                )}
              </>
            )}
          />}

          {tab === 'profile' && (
            <Grid container spacing={small ? 2 : 2.5}>
              {/* 1. The brand: everything consumers see. */}
              <Grid item xs={12} lg={7}>
                <Box sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, p: { xs: 2, md: small ? 2 : 3 }, height: '100%' }}>
                  <Typography component="h2" sx={{ fontSize: 20, fontWeight: 300, color: '#16324a', }}>Brand details</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: small ? 1 : 2 }}>What consumers see on every product of {isAdmin ? 'this company' : details.name || brand.name}.</Typography>
                  {!canEdit && (
                    <Alert severity="info" sx={{ mb: 2.5 }}>Only a Supervisor of this company can change these.</Alert>
                  )}
                  {/* Cover photo, with the logo on it (as on the product pages). */}
                  <Box sx={{
                    // A set height that grows a little with the window: a fixed shape with a
                    // minimum height made it wider than the card on small laptops (client 2026-12-05).
                    position: 'relative', borderRadius: 3, overflow: 'hidden', mb: small ? 1.5 : 2, width: '100%', height: small ? 100 : 'clamp(110px, 11vw, 160px)', // lower (client 2026-12-03)
                    background: details.coverUrl
                      // A soft gray under the photo while it loads (client 2026-12-09: no white gap).
                      ? `url(${getFileUrl(details.coverUrl)}) center/cover no-repeat, linear-gradient(120deg, #cfd8e3 0%, #e4eaf1 100%)`
                      : 'linear-gradient(120deg, #2b3a4d 0%, #4a6a8a 60%, #9fb8d6 100%)',
                  }}
                  >
                    {/* A bigger logo with a camera button on it (client 2026-12-10),
                        in place of a "Change logo" button. */}
                    <Box sx={{ position: 'absolute', left: 16, bottom: small ? 8 : 10, lineHeight: 0 }}>
                      <Box sx={{ display: 'flex', border: '3px solid #fff', borderRadius: '50%', bgcolor: '#fff', boxShadow: 2 }}>
                        <BrandMark brand={details} name={details.name || brand.name} size={small ? 72 : 92} />
                      </Box>
                      {canEdit && (
                        <Tooltip title={details.logoUrl ? 'Change the logo' : 'Add a logo'}>
                          <IconButton component="label" size="small" disabled={uploading === 'logoUrl'} aria-label={details.logoUrl ? 'Change the logo' : 'Add a logo'}
                            sx={{ position: 'absolute', right: -6, bottom: -4, width: 34, height: 34, bgcolor: '#1b4f72', color: '#fff', border: '2px solid #fff', '&:hover': { bgcolor: '#123a56' }, '&.Mui-disabled': { bgcolor: '#1b4f72', color: '#fff' } }}>
                            {uploading === 'logoUrl' ? <CircularProgress size={16} sx={{ color: '#fff' }} /> : <PhotoCameraIcon sx={{ fontSize: 18 }} />}
                            <input type="file" accept="image/*" hidden onChange={(e) => uploadImage('logoUrl', e)} />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                    {canEdit && (
                      <Stack direction="row" spacing={1} sx={{ position: 'absolute', right: 12, bottom: 12 }}>
                        {/* Styled like the other buttons (client 2026-12-04), the grey made
                            solid so they read over the photo. */}
                        <Button size="small" variant="outlined" component="label" disabled={uploading === 'coverUrl'} sx={NAVY_OUTLINED}>
                          {uploading === 'coverUrl' ? 'Uploading…' : details.coverUrl ? 'Change cover' : 'Add a cover photo'}
                          <input type="file" accept="image/*" hidden onChange={(e) => uploadImage('coverUrl', e)} />
                        </Button>
                      </Stack>
                    )}
                  </Box>
                  <Stack spacing={small ? 1.5 : 2.25}>
                    {/* Name and tagline side by side, on one line (client 2026-12-03). */}
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, alignItems: 'start' }}>
                      <TextField size={fieldSize} label="Brand name" required fullWidth InputProps={icon(StorefrontOutlinedIcon)} sx={FIELD} value={details.name} disabled={!canEdit} onChange={setField('name')}
                        error={showErrors && !details.name.trim()}
                        helperText={showErrors && !details.name.trim() ? 'Please enter the brand name.' : 'Shown on every product.'} />
                      <TextField size={fieldSize} label="Tagline" fullWidth InputProps={icon(ShortTextIcon)} sx={FIELD} placeholder="e.g. Maison Européenne" value={details.tagline} disabled={!canEdit} onChange={setField('tagline')}
                        inputProps={{ maxLength: 120 }}
                        helperText="The line under the brand name." />
                    </Box>
                    <TextField size={fieldSize} label="About the brand" fullWidth InputProps={icon(NotesIcon, true)} sx={FIELD} multiline minRows={small ? 2 : 3} maxRows={small ? 2 : undefined} value={details.detail} disabled={!canEdit} onChange={setField('detail')}
                      helperText="One or two sentences." />
                    <TextField size={fieldSize} label="Website" fullWidth InputProps={icon(LanguageIcon)} sx={FIELD} placeholder="https://www.example.com" value={details.websiteUrl} disabled={!canEdit} onChange={setField('websiteUrl')} />
                  </Stack>
                  {canEdit && saveBar}
                </Box>
              </Grid>

              {/* 2. The company account: who runs it and who may sign in. */}
              <Grid item xs={12} lg={5}>
                <Stack spacing={small ? 2 : 2.5} sx={{ height: '100%' }}>
                {/* The brand as consumers meet it, following the fields. */}
                <Box sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, p: { xs: 2, md: small ? 2 : 3 } }}>
                  <Typography component="h2" sx={{ fontSize: 20, fontWeight: 300, color: '#16324a', mb: 1.25 }}>How consumers see it</Typography>
                  <Box sx={{ border: '1px solid #d5dde6', borderRadius: '20px', overflow: 'hidden' }}>
                    <Box sx={{ height: small ? 60 : 92, background: details.coverUrl ? `url(${getFileUrl(details.coverUrl)}) center/cover no-repeat, #e4eaf1` : 'linear-gradient(120deg, #2b3a4d 0%, #4a6a8a 60%, #9fb8d6 100%)' }} />
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75, px: 2, py: 1.25 }}>
                      <BrandMark brand={details} name={details.name || brand.name} size={small ? 48 : 60} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap sx={{ fontSize: 17, fontWeight: 400, color: '#1c1c1e', lineHeight: 1.3 }}>{details.name || 'Brand name'}</Typography>
                        {!!details.tagline && <Typography noWrap variant="body2" color="text.secondary">{details.tagline}</Typography>}
                      </Box>
                    </Box>
                    {!!details.detail && <Typography sx={{ px: 2, pb: 1.25, fontSize: 14.5, fontWeight: 300, color: '#1c1c1e', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{details.detail}</Typography>}
                  </Box>
                </Box>
                <Box sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, p: { xs: 2, md: small ? 2 : 3 }, flex: 1 }}>
                  <Typography component="h2" sx={{ fontSize: 20, fontWeight: 300, color: '#16324a' }}>Company account</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: isAdmin ? (small ? 1.5 : 2.5) : 0.5 }}>
                    {isAdmin ? 'Who runs the account and who can sign in as staff.' : 'Managed by Yometel. To change these details, please contact Yometel.'}
                  </Typography>
                  {!isAdmin ? (
                    <FactRows rows={[
                      [BusinessOutlinedIcon, 'Legal name', companyRecord?.name],
                      [CategoryOutlinedIcon, 'Industry', companyRecord?.companyType ? companyTypeLabel(companyRecord.companyType) : ''],
                      [BadgeOutlinedIcon, 'Supervisor', signIn.email],
                      [AlternateEmailIcon, 'Staff emails', (companyRecord?.allowedEmailDomains || []).map((d) => `@${d}`).join(', ')],
                    ]} />
                  ) : (
                  <Stack spacing={small ? 1.5 : 2.25}>
                    <TextField size={fieldSize} select label="Industry" fullWidth value={signIn.companyType}
                      onChange={(e) => setSignIn((s) => ({ ...s, companyType: e.target.value }))}>
                      {COMPANY_TYPES.map((t) => <MenuItem key={t.key} value={t.key}>{t.label}</MenuItem>)}
                    </TextField>
                    <TextField size={fieldSize} label="Supervisor email" fullWidth value={signIn.email} disabled={!isAdmin}
                      onChange={(e) => setSignIn((s) => ({ ...s, email: e.target.value }))}
                      helperText="This person signs in as the company’s Supervisor and manages its staff." />
                    <TextField size={fieldSize} label="Staff email domain" fullWidth value={signIn.allowedEmailDomains} disabled={!isAdmin}
                      onChange={(e) => setSignIn((s) => ({ ...s, allowedEmailDomains: e.target.value }))}
                      helperText={`People with ${signIn.allowedEmailDomains ? `an @${signIn.allowedEmailDomains.split(',')[0].trim()}` : 'this'} email can sign in as staff. Separate several with commas.`} />
                  </Stack>
                  )}
                  {isAdmin && !canEdit && saveBar}
                </Box>
                {!!onOpenProfile && (
                  <Typography variant="body2" color="text.secondary" sx={{ px: 1 }}>
                    Your own name, photo and password are in <Link component="button" type="button" onClick={onOpenProfile} sx={{ fontSize: 'inherit', fontWeight: 'inherit', verticalAlign: 'baseline' }}>Edit profile</Link>.
                  </Typography>
                )}
                </Stack>
              </Grid>

            </Grid>
          )}

          {/* Workflows: in a dialog, opened from the company bar. */}
          {/* From a medium window up the dialog takes the window's height and
              does not scroll itself: only its list of steps does (client
              2026-12-17), the phone preview stays in the middle on the right. */}
          <Dialog open={workflowsOpen} onClose={() => setWorkflowsOpen(false)} maxWidth="lg" fullWidth PaperProps={{ sx: { height: { md: 'calc(100% - 64px)' } } }}>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ flex: 1 }}>
                Workflows
                <Typography variant="body2" color="text.secondary">
                  The steps {isAdmin ? 'this company’s' : 'your company’s'} staff choose from in the app before they capture items, for example “Receiving: Frankfurt DC”.
                </Typography>
              </Box>
              <IconButton onClick={() => setWorkflowsOpen(false)} aria-label="Close"><CloseIcon /></IconButton>
            </DialogTitle>
            <DialogContent dividers sx={{ bgcolor: '#f6f8fb', '.MuiDialogTitle-root + &&': { pt: 0 }, overflowY: { md: 'hidden' }, display: { md: 'flex' }, flexDirection: 'column' }}>
              <ProcessStepsPage embedded token={token} isAdmin={isAdmin} companyId={String(brand.company_id || companyId || '')} />
            </DialogContent>
          </Dialog>

          {tab === 'design' && (
            <Grid container spacing={4}>
              <Grid item xs={12} md={7}>
                <Box sx={{ bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, p: { xs: 2, md: 3 } }}>
                  <DppThemeEditor
                    theme={theme}
                    onChange={(next) => setTheme(normalizeThemeDraft(next))}
                    onSave={saveTheme}
                    onReset={() => setTheme(normalizeDppTheme(brand.dppTheme))}
                    saving={saving === 'theme'}
                    dirty={themeDirty}
                    canEdit={canEdit}
                  />
                </Box>
              </Grid>
              <Grid item xs={12} md={5}>
                <Box sx={{ position: { md: 'sticky' }, top: { md: 0 } }}>
                  {brandProducts.length > 1 && (
                    <TextField
                      select
                      fullWidth
                      label="Preview with"
                      value={previewProduct._id || ''}
                      onChange={(e) => setPreviewId(e.target.value)}
                      sx={{ mb: 2, bgcolor: 'background.paper', borderRadius: 2 }}
                    >
                      {brandProducts.map((p) => <MenuItem key={p._id} value={p._id}>{p.name}</MenuItem>)}
                    </TextField>
                  )}
                  <Box sx={{ width: 340, maxWidth: '100%', height: 640, mx: 'auto', border: '10px solid #1f2430', borderRadius: '34px', overflow: 'hidden', boxShadow: 4 }}>
                    <Suspense fallback={<Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1.5, bgcolor: '#fff' }}><CircularProgress size={28} /><Typography variant="body2" color="text.secondary">Loading the preview…</Typography></Box>}>
                      <div style={{ display: 'contents', ...ORIGINAL_VARS }}><DppPhoneView productInfo={{ ...previewProduct, brandInfo: { ...(previewProduct.brandInfo || {}), ...details } }} theme={theme} /></div>
                    </Suspense>
                  </Box>
                </Box>
              </Grid>
            </Grid>
          )}

        </>
      )}
      <CoverCropDialog
        file={coverFile}
        onCancel={() => setCoverFile(null)}
        onDone={(cut) => { setCoverFile(null); uploadPicked('coverUrl', cut); }}
      />
    </Box>
  );
}
