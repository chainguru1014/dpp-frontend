import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Grid,
  Typography,
  Button,
  TextField,
  MenuItem,
  CircularProgress,
  Stack,
} from '@mui/material';
import { Add, Upload } from '@mui/icons-material';
import { useBackTrail } from '../../utils/pageBack';
import PageHeader from '../../components/PageHeader';
import { BrandPickerGrid, companyOptionsFrom } from '../../components/BrandPicker';
import { notify, notifyError, notifySuccess } from '../../utils/feedbackBus';
import {
  getAdminUserData,
  registerCompany,
  listBrands,
  uploadFile,
  getFileUrl,
} from '../../helper';
import { COMPANY_TYPES } from '../../constants/companyTypes';
import { CROP, cropImage } from '../../components/ImageCrop';

// Companies page (super admin). Every company on Yometel has one brand
// (what consumers see: name, tagline, logo, cover). Open a company to change
// its brand, its account, its workflows and its employees (Company page).

// The built-in platform admin account lives in the Company collection too,
// but it's not a brand and never shows up here — mirrors the isAdmin check
// in features/auth/AuthContext.js.
const isAdminCompany = (c) => c.role === 'super' || c.role === 'admin' || c.name === 'admin';

// How complete a brand profile is (shown as Status).
const PROFILE_KEYS = ['name', 'tagline', 'detail', 'websiteUrl', 'logoUrl', 'coverUrl'];
export const profilePercent = (brand) => {
  if (!brand) return 0;
  const filled = PROFILE_KEYS.filter((k) => String(brand[k] || '').trim()).length;
  return Math.round((filled / PROFILE_KEYS.length) * 100);
};

export const BrandMark = ({ brand, name, size = 44 }) => {
  const logo = brand?.logoUrl;
  const letter = String(brand?.name || name || '?').trim().charAt(0).toUpperCase() || '?';
  return logo ? (
    <Box component="img" alt="" src={getFileUrl(logo)}
      sx={{ display: 'block', width: size, height: size, borderRadius: '50%', objectFit: 'contain', bgcolor: '#fff', border: '1px solid #dfe5ec', p: `${Math.round(size * 0.08)}px`, flex: 'none', boxSizing: 'border-box' }} />
  ) : (
    <Box aria-hidden sx={{ width: size, height: size, borderRadius: '50%', bgcolor: '#16324a', color: '#c9dcef', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Georgia, serif', fontWeight: 300, fontSize: size * 0.46, flex: 'none' }}>
      {letter}
    </Box>
  );
};

// Add a company (super admin), in three short parts: the company, who runs
// it, and how its brand starts out. The Supervisor finishes the rest.
const AddBrandDialog = ({ open, onClose, onCreated }) => {
  const emptyForm = { name: '', companyType: '', email: '', title: '', allowedEmailDomains: '', logo: '' };
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const emailDomain = form.email.includes('@') ? form.email.split('@')[1].trim().toLowerCase() : '';

  const close = () => { if (saving) return; setShowErrors(false); onClose(); };

  const uploadLogo = async (event) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    // Cropped square first.
    const file = await cropImage(picked, CROP.logo);
    if (!file) return;
    setUploading(true);
    const body = new FormData();
    body.append('file', file);
    const url = await uploadFile(body).catch(() => '');
    setUploading(false);
    if (url) setForm((f) => ({ ...f, logo: url }));
    else notifyError('The logo could not be uploaded. Please try another image.');
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.companyType || !emailOk) {
      setShowErrors(true);
      return;
    }
    // A domain is what follows the @ ("hm.com"), never a whole address.
    const domains = form.allowedEmailDomains
      .split(',')
      .map((d) => d.trim().toLowerCase().replace(/^@/, ''))
      .filter(Boolean);
    const badDomain = domains.find((d) => !/^[a-z0-9-]+(.[a-z0-9-]+)+$/.test(d));
    if (badDomain) {
      notify(`“${badDomain}” is not a domain. Enter only the part after the @, for example hm.com.`, 'warning');
      return;
    }
    setSaving(true);
    const doc = await registerCompany({
      name: form.name.trim(),
      companyType: form.companyType,
      email: form.email.trim(),
      title: form.title.trim() || undefined,
      logo: form.logo || undefined,
      allowedEmailDomains: domains,
    });
    setSaving(false);
    if (doc) {
      notifySuccess(`${form.name.trim()} added. ${form.email.trim()} can sign in as its Supervisor.`);
      setForm(emptyForm);
      setShowErrors(false);
      onCreated(doc);
      onClose();
    }
  };

  // A page like the company page (client 2026-12-10): the brand on the
  // left, the company account on the right, Cancel / Add company below.
  if (!open) return null;
  const card = { bgcolor: '#fff', borderRadius: '24px', boxShadow: 1, p: { xs: 2, md: 3 }, height: '100%' };
  return (
    <Box>
      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={7}>
          <Box sx={card}>
            <Typography component="h2" sx={{ fontSize: 20, fontWeight: 300, color: '#16324a' }}>Brand</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>What consumers see on every product of this company. The Supervisor can finish it later.</Typography>
            <Stack direction="row" spacing={2.5} alignItems="flex-start">
              <Button
                component="label"
                disabled={uploading}
                aria-label={form.logo ? 'Replace the logo' : 'Upload a logo'}
                sx={{ width: 96, height: 96, minWidth: 96, borderRadius: '50%', border: '1.5px dashed #9fb0c6', bgcolor: '#f8fafc', flexDirection: 'column', gap: 0.25, p: 0, overflow: 'hidden', flex: 'none' }}
              >
                {uploading ? <CircularProgress size={22} /> : form.logo ? (
                  <Box component="img" alt="Logo" src={getFileUrl(form.logo)} sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                ) : (
                  <><Upload fontSize="small" /><Typography variant="caption">Logo</Typography></>
                )}
                <input type="file" accept="image/*" hidden onChange={uploadLogo} />
              </Button>
              <Stack spacing={2} sx={{ flex: 1, minWidth: 0 }}>
                <TextField label="Company name" required value={form.name} onChange={set('name')} fullWidth autoFocus
                  error={showErrors && !form.name.trim()}
                  helperText={showErrors && !form.name.trim() ? 'Please enter the company name.' : 'The brand starts with this name.'} />
                <TextField label="Short tagline" placeholder='e.g. "Atelier · Paris"' value={form.title} onChange={set('title')} fullWidth inputProps={{ maxLength: 120 }}
                  helperText="The line under the brand name when a product is scanned." />
              </Stack>
            </Stack>
          </Box>
        </Grid>
        <Grid item xs={12} lg={5}>
          <Box sx={card}>
            <Typography component="h2" sx={{ fontSize: 20, fontWeight: 300, color: '#16324a' }}>Company account</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>Who runs the account and who can sign in as staff.</Typography>
            <Stack spacing={2}>
              <TextField select label="Industry" required value={form.companyType} onChange={set('companyType')} fullWidth
                error={showErrors && !form.companyType}
                helperText={showErrors && !form.companyType ? 'Please choose the industry.' : ' '}>
                {COMPANY_TYPES.map((t) => <MenuItem key={t.key} value={t.key}>{t.label}</MenuItem>)}
              </TextField>
              <TextField label="Supervisor email" type="email" required value={form.email} onChange={set('email')} fullWidth
                error={showErrors && !emailOk}
                helperText={showErrors && !emailOk ? 'Please enter a valid email address.' : 'This person signs in as the company’s Supervisor and manages its staff.'} />
              <TextField label="Staff email domain (optional)" value={form.allowedEmailDomains} onChange={set('allowedEmailDomains')} fullWidth
                placeholder={emailDomain ? `e.g. "${emailDomain}"` : 'e.g. "hm.com"'}
                helperText={`Staff with ${emailDomain ? `an @${emailDomain}` : 'the Supervisor’s'} email can always sign in. Add other domains here, separated by commas.`} />
            </Stack>
          </Box>
        </Grid>
      </Grid>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 2.5 }}>
        <Button onClick={close} disabled={saving}>Cancel</Button>
        <Button variant="contained" startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Add />} onClick={handleSave} disabled={saving || uploading}>
          {saving ? 'Adding…' : 'Add company'}
        </Button>
      </Box>
    </Box>
  );
};

