import React, { useEffect, useMemo, useState } from 'react';
import { useBackTrail } from '../../utils/pageBack';
import TopPager from '../../components/TopPager';
import { TABLE_CARD_SX } from '../../components/tableStyle';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  CircularProgress,
  Button,
  ButtonBase,
} from '@mui/material';
import { getAdminUserData, getCaptures, listBrands, listEmployees } from '../../helper';
import { BrandBar, BrandPickerGrid, companyOptionsFrom } from '../../components/BrandPicker';
import PageHeader from '../../components/PageHeader';
import AskField from '../../components/AskField';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import FlagIcon from '@mui/icons-material/Flag';
import useSmallLaptop from '../../hooks/useSmallLaptop';
import useFitRows from '../../hooks/useFitRows';
import { processStepTypeLabel } from '../../utils/processStepTypes';
import { pageCompanyChoice, rememberPageCompany } from '../../utils/selectionMemory';
import { fmtDateTime } from '../../utils/euDate';

const dayKey = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const dateKeyForToday = () => dayKey(new Date());
// The record's day in the viewer's own time zone, as the When column shows
// it (EU time zones, 2026-12-17); the stored dateKey is the phone's or the
// server's day and can differ around midnight.
const recordDay = (doc) => {
  const d = doc?.capturedAt ? new Date(doc.capturedAt) : null;
  return d && !Number.isNaN(d.getTime()) ? dayKey(d) : doc?.dateKey;
};

const employeeLabel = (e) => e.name || e.employeeCode || (e.email ? e.email.split('@')[0] : 'Unknown');

// Capture activity dashboard + full history list. A Supervisor / Company
// account sees its own company (GET /captures is scoped server-side); the
// super admin (isAdmin) first chooses a company (cards, as on Companies;
// client 2026-11-28), then sees that company's records only.
// The per-employee list is the company's normal staff (working employees,
// never Supervisors) — including anyone with zero captures so far.
// selfEmployee ({ _id, name, company_id }) — set for a working employee,
// who only sees their own captures and isn't allowed to list the roster.
const CODE_TYPE_LABEL = { qr: 'QR', barcode: 'Barcode', gs1dl: 'GS1 Digital Link', nfc: 'NFC', rfid: 'RFID' };

