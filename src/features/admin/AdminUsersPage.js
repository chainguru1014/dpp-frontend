import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Tooltip,
  CircularProgress,
  useMediaQuery,
} from '@mui/material';
import { createPortal } from 'react-dom';
import AskField from '../../components/AskField';
import { DataGrid } from '@mui/x-data-grid';
import TopPager from '../../components/TopPager';
import { Edit, Refresh, FileDownloadOutlined } from '@mui/icons-material';
import UserEditDialog from '../../components/UserEditDialog';
import { downloadUserData, getAdminUserData, removeUser, updateUserProfile } from '../../helper';
import useFitRows from '../../hooks/useFitRows';
import { GRID_ROW_H, GRID_HEAD_H } from '../../components/tableStyle';
import { confirmAction, notifySuccess } from '../../utils/feedbackBus';
import RemoveButton from '../../components/RemoveButton';

const AdminLoadingOverlay = () => (
  <Box
    sx={{
      width: '100%',
      height: '100%',
      minHeight: 180,
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      alignItems: 'center',
      justifyContent: 'center',
      bgcolor: 'rgba(255,255,255,0.7)',
    }}
  >
    <CircularProgress />
    <Typography variant="body2" color="text.secondary">
      Loading consumers…
    </Typography>
  </Box>
);

const NormalUsersTable = ({ users, loading, onEdit, onDownload, onRemove }) => {
  // As many rows as fit this window (client 2026-12-09): no empty space
  // under the table, no scroll bar.
  const [gridRef, pageSize, rowH] = useFitRows(GRID_ROW_H, 0, 28 + GRID_HEAD_H, 3);
  const [page, setPage] = useState(1);
  // A new search starts on page 1.
  useEffect(() => { setPage(1); }, [users.length]);
  const columns = [
    { field: 'name', headerName: 'Username', flex: 1, minWidth: 120 },
    { field: 'email', headerName: 'Email', flex: 1.5, minWidth: 180 },
    { field: 'firstName', headerName: 'First name', flex: 0.8, minWidth: 115 },
    { field: 'lastName', headerName: 'Last name', flex: 0.8, minWidth: 115 },
    { field: 'country', headerName: 'Country', flex: 0.8, minWidth: 115 },
    // No Phone number and Role columns (client 2026-12-11).
    {
      field: 'actions',
      headerName: 'Actions',
      width: 160,
      sortable: false,
      renderCell: (data) => (
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <Tooltip title="Edit">
            <IconButton aria-label={`Edit ${data.row.name || 'user'}`} onClick={() => onEdit(data.row)} sx={{ color: '#1b4f72' }}>
              <Edit />
            </IconButton>
          </Tooltip>
          {/* A copy of their data, for a GDPR request (2026-12-17). */}
          <Tooltip title="Download data">
            <IconButton aria-label={`Download the data of ${data.row.name || data.row.email || 'this consumer'}`} onClick={() => onDownload(data.row)} sx={{ color: '#1b4f72' }}>
              <FileDownloadOutlined />
            </IconButton>
          </Tooltip>
          {/* onRemove asks first. */}
          <RemoveButton what={data.row.name || 'this consumer'} confirm={false} size="medium" iconSize={22} onRemove={() => onRemove(data.row)} />
        </Box>
      ),
    },
  ];

  return (
    <>
    {/* Pages on top right, like every table (client 2026-12-04). */}
    <TopPager page={page} pageSize={pageSize} total={users.length} onChange={setPage} noun={users.length === 1 ? 'consumer' : 'consumers'} />
    <Box ref={gridRef}>
    <DataGrid
      loading={loading}
      slots={{ loadingOverlay: AdminLoadingOverlay }}
      columns={columns}
      rows={users}
      rowHeight={rowH}
      columnHeaderHeight={GRID_HEAD_H}
      paginationModel={{ page: page - 1, pageSize }}
      onPaginationModelChange={(m) => setPage(m.page + 1)}
      hideFooter
      autoHeight
      // No ⋮ column menus: their room goes to the headings, so "First name",
      // "Last name" and "Country" show in full (client 2026-12-11).
      disableColumnMenu
      sx={{ minHeight: 260, '& .MuiDataGrid-overlayWrapper': { minHeight: 180 } }}
      getRowId={(data) => data._id}
    />
    </Box>
    </>
  );
};

