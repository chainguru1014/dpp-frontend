import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Avatar,
  ButtonBase,
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Alert,
  IconButton,
  Tooltip,
  useMediaQuery,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { createPortal } from 'react-dom';
import AskField from '../../components/AskField';
import TopPager from '../../components/TopPager';
import useFitRows from '../../hooks/useFitRows';
import { TABLE_CARD_SX, GRID_ROW_H, GRID_HEAD_H } from '../../components/tableStyle';
import EditIcon from '@mui/icons-material/Edit';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import { CROP, cropImage } from '../../components/ImageCrop';
import { LINKEDIN_HINT, linkedinProblem, readAsDataUrl, whatsappProblem } from '../profile/contact';
import CloseIcon from '@mui/icons-material/Close';
import { confirmAction } from '../../utils/feedbackBus';
import { listEmployees, inviteEmployee, updateEmployee, deleteEmployee, getAdminUserData, getCompanyById, getSizedFileUrl } from '../../helper';
import RemoveButton from '../../components/RemoveButton';

// Admin-provisioning UI for the employee/staff route (backend/controllers/employeeController.ts).
// This is the only place a staff account gets created — employeeAuthController.otpRequest
// refuses to send a sign-in code to anyone not added here first, so a company
// admin must invite each employee by their real corporate email up front.
// The company is chosen at the top of the dialog: the super admin picks any
// registered company; a Supervisor / company account sees only their own.
// The email must end with one of that company's domains (checked here and
// again by the backend).
const isPlatformAdminCompany = (c) => c.role === 'super' || c.role === 'admin' || c.name === 'admin';
const emailDomainOf = (value) => String(value || '').trim().toLowerCase().split('@')[1] || '';