const CaptureHistoryPage = ({ token, isAdmin = false, selfEmployee = null }) => {
  const [docs, setDocs] = useState([]);
  const [employees, setEmployees] = useState([]);
  // Supervisors' ids: their own captures are not listed per person.
  const [supervisorIds, setSupervisorIds] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [workerFilter, setWorkerFilter] = useState('all');
  // Super admin: '' until a company is chosen. Others: their own ('all' = what the server returns).
  // Super admin: the company last chosen on any page (client 2026-11-30).
  // Super admin: as this page was left last time (client 2026-12-04).
  const [companyFilter, setCompanyFilter] = useState(isAdmin ? (pageCompanyChoice('workRecords') || '') : 'all');
  useEffect(() => { if (isAdmin) rememberPageCompany('workRecords', companyFilter); }, [isAdmin, companyFilter]);
  // Back in the top bar: from a company to Choose a company (client 2026-12-09).
  // A company chosen here: Back returns to the chooser; one handed over by
  // another page (e.g. a company's Scan records): Back returns there.
  useBackTrail(companyFilter, setCompanyFilter, isAdmin);
  const [pickOptions, setPickOptions] = useState([]);
  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([listBrands(token), getAdminUserData()]).then(([res, admin]) => {
      setPickOptions(companyOptionsFrom(admin?.companies || [], res?.brands || []));
    }).catch(() => {});
  }, [isAdmin, token]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [tablePage, setTablePage] = useState(0);
  const [ask, setAsk] = useState('');
  // Small laptops: two a page and shorter cards above (client 2026-12-05).
  const small = useSmallLaptop();
  // As many rows as fit the window (client 2026-12-09): no space under the
  // table, no scroll bar. Rows are one line, 50 px; the names 46.
  const [tableRef, rowsPerPage, rowH] = useFitRows(50, 0, 28 + 46, 2);
  useEffect(() => { setTablePage(0); }, [rowsPerPage]);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getCaptures(token, { mine: !!selfEmployee }),
      selfEmployee ? Promise.resolve([selfEmployee]) : listEmployees(token),
    ])
      .then(([captureDocs, staff]) => {
        setDocs(captureDocs);
        const isSupervisor = (e) => /supervisor/i.test(String(e?.employeeType || ''));
        setEmployees((staff || []).filter((e) => !isSupervisor(e)));
        setSupervisorIds(new Set((staff || []).filter(isSupervisor).map((e) => String(e._id))));
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, selfEmployee?._id]);

  const todayKey = dateKeyForToday();


  const inCompany = (companyId) => companyFilter === 'all' || String(companyId) === companyFilter;
  const companyDocs = useMemo(() => docs.filter((d) => inCompany(d.company_id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [docs, companyFilter]);

  const byWorker = useMemo(() => {
    const stats = new Map();
    companyDocs.forEach((doc) => {
      const key = String(doc.employee_id || '');
      if (!stats.has(key)) stats.set(key, { total: 0, today: 0 });
      const entry = stats.get(key);
      entry.total += 1;
      if (recordDay(doc) === todayKey) entry.today += 1;
    });
    const current = employees
      .filter((e) => inCompany(e.company_id))
      .map((e) => ({
        id: String(e._id),
        label: employeeLabel(e),
        companyName: e.companyName || '',
        total: stats.get(String(e._id))?.total || 0,
        today: stats.get(String(e._id))?.today || 0,
      }));
    // Captures by staff who have since been removed from the roster — listed
    // too (marked "removed") so the per-employee totals add up to the total.
    const currentIds = new Set(current.map((w) => w.id));
    const removed = new Map();
    companyDocs.forEach((doc) => {
      const key = String(doc.employee_id || '');
      if (!key || currentIds.has(key) || removed.has(key) || supervisorIds.has(key)) return;
      removed.set(key, {
        id: key,
        label: `${doc.workerLabel || 'Unknown'} (removed)`,
        companyName: doc.companyName || '',
        removed: true,
        total: stats.get(key)?.total || 0,
        today: stats.get(key)?.today || 0,
      });
    });
    return [...current, ...removed.values()]
      .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyDocs, employees, supervisorIds, companyFilter, todayKey]);

  const maxTotal = Math.max(1, ...byWorker.map((w) => w.total));
  const todayCount = companyDocs.filter((d) => recordDay(d) === todayKey).length;

  const filteredDocs = useMemo(() => {
    const list = workerFilter === 'all' ? companyDocs : companyDocs.filter((d) => String(d.employee_id) === workerFilter);
    return [...list].sort((a, b) => new Date(b.capturedAt) - new Date(a.capturedAt));
  }, [companyDocs, workerFilter]);

  if (loading) {
    return (
      <Box>
        <PageHeader
          title={selfEmployee ? 'My scan records' : 'Staff scan records'}
          description={selfEmployee
            ? 'Scans you recorded with the mobile app.'
            : 'Scans your employees recorded with the mobile app, per employee.'}
        />
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 6 }}>
          <CircularProgress aria-label="Loading scan records" />
        </Box>
      </Box>
    );
  }

  const colCount = 6;
  const selfOnly = !!selfEmployee;

  // Date range + paging for the history table (it used to list every
  // capture ever made on one endless page).
  const inRange = (d) => {
    const when = new Date(d.capturedAt);
    if (dateFrom && when < new Date(`${dateFrom}T00:00:00`)) return false;
    if (dateTo && when > new Date(`${dateTo}T23:59:59`)) return false;
    return true;
  };
  const rangedDocs = filteredDocs.filter(inRange);
  // "Show more" adds a screenful (client 2026-12-20): the first ones, growing.
  const pageDocs = rangedDocs.slice(0, (tablePage + 1) * rowsPerPage);

  const Stat = ({ label, value }) => (
    <Paper variant="outlined" sx={{ p: small ? 1 : 2, textAlign: 'center', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <Typography sx={{ fontSize: small ? '1.45rem' : '1.8rem', fontWeight: 300, color: 'primary.main', lineHeight: 1.2 }}>{value}</Typography>
      <Typography color="text.secondary">{label}</Typography>
    </Paper>
  );

  // The top bar box: dates and the person (choices = the people listed).
  const askFields = [
    { key: 'dates', label: 'Date range', type: 'daterange' },
    ...(selfOnly ? [] : [{ key: 'person', label: 'Employee', type: 'choice', options: byWorker.map((w) => ({ key: w.id, label: w.label })) }]),
  ];
  const applyAsk = (r) => {
    setDateFrom(r.from || '');
    setDateTo(r.to || '');
    if (!selfOnly) setWorkerFilter(r.person && byWorker.some((w) => w.id === r.person) ? r.person : 'all');
    setTablePage(0);
  };
  const clearAsk = () => { setAsk(''); setDateFrom(''); setDateTo(''); setWorkerFilter('all'); setTablePage(0); };
  const personName = workerFilter !== 'all' ? (byWorker.find((w) => w.id === workerFilter)?.label || '') : '';
  const filterSummary = [
    personName,
    dateFrom && dateTo ? `${dateFrom} to ${dateTo}` : dateFrom ? `from ${dateFrom}` : dateTo ? `until ${dateTo}` : '',
  ].filter(Boolean).join(' · ');

  return (
    <Box>
      <PageHeader
        title={selfOnly ? 'My scan records' : 'Staff scan records'}
        description={selfOnly
          ? 'Scans you recorded with the mobile app.'
          : 'Scans your employees recorded with the mobile app, per employee.'}
        // One box in the top bar, typed or said (client 2026-12-10): the
        // dates and the person, read by the AI.
        actions={isAdmin && !companyFilter ? null : (
          <AskField
            value={ask}
            onChange={setAsk}
            placeholder={selfOnly ? 'e.g. "last week"' : 'e.g. "Anna, last week"'}
            ariaLabel="Filter the scan records"
            canNavigate={false}
            size="small"
            fitPlaceholder
            filterFields={askFields}
            onFilters={applyAsk}
            sx={{ '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
          />
        )}
      />

      {isAdmin && !companyFilter ? (
        <BrandPickerGrid
          aiPage="captureHistory"
          title="Choose a company to see its scan records"
          options={pickOptions.map((o) => {
            const n = docs.filter((d) => String(d.company_id) === o.id).length;
            return { ...o, info: `${n} ${n === 1 ? 'scan record' : 'scan records'}` };
          })}
          selectedId=""
          onPick={(id) => { setCompanyFilter(String(id)); setWorkerFilter('all'); setTablePage(0); }}
        />
      ) : (
      <>
      {isAdmin && (() => {
        const o = pickOptions.find((x) => x.id === companyFilter);
        return o ? (
          <BrandBar
            half
            option={{ ...o, info: `${companyDocs.length} ${companyDocs.length === 1 ? 'scan record' : 'scan records'}` }}
            // Same Change company button as on Employees and Company (client 2026-12-06).
            onChange={() => { setCompanyFilter(''); setWorkerFilter('all'); }}
          />
        ) : null;
      })()}

      {/* Captures per person on the left (click a person to see only their
          recorded steps below; click again for everyone), the four figures
          as a 2 × 2 block on the right. */}
      <Grid container spacing={2} sx={{ mb: 3 }} alignItems="stretch">
        {!selfOnly && (
        <Grid item xs={12} md={6}>
          {/* Small laptops: one slim line per person, the top four, no scroll bar (client 2026-12-05). */}
          <Paper variant="outlined" sx={{ p: small ? 1.5 : 2, height: '100%', ...(small ? { overflow: 'hidden' } : { maxHeight: { md: 260 }, overflowY: 'auto' }) }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="h6" component="h2">Scan records per employee</Typography>
              {workerFilter !== 'all' && (
                <Button size="small" onClick={() => { setWorkerFilter('all'); setTablePage(0); }}>Show everyone</Button>
              )}
            </Box>
            {byWorker.length === 0 ? (
              <Typography color="text.secondary">No employees yet. Add them on the Employees page.</Typography>
            ) : small ? (
              <>
                {byWorker.slice(0, 4).map((w) => {
                  const on = workerFilter === w.id;
                  return (
                    <ButtonBase
                      key={w.id}
                      onClick={() => { setWorkerFilter(on ? 'all' : w.id); setTablePage(0); }}
                      aria-pressed={on}
                      sx={{
                        display: 'grid', gridTemplateColumns: 'minmax(170px, max-content) minmax(0, 1fr) 40px', alignItems: 'center', columnGap: 1.5, width: '100%', textAlign: 'left',
                        px: 1, py: 0.6, mb: 0.25, borderRadius: 2,
                        bgcolor: on ? '#eaf2fc' : 'transparent', outline: on ? '1.5px solid #2f80c8' : 'none',
                        '&:hover': { bgcolor: on ? '#eaf2fc' : '#f5f8fc' },
                      }}
                    >
                      <Typography noWrap title={w.companyName && isAdmin ? `${w.label} · ${w.companyName}` : w.label} sx={{ fontSize: 15, minWidth: 0 }}>
                        {w.label}
                        {isAdmin && w.companyName && <Box component="span" sx={{ color: 'text.secondary', fontSize: 13 }}>{` · ${w.companyName}`}</Box>}
                      </Typography>
                      <Box sx={{ bgcolor: '#eef2f8', borderRadius: 1, height: 10, overflow: 'hidden' }}>
                        <Box sx={{ width: `${(w.total / maxTotal) * 100}%`, bgcolor: '#2f80c8', height: '100%' }} />
                      </Box>
                      <Typography sx={{ textAlign: 'right', fontWeight: 300, fontSize: 15 }}>{w.total}</Typography>
                    </ButtonBase>
                  );
                })}
                {byWorker.length > 4 && (
                  <Typography variant="body2" color="text.secondary" sx={{ px: 1, pt: 0.25 }}>
                    {`and ${byWorker.length - 4} more — type a name in the box at the top.`}
                  </Typography>
                )}
              </>
            ) : (
              byWorker.map((w) => {
                const on = workerFilter === w.id;
                return (
                  <ButtonBase
                    key={w.id}
                    onClick={() => { setWorkerFilter(on ? 'all' : w.id); setTablePage(0); }}
                    aria-pressed={on}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 1.5, width: '100%', textAlign: 'left',
                      px: 1, py: 0.75, mb: 0.5, borderRadius: 2,
                      bgcolor: on ? '#eaf2fc' : 'transparent', outline: on ? '1.5px solid #2f80c8' : 'none',
                      '&:hover': { bgcolor: on ? '#eaf2fc' : '#f5f8fc' },
                    }}
                  >
                    <Box sx={{ width: { xs: 140, sm: 200 }, flexShrink: 0, minWidth: 0 }}>
                      <Typography noWrap title={w.label} sx={{ fontWeight: on ? 400 : 400 }}>{w.label}</Typography>
                      {isAdmin && w.companyName && (
                        <Typography variant="body2" color="text.secondary" noWrap component="div">{w.companyName}</Typography>
                      )}
                    </Box>
                    <Box sx={{ flex: 1, bgcolor: '#eef2f8', borderRadius: 1, height: 12, overflow: 'hidden' }}>
                      <Box sx={{ width: `${(w.total / maxTotal) * 100}%`, bgcolor: '#2f80c8', height: '100%' }} />
                    </Box>
                    <Typography sx={{ width: 36, textAlign: 'right', fontWeight: 300 }}>{w.total}</Typography>
                  </ButtonBase>
                );
              })
            )}
          </Paper>
        </Grid>
        )}

        <Grid item xs={12} md={selfOnly ? 12 : 6}>
          <Grid container spacing={2} sx={{ height: { md: 'calc(100% + 16px)' } }}>
            <Grid item xs={6} md={selfOnly ? 4 : 6}><Stat label="All scan records" value={companyDocs.length} /></Grid>
            <Grid item xs={6} md={selfOnly ? 4 : 6}><Stat label="Today" value={todayCount} /></Grid>
            {!selfOnly && (
              <Grid item xs={6} md={6}>
                <Stat
                  label="Employees with scan records"
                  value={`${byWorker.filter((w) => !w.removed && w.total > 0).length} of ${byWorker.filter((w) => !w.removed).length}`}
                />
              </Grid>
            )}
            <Grid item xs={6} md={selfOnly ? 4 : 6}><Stat label="Flagged for review" value={companyDocs.filter((d) => d.flagged).length} /></Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* The heading and, on its right, the pages (client 2026-12-10);
          the filters are one box in the top bar. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.5, flexWrap: 'wrap' }}>
        <Typography variant="h6" component="h2">All recorded scans</Typography>
        {filterSummary && (
          <>
            <Typography variant="body2" color="text.secondary" noWrap sx={{ minWidth: 0, flexShrink: 1 }} title={filterSummary}>{filterSummary}</Typography>
            <Button size="small" startIcon={<RestartAltIcon />} onClick={clearAsk}>Show all</Button>
          </>
        )}
      </Box>
      <Box sx={{ ...TABLE_CARD_SX, '& .MuiTableCell-root': { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 260 } }} ref={tableRef}>
        {/* Each column as wide as its content needs (client 2026-12-11):
            the product widest, the short ones narrow; rows in smaller type. */}
        <Table sx={{ tableLayout: 'fixed', '& .MuiTableBody-root .MuiTableRow-root': { height: rowH }, '& .MuiTableHead-root .MuiTableRow-root': { height: 46 }, '& .MuiTableCell-root': { py: 0, maxWidth: 'none' }, '& .MuiTableBody-root .MuiTableCell-root, & .MuiTableBody-root .MuiTypography-root': { fontSize: '1rem' }, '& .MuiTableBody-root .MuiTypography-body2': { fontSize: '0.875rem' }, '@media (max-width:1366px)': { '& .MuiTableBody-root .MuiTableCell-root, & .MuiTableBody-root .MuiTypography-root': { fontSize: '0.875rem' }, '& .MuiTableBody-root .MuiTypography-body2': { fontSize: '0.8125rem' } } }}>
          <colgroup>
            <col style={{ width: '30%' }} />
            <col style={{ width: '19%' }} />
            <col style={{ width: '19%' }} />
            <col style={{ width: 160 }} />
            <col style={{ width: 110 }} />
            <col style={{ width: 100 }} />
          </colgroup>
          <TableHead>
            <TableRow>
              <TableCell>Product</TableCell>
              <TableCell>Employee</TableCell>
              <TableCell>Workflow</TableCell>
              <TableCell>When</TableCell>
              <TableCell>Code type</TableCell>
              <TableCell>Flagged</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pageDocs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={colCount}>
                  <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                    {dateFrom || dateTo || workerFilter !== 'all'
                      ? 'No scan records match these filters.'
                      : 'No scan records yet. They appear here when employees save work in the mobile app.'}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              pageDocs.map((doc) => (
                <TableRow key={doc._id} hover>
                  {/* The product and the item's passport ID, as on Scans and
                      security (client 2026-12-11); the record number shows
                      when the code did not lead to a product. */}
                  <TableCell title={doc.refNumber}>
                    <Typography noWrap sx={{ lineHeight: 1.35 }}>{doc.product?.name || doc.refNumber || '—'}</Typography>
                    {!!(doc.product?.name && doc.pmc_code) && <Typography variant="body2" color="text.secondary" noWrap sx={{ lineHeight: 1.35 }}>{doc.pmc_code}</Typography>}
                  </TableCell>
                  <TableCell>{doc.workerLabel || '—'}</TableCell>
                  <TableCell>{doc.stepEntity || processStepTypeLabel(doc.stepType) || '—'}</TableCell>
                  <TableCell>{fmtDateTime(doc.capturedAt)}</TableCell>
                  {/* The kind of code scanned, as on Scans and security (client
                      2026-12-11), instead of the device. */}
                  <TableCell><Chip size="small" variant="outlined" label={CODE_TYPE_LABEL[doc.identifierType] || 'QR'} /></TableCell>
                  {/* A flag icon for a flagged record (client 2026-12-11), empty otherwise. */}
                  <TableCell>{doc.flagged ? <FlagIcon titleAccess="Flagged for review" sx={{ color: '#1b4f72', fontSize: 24, verticalAlign: 'middle' }} /> : null}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Box>
      <TopPager page={tablePage + 1} pageSize={rowsPerPage} total={rangedDocs.length} onChange={(p) => setTablePage(p - 1)} noun="scan records" />
      </>
      )}
    </Box>
  );
};

export default CaptureHistoryPage;