// Companies page (super admin): every company as a card, the same cards as
// "Change company" everywhere. Click one to open it (its brand, account,
// workflows and employees).
const CompanyManagementSection = ({ token, onOpenBrand }) => {
  const [companies, setCompanies] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  // Back from Add a company returns to the companies.
  useBackTrail(addOpen, setAddOpen);

  const reload = () => {
    setLoading(true);
    Promise.all([getAdminUserData(), listBrands(token)])
      .then(([data, brandRes]) => {
        setCompanies((data?.companies || []).filter((c) => !isAdminCompany(c)));
        setBrands(brandRes?.brands || []);
      })
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Each company with its brand, as cards (the same on every page).
  const options = useMemo(() => companyOptionsFrom(companies, brands), [companies, brands]);

  return (
    <Box>
      <PageHeader
        title={addOpen ? 'Add a company' : 'Companies'}
        description={addOpen ? 'A business that uses Yometel for its products.' : 'Every business on Yometel. Open one to see its brand, account, workflows and employees.'}
      />
      <AddBrandDialog open={addOpen} onClose={() => setAddOpen(false)} onCreated={reload} />
      {addOpen ? null : loading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, py: 8 }}>
          <CircularProgress />
          <Typography color="text.secondary">Loading companies…</Typography>
        </Box>
      ) : (
        <BrandPickerGrid
          aiPage="companies"
          title="Choose a company"
          options={options}
          selectedId=""
          emptyText="No companies yet. Press “Add company” to add the first one."
          onPick={(id) => {
            const o = options.find((x) => x.id === id);
            if (o && onOpenBrand) onOpenBrand(o.row);
          }}
          actions={(
            <Button variant="contained" startIcon={<Add />} onClick={() => setAddOpen(true)}>
              Add company
            </Button>
          )}
        />
      )}
    </Box>
  );
};

export default CompanyManagementSection;
