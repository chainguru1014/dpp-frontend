import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useBackTrail } from '../../utils/pageBack';
import { Box, Typography, Button, TextField, MenuItem, IconButton, Alert, Paper, Tooltip, Chip } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import UndoIcon from '@mui/icons-material/Undo';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import { getAdminUserData, getProcessSteps, listBrands, updateProcessSteps } from '../../helper';
import { PROCESS_STEP_TYPES as TYPE_OPTIONS } from '../../utils/processStepTypes';
import PageHeader from '../../components/PageHeader';
import Loader from '../../components/Loader';
import { BrandBar, BrandPickerGrid, companyOptionsFrom } from '../../components/BrandPicker';
import { confirmAction, notifySuccess } from '../../utils/feedbackBus';
import { pageCompanyChoice, rememberPageCompany } from '../../utils/selectionMemory';
import RemoveButton from '../../components/RemoveButton';
import { NAVY_OUTLINED } from '../../theme';
import { APP_URL } from '../products/previewPages';

const MIN_STEPS = 1;
const MAX_STEPS = 18;

const emptyStep = () => ({ entity: '', type: 'general' });

// Workflows: the steps a brand's staff choose from in the app (Select
// workflow, "Receiving: Frankfurt DC"). A Supervisor or the brand account edits
// its own; the super admin picks a brand first, the same way a product is
// picked on Product Journey (cards, then "Change brand").
//
// The steps card has its own bar on top: how many steps and whether they are
// saved, then Undo, Add step and Save — the buttons are always in the same
// place, above the list, however long it gets.
// embedded: shown inside the Brand profile page for one company (no page
// title, no brand picker) — the Workflows menu item was removed 2026-11-25.
// The step fields a little lower than the usual inputs (client 2026-12-17).
const SLIM = {
  '& .MuiInputBase-root': { fontSize: 15 },
  '& .MuiInputBase-input': { paddingTop: '6px', paddingBottom: '6px' },
  '& .MuiInputLabel-root': { fontSize: 15 },
};