// Normal (consumer) user management. Company management lives on the Staff
// Management page now (see features/admin/CompanyManagementSection.js).
const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [usernameFilter, setUsernameFilter] = useState('');
  const [emailFilter, setEmailFilter] = useState('');
  const [firstNameFilter, setFirstNameFilter] = useState('');
  const [lastNameFilter, setLastNameFilter] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [phoneNumberFilter, setPhoneNumberFilter] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(false);

  // The search in the top bar, as on Products and Employees: type or say
  // the words (client 2026-12-10).
  const wide = useMediaQuery('(min-width:1024px)');
  const [slotEl, setSlotEl] = useState(null);
  useEffect(() => {
    const find = () => setSlotEl(document.getElementById('toolbar-actions'));
    find();
    const t1 = setTimeout(find, 60);
    const t2 = setTimeout(find, 400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const reloadUsers = () => {
    setLoading(true);
    getAdminUserData()
      .then((data) => setUsers(data.users || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reloadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = usernameFilter.trim().toLowerCase();
    if (q) {
      return users.filter((u) => [u.name, u.email, u.firstName, u.lastName, u.country, u.phoneNumber]
        .some((v) => String(v || '').toLowerCase().includes(q)));
    }
    const username = '';
    const email = emailFilter.trim().toLowerCase();
    const firstName = firstNameFilter.trim().toLowerCase();
    const lastName = lastNameFilter.trim().toLowerCase();
    const country = countryFilter.trim().toLowerCase();
    const phoneNumber = phoneNumberFilter.trim().toLowerCase();
    return users.filter((u) => {
      if (username && !(u.name || '').toLowerCase().includes(username)) return false;
      if (email && !(u.email || '').toLowerCase().includes(email)) return false;
      if (firstName && !(u.firstName || '').toLowerCase().includes(firstName)) return false;
      if (lastName && !(u.lastName || '').toLowerCase().includes(lastName)) return false;
      if (country && !(u.country || '').toLowerCase().includes(country)) return false;
      if (phoneNumber && !(u.phoneNumber || '').toLowerCase().includes(phoneNumber)) return false;
      return true;
    });
  }, [users, usernameFilter, emailFilter, firstNameFilter, lastNameFilter, countryFilter, phoneNumberFilter]);

  const handleEditUserSave = async () => {
    if (!editingUser) return;
    const { _id, ...payload } = editingUser;
    await updateUserProfile(_id, payload);
    setEditingUser(null);
    reloadUsers();
  };

  return (
    <>
      {(() => {
        const searchBox = (
          <AskField
            page="consumers"
            canNavigate={false}
            hint="consumers: names, emails, countries, phone numbers"
            placeholder='e.g. "Anna in Germany"'
            ariaLabel="Search consumers"
            value={usernameFilter}
            onChange={setUsernameFilter}
            size="small"
            fitPlaceholder={!!(wide && slotEl)}
            sx={{ width: '100%', maxWidth: 560, flexShrink: 0, '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
          />
        );
        return wide && slotEl ? createPortal(searchBox, slotEl) : <Box sx={{ mb: 2, maxWidth: 460 }}>{searchBox}</Box>;
      })()}
      <NormalUsersTable
        users={filteredUsers}
        loading={loading}
        onEdit={(user) => setEditingUser(user)}
        onDownload={async (user) => {
          if (await downloadUserData(user)) notifySuccess('Data downloaded.');
        }}
        onRemove={async (user) => {
          const sure = await confirmAction({
            title: 'Remove this consumer?',
            message: `${user.name || user.email || 'This consumer'} will be removed with their saved products, requests and notifications; their scans stay for the brands without their name or exact place. This cannot be undone.`,
            confirmText: 'Remove consumer',
            danger: true,
          });
          if (!sure) return;
          await removeUser(user._id);
          notifySuccess('Consumer removed.');
          reloadUsers();
        }}
      />
      <UserEditDialog
        user={editingUser}
        onChange={setEditingUser}
        onClose={() => setEditingUser(null)}
        onSave={handleEditUserSave}
      />
    </>
  );
};

export default AdminUsersPage;