// `employee`: that person's details are changed instead (client 2026-12-24:
// photo, name, employee ID, email, LinkedIn and WhatsApp on both).
const InviteDialog = ({ open, onClose, onInvited, employee = null, token, restrictToWorkingEmployee, isAdmin, companyId, fixedCompanyId }) => {
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [employeeType, setEmployeeType] = useState('working_employee');
  const [employeeCode, setEmployeeCode] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [password, setPassword] = useState('');
  // photo: a new picture (data URL), '' = remove it, undefined = unchanged.
  const [photo, setPhoto] = useState(undefined);
  const photoInput = useRef(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [triedSave, setTriedSave] = useState(false);

  // Load the company list (super admin) or the user's own company.
  useEffect(() => {
    if (!open) return;
    setError('');
    setTriedSave(false);
    setEmail(employee?.email || '');
    setName(employee?.name || '');
    setEmployeeType(employee?.employeeType || 'working_employee');
    setEmployeeCode(employee?.employeeCode || '');
    setLinkedin(employee?.linkedin || '');
    setWhatsapp(employee?.whatsapp || '');
    setPassword('');
    setPhoto(undefined);
    let alive = true;
    (async () => {
      if (isAdmin) {
        const data = await getAdminUserData();
        const list = (data.companies || []).filter((c) => !isPlatformAdminCompany(c));
        if (!alive) return;
        setCompanies(list);
        // The company chosen on the Employees page, else the last one picked.
        setSelectedCompanyId((prev) => (employee && list.some((c) => String(c._id) === String(employee.company_id)) ? String(employee.company_id) : fixedCompanyId && list.some((c) => String(c._id) === String(fixedCompanyId)) ? String(fixedCompanyId) : list.some((c) => c._id === prev) ? prev : (list.length === 1 ? list[0]._id : '')));
      } else {
        const own = await getCompanyById(companyId);
        if (!alive) return;
        setCompanies(own ? [own] : []);
        setSelectedCompanyId(own?._id || '');
      }
    })();
    return () => { alive = false; };
  }, [open, isAdmin, companyId, fixedCompanyId, employee]);

  const selectedCompany = companies.find((c) => c._id === selectedCompanyId) || null;
  const companyDomains = (selectedCompany?.allowedEmailDomains || []).map((d) => String(d).toLowerCase());
  const typedDomain = emailDomainOf(email);
  const emailFormatOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const domainOk = !!selectedCompany && companyDomains.includes(typedDomain);
  const domainHint = companyDomains.length
    ? `Must end with ${companyDomains.map((d) => `@${d}`).join(' or ')}`
    : 'This company has no domain yet. Add one on the Companies page first.';
  const emailError = (triedSave || (email.includes('@') && typedDomain.includes('.')))
    ? (!email.trim() ? 'Please enter their work email.'
      : !emailFormatOk ? 'Please enter a full email address, for example jane@company.com.'
        : selectedCompany && !domainOk ? `This email doesn't match ${selectedCompany.name}. ${domainHint}.` : '')
    : '';

  const picture = photo === undefined ? (employee?.avatar ? getSizedFileUrl(employee.avatar, 96) : '') : photo;
  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const cut = await cropImage(file, CROP.avatar);
    if (cut) setPhoto(await readAsDataUrl(cut));
  };

  const handleSave = async () => {
    setError('');
    setTriedSave(true);
    if (!selectedCompany) {
      setError('Please choose the company this person works for.');
      return;
    }
    if (!emailFormatOk) {
      setError('Please enter a full work email address, for example jane@company.com.');
      return;
    }
    if (!domainOk && email.trim() !== (employee?.email || '')) {
      setError(`The email must belong to ${selectedCompany.name}. ${domainHint}.`);
      return;
    }
    if (!name.trim()) {
      setError('Please enter a name. It’s shown on the work steps they record in the app.');
      return;
    }
    if (linkedinProblem(linkedin) || whatsappProblem(whatsapp)) return;
    setSaving(true);
    const extra = { linkedin: linkedin.trim(), whatsapp: whatsapp.trim(), ...(photo !== undefined ? { photo } : {}) };
    const res = employee ? await updateEmployee(token, employee._id, {
      email: email.trim(), name: name.trim(), employeeType, employeeCode: employeeCode.trim(), ...extra,
      // A new password only when one was typed (client 2026-12-16).
      ...(password.trim() ? { password: password.trim() } : {}),
    }) : await inviteEmployee(token, {
      ...extra,
      // The super admin's chosen company; a Supervisor's own company is
      // always used by the backend anyway.
      company_id: isAdmin ? selectedCompany._id : undefined,
      email: email.trim(),
      name: name.trim(),
      employeeType,
      employeeCode: employeeCode.trim() || undefined,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    onInvited();
    onClose();
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="md">
      <DialogTitle>
        {employee ? 'Edit employee' : 'Invite employee'}
        <IconButton onClick={onClose} color="inherit" aria-label="Close"><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* The company is already chosen (the Employees page, or your own):
            shown as text, not a field (client 2026-12-10). Only the platform
            admin without a company chosen picks one here. */}
        {(!isAdmin || fixedCompanyId || employee) ? (
          <Box sx={{ px: 1.75, py: 1.25, borderRadius: '14px', bgcolor: '#f4f7fb' }}>
            <Typography variant="caption" color="text.secondary">Company</Typography>
            <Typography sx={{ fontSize: 16, color: '#16324a' }}>
              {selectedCompany ? selectedCompany.name : '—'}
              {selectedCompany && (selectedCompany.allowedEmailDomains || []).length ? (
                <Typography component="span" color="text.secondary" sx={{ fontSize: 14 }}>{`  ·  @${selectedCompany.allowedEmailDomains.join(', @')}`}</Typography>
              ) : null}
            </Typography>
          </Box>
        ) : (
        <TextField
          select
          label="Company"
          required
          value={selectedCompanyId}
          onChange={(e) => setSelectedCompanyId(e.target.value)}
          error={triedSave && !selectedCompany}
          helperText={companies.length ? 'The company this person works for.' : 'No companies yet. Please add one on the Companies page first.'}
          fullWidth
          SelectProps={{ displayEmpty: true }}
          InputLabelProps={{ shrink: true }}
        >
          <MenuItem value="" disabled>Choose a company</MenuItem>
          {companies.map((c) => (
            <MenuItem key={c._id} value={c._id}>
              {c.name}{(c.allowedEmailDomains || []).length ? `  (@${c.allowedEmailDomains.join(', @')})` : ''}
            </MenuItem>
          ))}
        </TextField>
        )}
        {/* Photo, name, employee ID, email, then the two optional links. */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '116px minmax(0,1fr) minmax(0,1fr)' }, columnGap: 2, rowGap: 2, alignItems: 'start', pt: 0.75 }}>
          <Box sx={{ gridRow: { sm: 'span 2' }, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
            <ButtonBase onClick={() => photoInput.current?.click()} aria-label={picture ? 'Change profile photo' : 'Add a profile photo'}
              sx={{ width: 96, height: 96, borderRadius: '50%', position: 'relative', border: picture ? '1px solid #dfe5ec' : '1.5px dashed #9fb2c4', bgcolor: '#f4f7fb', '&:hover': { bgcolor: '#e8f1fa' }, '&:focus-visible': { outline: '2px solid #1b4f72', outlineOffset: 2 } }}>
              {picture ? <Box component="img" src={picture} alt="" sx={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} /> : <PersonOutlineIcon sx={{ fontSize: 46, color: '#8fa3b5' }} />}
              <Box sx={{ position: 'absolute', right: -2, bottom: -2, width: 32, height: 32, borderRadius: '50%', bgcolor: '#1b4f72', color: '#fff', border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><PhotoCameraOutlinedIcon sx={{ fontSize: 17 }} /></Box>
            </ButtonBase>
            {picture
              ? <Button size="small" onClick={() => setPhoto('')}>Remove</Button>
              : <Typography sx={{ fontSize: 13, color: '#5f6b7a', textAlign: 'center' }}>Photo (optional)</Typography>}
            <input ref={photoInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pickPhoto} />
          </Box>
          <TextField
            label="Name"
            required
            placeholder="Anna Müller"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={triedSave && !name.trim()}
            helperText="Shown on the work steps they record."
            fullWidth
            autoFocus={!isAdmin}
          />
          <TextField
            label="Employee ID"
            placeholder="E-1024"
            value={employeeCode}
            onChange={(e) => setEmployeeCode(e.target.value)}
            inputProps={{ maxLength: 60 }}
            helperText="Your company’s own number for them."
            fullWidth
          />
          <TextField
            label="Email address"
            required
            type="email"
            placeholder={companyDomains[0] ? `anna@${companyDomains[0]}` : 'anna@company.com'}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={!!emailError}
            helperText={emailError || (selectedCompany ? `${domainHint}.${employee ? '' : ' They get a welcome email that explains how to sign in.'}` : 'They get a welcome email that explains how to sign in.')}
            fullWidth
            sx={{ gridColumn: { sm: 'span 2' } }}
          />
          <TextField
            label="LinkedIn URL (optional)"
            type="url"
            placeholder={LINKEDIN_HINT}
            value={linkedin}
            onChange={(e) => setLinkedin(e.target.value)}
            error={triedSave && !!linkedinProblem(linkedin)}
            helperText={triedSave ? linkedinProblem(linkedin) : ''}
            InputLabelProps={{ shrink: true }}
            fullWidth
            sx={{ gridColumn: { sm: '1 / span 2' } }}
          />
          <TextField
            label="Mobile number for WhatsApp (optional)"
            type="tel"
            placeholder="+31612345678"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            error={triedSave && !!whatsappProblem(whatsapp)}
            helperText={(triedSave && whatsappProblem(whatsapp)) || ''}
            InputLabelProps={{ shrink: true }}
            fullWidth
          />
          {employee && (
            <TextField label="New password (optional)" placeholder="Leave empty to keep the current one" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} InputLabelProps={{ shrink: true }} fullWidth sx={{ gridColumn: { sm: '1 / -1' } }} />
          )}
        </Box>
        {/* A Supervisor adds working employees only: nothing to choose. */}
        <Box role="radiogroup" aria-label="Role" sx={{ display: restrictToWorkingEmployee ? 'none' : 'block' }}>
          <Typography sx={{ fontWeight: 300, color: '#16324a', mb: 1 }}>Role</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
            {[
              ['working_employee', 'Working employee', 'Uses the mobile app to capture, inspect and ship.'],
              ['supervisor', 'Supervisor', 'Also manages products and staff on this website.'],
            ].filter(([key]) => key === 'working_employee' || !restrictToWorkingEmployee).map(([key, label, sub]) => {
              const on = employeeType === key;
              return (
                <Box
                  key={key}
                  component="button"
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setEmployeeType(key)}
                  sx={{ textAlign: 'left', p: 1.75, borderRadius: '24px', cursor: 'pointer', font: 'inherit', border: '1.5px solid', borderColor: on ? '#1b4f72' : '#dfe5ec', bgcolor: on ? '#eef5fd' : '#fff', color: '#16324a' }}
                >
                  <Typography sx={{ fontWeight: 300 }}>{label}</Typography>
                  <Typography variant="body2" color="text.secondary">{sub}</Typography>
                </Box>
              );
            })}
          </Box>
        </Box>
        {!!error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {employee ? (saving ? 'Saving…' : 'Save changes') : (saving ? 'Sending invitation…' : 'Invite employee')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const EmployeeRosterPage = ({ inviteRequested = false, onInviteOpened, token, showCompanyColumn, restrictToWorkingEmployee, companyId, isAdmin = showCompanyColumn, filterCompanyId }) => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  // The page header's "Invite employee" button.
  // (once per press, so it never reopens when the list is shown again).
  useEffect(() => {
    if (!inviteRequested) return;
    setInviteOpen(true);
    if (onInviteOpened) onInviteOpened();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inviteRequested]);
  const [editing, setEditing] = useState(null);
  const [rowError, setRowError] = useState('');
  // One search box (name, email, domain, brand) and a Role filter.
  const [query, setQuery] = useState('');
  const wide = useMediaQuery('(min-width:1024px)');
  const [slotEl, setSlotEl] = useState(null);
  useEffect(() => {
    const find = () => setSlotEl(document.getElementById('toolbar-actions'));
    find();
    const t1 = setTimeout(find, 60);
    const t2 = setTimeout(find, 400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  const searchHint = showCompanyColumn ? 'e.g. "Anna at Vellacorte"' : 'e.g. "Anna"';
  const searchBox = (
    <AskField
      page="employees"
      canNavigate={false}
      hint="employees: names, emails, domains"
      placeholder={searchHint}
      ariaLabel="Search employees"
      value={query}
      onChange={setQuery}
      size="small"
      fitPlaceholder={!!(wide && slotEl)}
      sx={{ width: '100%', maxWidth: 560, flexShrink: 0, '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
    />
  );
  const [emailFilter] = useState('');
  const [nameFilter] = useState('');
  const [companyFilter] = useState('');
  const [domainFilter] = useState('');
  const [employeeTypeFilter, setEmployeeTypeFilter] = useState('all');
  const [rosterPage, setRosterPage] = useState(1);
  // As many employees a page as fit the window (client 2026-12-09).
  const [rosterRef, ROSTER_PAGE, rosterRowH] = useFitRows(GRID_ROW_H, 0, 28 + GRID_HEAD_H, 3);
  useEffect(() => { setRosterPage(1); }, [ROSTER_PAGE]);
  // A new search or role filter starts on page 1.
  useEffect(() => { setRosterPage(1); }, [query, employeeTypeFilter]);

  const reload = () => {
    setLoading(true);
    listEmployees(token, filterCompanyId)
      .then(setEmployees)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, filterCompanyId]);

  const filteredEmployees = useMemo(() => {
    const email = emailFilter.trim().toLowerCase();
    const name = nameFilter.trim().toLowerCase();
    const company = companyFilter.trim().toLowerCase();
    const domain = domainFilter.trim().toLowerCase();
    const q = query.trim().toLowerCase();
    return employees.filter((e) => {
      if (q && ![e.email, e.name, e.companyName, e.emailDomain, e.employeeCode].some((v) => String(v || '').toLowerCase().includes(q))) return false;
      if (email && !(e.email || '').toLowerCase().includes(email)) return false;
      if (name && !(e.name || '').toLowerCase().includes(name)) return false;
      if (company && !(e.companyName || '').toLowerCase().includes(company)) return false;
      if (domain && !(e.emailDomain || '').toLowerCase().includes(domain)) return false;
      if (employeeTypeFilter !== 'all' && (e.employeeType || 'working_employee') !== employeeTypeFilter) return false;
      return true;
    });
  }, [employees, emailFilter, nameFilter, companyFilter, domainFilter, employeeTypeFilter, query]);

  const handleRemove = async (employee) => {
    const sure = await confirmAction({
      title: 'Remove this employee?',
      message: `${employee.name || employee.email || 'This person'} will no longer be able to sign in. Their past scan records stay in Staff scan records.`,
      confirmText: 'Remove',
      danger: true,
    });
    if (!sure) return;
    setRowError('');
    const res = await deleteEmployee(token, employee._id);
    if (!res.ok) {
      setRowError(res.message || 'The employee could not be removed. Please try again.');
      return;
    }
    reload();
  };

  // A small link icon that opens in a new tab.
  const outLink = (href, label, Icon) => (
    <Tooltip title={label}>
      <IconButton size="small" component="a" href={href} target="_blank" rel="noopener noreferrer" aria-label={label} sx={{ color: '#1b4f72' }}><Icon fontSize="small" /></IconButton>
    </Tooltip>
  );
  const columns = [
    {
      field: 'name',
      headerName: 'Name',
      minWidth: 170, flex: 1.2,
      renderCell: (p) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
          <Avatar src={p.row.avatar ? getSizedFileUrl(p.row.avatar, 34) : undefined} alt="" sx={{ width: 34, height: 34, fontSize: 15, fontWeight: 300, bgcolor: '#e8f1fa', color: '#1b4f72', border: '1px solid #dfe5ec' }}>{(p.row.name || p.row.email || '?')[0].toUpperCase()}</Avatar>
          <span>{p.row.name || '—'}</span>
        </Box>
      ),
    },
    { field: 'employeeCode', headerName: 'Employee ID', minWidth: 110, flex: 0.6, valueGetter: (p) => p.row.employeeCode || '—' },
    // Columns share the width, small enough together for a low resolution:
    // no horizontal scroll bar (client 2026-12-11).
    { field: 'email', headerName: 'Email address', minWidth: 210, flex: 2, valueGetter: (p) => p.row.email || '—' },
    ...(showCompanyColumn
      ? [{ field: 'companyName', headerName: 'Company', minWidth: 120, flex: 0.8, valueGetter: (p) => p.row.companyName || '—' }]
      : []),
    { field: 'employeeType', headerName: 'Role', minWidth: 158, flex: 0.7, valueGetter: (p) => (p.row.employeeType === 'supervisor' ? 'Supervisor' : 'Working employee') },
    {
      field: 'contact',
      headerName: 'Contact',
      width: 96,
      sortable: false,
      renderCell: (p) => (p.row.linkedin || p.row.whatsappUrl ? (
        <>
          {!!p.row.linkedin && outLink(p.row.linkedin, 'Open LinkedIn profile', LinkedInIcon)}
          {!!p.row.whatsappUrl && outLink(p.row.whatsappUrl, 'Open WhatsApp chat', WhatsAppIcon)}
        </>
      ) : '—'),
    },
    // Password (client 2026-12-16): the super admin and the Supervisor set a
    // new one with Edit. Passwords are stored scrambled, so the column says
    // whether it is still the default one, the person's own, or not set.
    {
      field: 'password',
      headerName: 'Password',
      minWidth: 100, flex: 0.5,
      sortable: false,
      renderCell: (p) => (!p.row.hasPassword ? 'Not set' : (
        <Tooltip title={p.row.passwordIsDefault ? 'Default password' : 'Own password'}>
          <span aria-label={p.row.passwordIsDefault ? 'Default password' : 'Own password'} style={{ letterSpacing: 2 }}>••••••••</span>
        </Tooltip>
      )),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 100,
      sortable: false,
      renderCell: (p) => (
        <>
          <IconButton size="small" onClick={() => { setRowError(''); setEditing(p.row); }} aria-label="Edit">
            <EditIcon fontSize="small" />
          </IconButton>
          {/* handleRemove asks first. */}
          <RemoveButton what="this employee" confirm={false} onRemove={() => handleRemove(p.row)} />
        </>
      ),
    },
  ];

  return (
    <Box>
      {!!rowError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setRowError('')}>
          {rowError}
        </Alert>
      )}
      {/* The search in the top bar, left of the bell, like the product and
          company choosers (client 2026-12-09); no Role filter. */}
      {wide && slotEl ? createPortal(searchBox, slotEl) : <Box sx={{ mb: 2, maxWidth: 460 }}>{searchBox}</Box>}
      <TopPager page={rosterPage} pageSize={ROSTER_PAGE} total={filteredEmployees.length} onChange={setRosterPage} noun={filteredEmployees.length === 1 ? 'employee' : 'employees'} />
      {/* No empty white table (client 2026-12-09): a short line instead. */}
      {!loading && filteredEmployees.length === 0 && (
        <Box sx={{ bgcolor: '#fff', borderRadius: '24px', px: 3, py: 3, textAlign: 'center' }}>
          <Typography color="text.secondary">{query.trim() ? 'No employee matches your search.' : 'No employees yet. Please invite one with Invite employee.'}</Typography>
        </Box>
      )}
      <Box sx={{ ...TABLE_CARD_SX, ...(!loading && filteredEmployees.length === 0 ? { display: 'none' } : {}) }} ref={rosterRef}>
        <DataGrid
          loading={loading}
          columns={columns}
          rows={filteredEmployees}
          getRowId={(row) => row._id}
          autoHeight
          rowHeight={rosterRowH}
          columnHeaderHeight={GRID_HEAD_H}
          paginationModel={{ page: rosterPage - 1, pageSize: ROSTER_PAGE }}
          pageSizeOptions={[ROSTER_PAGE]}
          onPaginationModelChange={(m) => setRosterPage(m.page + 1)}
          hideFooter
          // No ⋮ column menus: their room goes to the headings.
          disableColumnMenu
        />
      </Box>
      <InviteDialog
        open={inviteOpen || !!editing}
        employee={editing}
        onClose={() => { setInviteOpen(false); setEditing(null); }}
        onInvited={reload}
        token={token}
        restrictToWorkingEmployee={restrictToWorkingEmployee}
        isAdmin={isAdmin}
        companyId={companyId}
        fixedCompanyId={filterCompanyId}
      />
    </Box>
  );
};

export default EmployeeRosterPage;
