import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Stack,
  TextField,
  Typography,
  IconButton,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import TopPager from '../../components/TopPager';
import { Delete, Edit, Refresh } from '@mui/icons-material';
import UserEditDialog from '../../components/UserEditDialog';
import { getAdminUserData, removeUser, updateUserProfile } from '../../helper';
import useFitRows from '../../hooks/useFitRows';
import { GRID_ROW_H, GRID_HEAD_H } from '../../components/tableStyle';
import { confirmAction, notifySuccess } from '../../utils/feedbackBus';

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

const NormalUsersTable = ({ users, loading, onEdit, onRemove }) => {
  // As many rows as fit this window (client 2026-12-09): no empty space
  // under the table, no scroll bar.
  const [gridRef, pageSize] = useFitRows(GRID_ROW_H, 0, 28 + GRID_HEAD_H, 3);
  const [page, setPage] = useState(1);
  // A new search starts on page 1.
  useEffect(() => { setPage(1); }, [users.length]);
  const columns = [
    { field: 'name', headerName: 'Username', flex: 1, minWidth: 120 },
    { field: 'email', headerName: 'Email', flex: 1.5, minWidth: 180 },
    { field: 'firstName', headerName: 'First name', flex: 0.8, minWidth: 100 },
    { field: 'lastName', headerName: 'Last name', flex: 0.8, minWidth: 100 },
    { field: 'country', headerName: 'Country', flex: 0.8, minWidth: 100 },
    { field: 'phoneNumber', headerName: 'Phone number', flex: 1, minWidth: 120 },
    { field: 'role', headerName: 'Role', width: 80 },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 110,
      sortable: false,
      renderCell: (data) => (
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <Tooltip title="Edit">
            <IconButton aria-label={`Edit ${data.row.name || 'user'}`} onClick={() => onEdit(data.row)}>
              <Edit />
            </IconButton>
          </Tooltip>
          <Tooltip title="Remove">
            <IconButton aria-label={`Remove ${data.row.name || 'user'}`} color="error" onClick={() => onRemove(data.row)}>
              <Delete />
            </IconButton>
          </Tooltip>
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
      rowHeight={GRID_ROW_H}
      columnHeaderHeight={GRID_HEAD_H}
      paginationModel={{ page: page - 1, pageSize }}
      onPaginationModelChange={(m) => setPage(m.page + 1)}
      hideFooter
      autoHeight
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
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2, flexWrap: 'wrap' }}>
        <TextField
          placeholder="Search by name, email, country or phone"
          inputProps={{ 'aria-label': 'Search consumers' }}
          value={usernameFilter}
          onChange={(e) => setUsernameFilter(e.target.value)}
          sx={{ flex: '1 1 300px', maxWidth: 460, bgcolor: 'background.paper', borderRadius: 2 }}
        />
      </Stack>
      <NormalUsersTable
        users={filteredUsers}
        loading={loading}
        onEdit={(user) => setEditingUser(user)}
        onRemove={async (user) => {
          const sure = await confirmAction({
            title: 'Remove this consumer?',
            message: `${user.name || user.email || 'This consumer'} will be removed. This cannot be undone.`,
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
