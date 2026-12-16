import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  IconButton,
  FormHelperText,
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
import SaveIcon from '@mui/icons-material/Save';
import CloseIcon from '@mui/icons-material/Close';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { confirmAction } from '../../utils/feedbackBus';
import { listEmployees, inviteEmployee, updateEmployee, deleteEmployee, getAdminUserData, getCompanyById } from '../../helper';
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

const InviteDialog = ({ open, onClose, onInvited, token, restrictToWorkingEmployee, isAdmin, companyId, fixedCompanyId }) => {
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [employeeType, setEmployeeType] = useState('working_employee');
  const [employeeCode, setEmployeeCode] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [triedSave, setTriedSave] = useState(false);

  // Load the company list (super admin) or the user's own company.
  useEffect(() => {
    if (!open) return;
    setError('');
    setTriedSave(false);
    let alive = true;
    (async () => {
      if (isAdmin) {
        const data = await getAdminUserData();
        const list = (data.companies || []).filter((c) => !isPlatformAdminCompany(c));
        if (!alive) return;
        setCompanies(list);
        // The company chosen on the Employees page, else the last one picked.
        setSelectedCompanyId((prev) => (fixedCompanyId && list.some((c) => String(c._id) === String(fixedCompanyId)) ? String(fixedCompanyId) : list.some((c) => c._id === prev) ? prev : (list.length === 1 ? list[0]._id : '')));
      } else {
        const own = await getCompanyById(companyId);
        if (!alive) return;
        setCompanies(own ? [own] : []);
        setSelectedCompanyId(own?._id || '');
      }
    })();
    return () => { alive = false; };
  }, [open, isAdmin, companyId, fixedCompanyId]);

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
    if (!domainOk) {
      setError(`The email must belong to ${selectedCompany.name}. ${domainHint}.`);
      return;
    }
    if (!name.trim()) {
      setError('Please enter a name. It’s shown on the work steps they record in the app.');
      return;
    }
    setSaving(true);
    const res = await inviteEmployee(token, {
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
    setEmail('');
    setName('');
    setTriedSave(false);
    setEmployeeType('working_employee');
    setEmployeeCode('');
    onInvited();
    onClose();
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        Invite employee
        <IconButton onClick={onClose} color="inherit" aria-label="Close"><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* The company is already chosen (the Employees page, or your own):
            shown as text, not a field (client 2026-12-10). Only the platform
            admin without a company chosen picks one here. */}
        {(!isAdmin || fixedCompanyId) ? (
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
        <TextField
          label="Work email"
          required
          type="email"
          placeholder={companyDomains[0] ? `jane.doe@${companyDomains[0]}` : 'jane.doe@company.com'}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={!!emailError}
          helperText={emailError || (selectedCompany ? `${domainHint}. They get a welcome email${employeeType === 'working_employee' ? ' and sign in on the app with this address and the staff password given in that email' : ' and sign in with a code sent to this address'}.` : 'Choose the company first.')}
          fullWidth
          autoFocus={!isAdmin}
        />
        <TextField
          label="Name"
          required
          placeholder='e.g. "Anna Müller"'
          value={name}
          onChange={(e) => setName(e.target.value)}
          helperText="Shown on the work steps they record in the mobile app."
          fullWidth
        />
        <Box role="radiogroup" aria-label="Role">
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
        {/* No "More options" (employee code) here any more (client 2026-12-11). */}
        {!!error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? 'Sending invitation…' : 'Invite employee'}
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
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({
    email: '',
    name: '',
    employeeType: 'working_employee',
    password: '',
  });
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
      if (q && ![e.email, e.name, e.companyName, e.emailDomain].some((v) => String(v || '').toLowerCase().includes(q))) return false;
      if (email && !(e.email || '').toLowerCase().includes(email)) return false;
      if (name && !(e.name || '').toLowerCase().includes(name)) return false;
      if (company && !(e.companyName || '').toLowerCase().includes(company)) return false;
      if (domain && !(e.emailDomain || '').toLowerCase().includes(domain)) return false;
      if (employeeTypeFilter !== 'all' && (e.employeeType || 'working_employee') !== employeeTypeFilter) return false;
      return true;
    });
  }, [employees, emailFilter, nameFilter, companyFilter, domainFilter, employeeTypeFilter, query]);

  const startEdit = (employee) => {
    setRowError('');
    setEditingId(employee._id);
    setDraft({
      email: employee.email || '',
      name: employee.name || '',
      employeeType: employee.employeeType || 'working_employee',
      password: '',
    });
  };

  const cancelEdit = () => {
    setRowError('');
    setEditingId(null);
  };

  const saveEdit = async (employee) => {
    setRowError('');
    const res = await updateEmployee(token, employee._id, {
      email: draft.email.trim(),
      name: draft.name.trim(),
      employeeType: draft.employeeType,
      // A new password only when one was typed (client 2026-12-16).
      ...(draft.password.trim() ? { password: draft.password.trim() } : {}),
    });
    if (!res.ok) {
      setRowError(res.message || 'The changes could not be saved. Please try again.');
      return;
    }
    setEditingId(null);
    reload();
  };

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

  const columns = [
    {
      field: 'email',
      headerName: 'Work email',
      // Columns share the width, small enough together for a low
      // resolution: no horizontal scroll bar (client 2026-12-11).
      minWidth: 180, flex: 1.3,
      renderCell: (p) =>
        editingId === p.row._id ? (
          <TextField
            size="small"
            fullWidth
            value={draft.email}
            onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
          />
        ) : (
          p.row.email || '—'
        ),
    },
    {
      field: 'name',
      headerName: 'Name',
      minWidth: 130, flex: 1,
      renderCell: (p) =>
        editingId === p.row._id ? (
          <TextField
            size="small"
            fullWidth
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          />
        ) : (
          p.row.name || '—'
        ),
    },
    ...(showCompanyColumn
      ? [{ field: 'companyName', headerName: 'Company', minWidth: 120, flex: 0.8, valueGetter: (p) => p.row.companyName || '—' }]
      : []),
    { field: 'emailDomain', headerName: 'Domain', minWidth: 150, flex: 1 }, // wide enough for the whole domain (client 2026-12-10)
    {
      field: 'employeeType',
      headerName: 'Role',
      minWidth: 130, flex: 0.8,
      renderCell: (p) =>
        editingId === p.row._id ? (
          <Select
            size="small"
            fullWidth
            disabled={restrictToWorkingEmployee}
            value={draft.employeeType}
            onChange={(e) => setDraft((d) => ({ ...d, employeeType: e.target.value }))}
          >
            <MenuItem value="working_employee">Working employee</MenuItem>
            {!restrictToWorkingEmployee && <MenuItem value="supervisor">Supervisor</MenuItem>}
          </Select>
        ) : p.row.employeeType === 'supervisor' ? (
          'Supervisor'
        ) : (
          'Working employee'
        ),
    },
    // Password (client 2026-12-16): the super admin and the Supervisor set a
    // new one here. Passwords are stored scrambled, so the column says
    // whether it is still the default one, the person's own, or not set.
    {
      field: 'password',
      headerName: 'Password',
      minWidth: 130, flex: 0.8,
      sortable: false,
      renderCell: (p) =>
        editingId === p.row._id ? (
          <TextField
            size="small"
            fullWidth
            placeholder="New password"
            autoComplete="new-password"
            inputProps={{ 'aria-label': 'New password (leave empty to keep the current one)' }}
            value={draft.password}
            onChange={(e) => setDraft((d) => ({ ...d, password: e.target.value }))}
          />
        ) : !p.row.hasPassword ? (
          'Not set'
        ) : (
          // Masked, as a password is (client 2026-12-16); which one it is on hover.
          <Tooltip title={p.row.passwordIsDefault ? 'Default password' : 'Own password'}>
            <span aria-label={p.row.passwordIsDefault ? 'Default password' : 'Own password'} style={{ letterSpacing: 2 }}>••••••••</span>
          </Tooltip>
        ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 100,
      sortable: false,
      renderCell: (p) =>
        editingId === p.row._id ? (
          <>
            <IconButton size="small" onClick={() => saveEdit(p.row)} aria-label="Save">
              <SaveIcon fontSize="small" />
            </IconButton>
            <IconButton size="small" onClick={cancelEdit} aria-label="Cancel">
              <CloseIcon fontSize="small" />
            </IconButton>
          </>
        ) : (
          <>
            <IconButton size="small" onClick={() => startEdit(p.row)} aria-label="Edit">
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
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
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
