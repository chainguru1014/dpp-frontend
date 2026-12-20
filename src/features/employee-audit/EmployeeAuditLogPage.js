import React, { useEffect, useState } from 'react';
import { Box, Typography, CircularProgress } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import TopPager from '../../components/TopPager';
import { TABLE_CARD_SX, GRID_ROW_H, GRID_HEAD_H } from '../../components/tableStyle';
import useFitRows from '../../hooks/useFitRows';
import { getEmployeeAuditLog } from '../../helper';
import { fmtDateTime } from '../../utils/euDate';

// Read-only view of the tamper-evident employee audit trail (see
// backend/models/employeeAuditLogModel.ts). Scoped server-side to the
// logged-in company's own employees (or platform-wide for the "super"
// account) — there is no edit/delete action anywhere in this UI because no
// such endpoint exists on the backend.
//
// `token` must be passed by the caller (a Company/brand token from the admin
// dashboard's "Users" tab, or an Employee's own token from the Staff
// Dashboard) — this component intentionally has no auth context of its own
// so it can be reused from either tree without depending on which provider
// happens to be mounted above it.
const EmployeeAuditLogPage = ({ token, showCompanyColumn, companyId }) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
  // As many rows as fit the window (client 2026-12-09).
  const [gridRef, fitRows, rowH] = useFitRows(GRID_ROW_H, 0, 28 + GRID_HEAD_H, 3);
  // "Show more" adds a screenful (client 2026-12-20): page 1, a bigger limit.
  const [more, setMore] = useState(1);
  useEffect(() => {
    setPaginationModel((m) => (m.pageSize === fitRows ? m : { page: 0, pageSize: fitRows }));
    setMore(1);
  }, [fitRows]);

  useEffect(() => {
    setLoading(true);
    getEmployeeAuditLog(token, { page: 1, limit: paginationModel.pageSize * more, companyId })
      .then((res) => {
        setRows(res.data || []);
        setTotal(res.pagination?.total || 0);
      })
      .finally(() => setLoading(false));
  }, [token, paginationModel, more, companyId]);

  const columns = [
    {
      field: 'createdAt',
      headerName: 'When',
      flex: 1.12, minWidth: 110,
      valueGetter: (p) => (p.row.createdAt ? fmtDateTime(p.row.createdAt) : ''),
    },
    {
      field: 'action',
      headerName: 'What happened',
      flex: 1.00, minWidth: 110,
      // Stored as short codes (login, logout, ...); show them as words.
      valueGetter: (p) => {
        const a = String(p.row.action || '');
        const words = a.replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
        return a === 'login' ? 'Signed in' : a === 'logout' ? 'Signed out' : words.charAt(0).toUpperCase() + words.slice(1);
      },
    },
    { field: 'email', headerName: 'Work email', flex: 1.29, minWidth: 110, valueGetter: (p) => p.row.employee_id?.email || '—' },
    ...(showCompanyColumn
      ? [{
          field: 'companyName',
          headerName: 'Company',
          flex: 0.94, minWidth: 110,
          valueGetter: (p) => p.row.employee_id?.company_id?.name || '—',
        }]
      : []),
    {
      field: 'employeeCode',
      headerName: 'Employee code',
      flex: 0.88, minWidth: 110,
      valueGetter: (p) => p.row.employee_id?.employeeCode || '—',
    },
    // Technical columns only for the platform admin.
    ...(showCompanyColumn
      ? [
          { field: 'ip', headerName: 'IP address', width: 140 },
          {
            field: 'entryHash',
            headerName: 'Tamper check',
            description: 'Each row is chained to the one before it, so edits or deletions would be detectable.',
            flex: 1.12, minWidth: 110,
            valueGetter: (p) => (p.row.entryHash || '').slice(0, 16),
          },
        ]
      : []),
  ];

  return (
    <Box>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        When employees signed in and what they did. This record cannot be edited or deleted.
      </Typography>
      <Box sx={TABLE_CARD_SX} ref={gridRef}>
        <DataGrid
          rowHeight={rowH}
          columnHeaderHeight={GRID_HEAD_H}
          loading={loading}
          columns={columns}
          rows={rows}
          getRowId={(row) => row._id}
          rowCount={total}
          paginationMode="server"
          paginationModel={{ page: 0, pageSize: paginationModel.pageSize * more }}
          hideFooter
          autoHeight
          sx={{ minHeight: 260 }}
          slots={{
            loadingOverlay: () => (
              <Box sx={{ display: 'flex', justifyContent: 'center', pt: 4 }}>
                <CircularProgress />
              </Box>
            ),
          }}
        />
      </Box>
      <TopPager page={more} pageSize={paginationModel.pageSize} total={total} onChange={setMore} noun="sign-ins" />
    </Box>
  );
};

export default EmployeeAuditLogPage;