const ProcessStepsPage = ({ token, isAdmin = false, companyId: initialCompanyId = '', embedded = false }) => {
  // As the page was left last time (client 2026-12-04); embedded: its company.
  const [companyId, setCompanyId] = useState(initialCompanyId || (embedded ? '' : pageCompanyChoice('workflows') || ''));
  const [picking, setPicking] = useState(false);
  // Back in the top bar: from a company to Choose a company (client 2026-12-09).
  useBackTrail(picking, setPicking, !embedded);
  useBackTrail(companyId, setCompanyId, !embedded);
  useEffect(() => { if (!embedded) rememberPageCompany('workflows', picking ? '' : companyId); }, [embedded, picking, companyId]);
  const [brandOptions, setBrandOptions] = useState([]);
  const [steps, setSteps] = useState([emptyStep()]);
  // Loading from the start, so no empty step shows first (client 2026-12-10).
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const savedRef = useRef(JSON.stringify([emptyStep()]));
  const dirty = !loading && JSON.stringify(steps) !== savedRef.current;

  // Super admin: the brand companies to choose from.
  useEffect(() => {
    if (!isAdmin || embedded) return;
    Promise.all([getAdminUserData(), listBrands(token)]).then(([data, res]) => {
      const options = companyOptionsFrom(data?.companies || [], res?.brands || []);
      setBrandOptions(options);
    });
  }, [isAdmin, token]);

  const reload = () => {
    if (isAdmin && !companyId) { setLoading(false); return; }
    setLoading(true);
    getProcessSteps(token, isAdmin ? companyId : undefined)
      .then((data) => {
        const next = data && data.length
          ? data.map((s) => ({
              entity: s.entity || '',
              // Older steps saved before the fixed type list existed may carry
              // free text that no longer matches any option — fall back to
              // "General" rather than leaving the Select on an invalid value.
              type: TYPE_OPTIONS.some((o) => o.value === s.type) ? s.type : 'general',
            }))
          : [emptyStep()];
        savedRef.current = JSON.stringify(next);
        setSteps(next);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, companyId]);

  // Warn before leaving the website with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const pickBrand = async (id) => {
    if (id !== companyId && dirty && !(await confirmAction({ title: 'Discard your changes?', message: 'This company’s workflows have changes that are not saved yet.', confirmText: 'Discard changes', cancelText: 'Keep editing', danger: true }))) return;
    setPicking(false);
    setCompanyId(id);
  };

  const handleChange = (index, field, value) => {
    setSteps((prev) => prev.map((step, i) => (i === index ? { ...step, [field]: value } : step)));
  };

  const handleAdd = () => {
    if (steps.length >= MAX_STEPS) return;
    setSteps((prev) => [...prev, emptyStep()]);
  };

  const handleRemove = (index) => {
    if (steps.length <= MIN_STEPS) return;
    setSteps((prev) => prev.filter((_, i) => i !== index));
  };

  const move = (index, delta) => {
    setSteps((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleSave = async () => {
    setError('');
    const invalidIndex = steps.findIndex((step) => !step.entity.trim() || !step.type);
    if (invalidIndex !== -1) {
      setError(`Step ${invalidIndex + 1} needs a place name before saving.`);
      return;
    }

    setSaving(true);
    const cleaned = steps.map((step) => ({ entity: step.entity.trim(), type: step.type }));
    const res = await updateProcessSteps(token, cleaned, isAdmin ? companyId : undefined);
    setSaving(false);

    if (!res.ok) {
      setError(res.message || 'The steps could not be saved. Please try again.');
      return;
    }
    savedRef.current = JSON.stringify(cleaned);
    setSteps(cleaned);
    notifySuccess('Workflows saved. Staff see them the next time they choose a workflow in the app.');
  };

  const chosen = brandOptions.find((o) => o.id === companyId);
  const showPicker = !embedded && isAdmin && (!companyId || picking);
  // Embedded: follows the company the Brand page shows.
  useEffect(() => { if (embedded) setCompanyId(initialCompanyId); }, [embedded, initialCompanyId]);

  // In the company's Workflows dialog (client 2026-12-17), from a medium
  // window up: the dialog does not scroll; only the list of steps does, and
  // the phone sits in the middle of the right side, as tall as there is room.
  const side = useRef(null);
  const [sideH, setSideH] = useState(0);
  useEffect(() => {
    const el = side.current;
    if (!embedded || !el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => setSideH(Math.floor(el.clientHeight)));
    ro.observe(el);
    return () => ro.disconnect();
  });
  // The phone's width from the room: its label (28) and frame (20) aside,
  // the screen keeps the iPhone's 390 x 844 shape; 300 at most.
  const phoneW = embedded && sideH ? Math.max(180, Math.min(300, Math.floor(((sideH - 28 - 20 - 8) * 390) / 844) + 20)) : 300;
  const FIT = { md: 'flex' };
  // The super admin sees a company's workflows; only its Supervisor and staff
  // change them (2026-12-21).
  const readOnly = isAdmin;

  return (
    <Box sx={embedded ? { display: FIT, flexDirection: 'column', flex: { md: 1 }, minHeight: 0 } : undefined}>
      {!embedded && <PageHeader
        title="Workflows"
        description={isAdmin
          ? 'The steps a company’s staff choose from when they open the app. Only the company’s own Supervisor and staff can change them.'
          : 'The steps your staff choose from when they open the app (Select workflow).'}
      />}

      {showPicker ? (
        <BrandPickerGrid
          aiPage="processSteps" options={brandOptions} selectedId={companyId} onPick={pickBrand} title="Choose a company" />
      ) : (
        <>
          {isAdmin && !embedded && <BrandBar option={chosen || { name: 'Company' }} onChange={() => setPicking(true)} />}

          {!!error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start', flexWrap: 'wrap', ...(embedded && { flex: { md: 1 }, minHeight: 0, flexWrap: { md: 'nowrap' }, alignItems: { md: 'stretch' } }) }}>
            <Paper variant="outlined" sx={{ flex: '999 1 560px', minWidth: 0, borderRadius: '24px', overflow: 'hidden', ...(embedded && { display: FIT, flexDirection: 'column' }) }}>
              {/* The card's bar: what is here and whether it is saved, then the
                  buttons. */}
              <Box sx={{
                display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', px: 2.5, py: 1.75,
                bgcolor: '#f7f9fc', borderBottom: '1px solid #e3e8ef',
              }}
              >
                <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
                  <Typography sx={{ fontSize: 18, fontWeight: 300, color: '#16324a' }}>
                    Steps {!loading && <Box component="span" sx={{ color: 'text.secondary', fontWeight: 300 }}>({steps.length} of up to {MAX_STEPS})</Box>}
                  </Typography>
                  <Chip
                    size="small"
                    label={loading ? 'Loading…' : readOnly ? 'Only a Supervisor of this company can change these' : dirty ? 'Not saved yet' : 'All changes saved'}
                    style={loading ? { display: 'none' } : undefined}
                    color={readOnly ? 'default' : dirty ? 'warning' : 'success'}
                    variant={dirty ? 'filled' : 'outlined'}
                    sx={{ mt: 0.5, fontWeight: 300 }}
                  />
                </Box>
                {!readOnly && dirty && (
                  <Button startIcon={<UndoIcon />} onClick={reload} disabled={saving}>Undo changes</Button>
                )}
                {!readOnly && (
                  <>
                    <Button variant="outlined" sx={NAVY_OUTLINED} startIcon={<AddIcon />} onClick={handleAdd} disabled={steps.length >= MAX_STEPS || loading}>
                      Add step
                    </Button>
                    <Button variant="contained" startIcon={<SaveIcon />} onClick={handleSave} disabled={saving || loading || !dirty}>
                      {saving ? 'Saving…' : 'Save'}
                    </Button>
                  </>
                )}
              </Box>

              {/* One card per step: its number, place, type, and move / remove. */}
              <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1, ...(embedded && { flex: { md: 1 }, minHeight: 0, overflowY: { md: 'auto' } }) }}>
                {loading && <Loader label="Loading the workflows…" />}
                {!loading && steps.map((step, index) => (
                  <Box
                    key={index}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 1, flexWrap: { xs: 'wrap', sm: 'nowrap' },
                      px: 1.25, py: 0.5, borderRadius: '16px', border: '1px solid #e3e8ef', bgcolor: '#fff',
                      '&:hover': { borderColor: '#b9cbe0' },
                    }}
                  >
                    <Box sx={{ width: 28, height: 28, flex: 'none', borderRadius: '50%', bgcolor: '#1b4f72', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 300, fontSize: 14 }}>
                      {index + 1}
                    </Box>
                    <TextField
                      size="small"
                      label="Place"
                      placeholder="e.g. Frankfurt DC"
                      value={step.entity}
                      disabled={readOnly}
                      onChange={(e) => handleChange(index, 'entity', e.target.value)}
                      sx={{ flex: '1 1 200px', ...SLIM }}
                    />
                    <TextField
                      select
                      size="small"
                      label="Step type"
                      value={step.type}
                      disabled={readOnly}
                      onChange={(e) => handleChange(index, 'type', e.target.value)}
                      sx={{ flex: '1 1 180px', ...SLIM }}
                    >
                      {TYPE_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                      ))}
                    </TextField>
                    {!readOnly && <Box sx={{ display: 'flex', flexShrink: 0 }}>
                      <Tooltip title="Move up">
                        <span>
                          <IconButton size="small" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}>
                            <ArrowUpwardIcon />
                          </IconButton>
                        </span>
                      </Tooltip>
                      <Tooltip title="Move down">
                        <span>
                          <IconButton size="small" aria-label={`Move step ${index + 1} down`} disabled={index === steps.length - 1} onClick={() => move(index, 1)}>
                            <ArrowDownwardIcon />
                          </IconButton>
                        </span>
                      </Tooltip>
                      <RemoveButton what={`step ${index + 1}`} message="It is taken off this workflow when you save." onRemove={() => handleRemove(index)} disabled={steps.length <= MIN_STEPS} />
                    </Box>}
                  </Box>
                ))}
              </Box>
            </Paper>

            {/* What staff see in the app's Select workflow page (iPhone 16). */}
            <Box
              ref={side}
              sx={embedded
                ? { flex: '0 0 300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, mx: 'auto', minHeight: 0, overflow: 'hidden' }
                : { flex: '0 0 300px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, position: { lg: 'sticky' }, top: { lg: 84 }, mx: 'auto' }}
            >
              <Typography sx={{ color: '#5f6b78', fontSize: 14, lineHeight: '20px' }}>What staff see in the app</Typography>
              <SelectWorkflowPhone steps={steps.filter((x) => x.entity.trim())} width={phoneW} />
            </Box>
          </Box>
        </>
      )}
    </Box>
  );
};

// The app's real Select workflow page (client 2026-12-16): the staff app's
// web build at /preview/workflow in an iPhone frame, sent the steps as they
// are edited (app/src/utils/previewDraft.ts). It is the app's own page, so
// it changes by itself whenever the app's page changes.
//   admin -> app  { type: 'dpp-workflow', steps: [{ entity, type }] }
//   app -> admin  { type: 'dpp-workflow-ready' } (send them again, please)
const WORKFLOW_PREVIEW_SRC = `${APP_URL}/preview/workflow`;
function SelectWorkflowPhone({ steps, width = 300 }) {
  const frame = useRef(null);
  const inner = width - 20;
  const scale = inner / 390;
  const send = useCallback(() => {
    try {
      frame.current?.contentWindow?.postMessage({ type: 'dpp-workflow', steps: steps.map((x) => ({ entity: x.entity.trim(), type: x.type || '' })) }, APP_URL);
    } catch (e) { /* not loaded yet */ }
  }, [steps]);
  useEffect(() => { send(); }, [send]);
  useEffect(() => {
    const onMessage = (e) => {
      if (e.source === frame.current?.contentWindow && e.data?.type === 'dpp-workflow-ready') send();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [send]);
  return (
    <Box sx={{ width, height: Math.round(844 * scale) + 20, flexShrink: 0, borderRadius: '44px', bgcolor: '#111', p: '10px', boxShadow: '0 18px 40px rgba(18,58,86,0.25)' }}>
      <Box sx={{ width: inner, height: Math.round(844 * scale), borderRadius: '34px', overflow: 'hidden', bgcolor: '#f4f7fc', position: 'relative' }}>
        <Box
          component="iframe"
          ref={frame}
          title="Preview of the app’s Select workflow page"
          src={WORKFLOW_PREVIEW_SRC}
          onLoad={send}
          sx={{ border: 0, width: 390, height: 844, transform: `scale(${scale})`, transformOrigin: '0 0', display: 'block' }}
        />
      </Box>
    </Box>
  );
}

export default ProcessStepsPage;
