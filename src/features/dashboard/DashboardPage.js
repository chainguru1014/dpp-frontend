import React, { useState } from 'react';
import { Box, Button } from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import PageHeader from '../../components/PageHeader';
import AskField from '../../components/AskField';
import DashboardAnalytics from './DashboardAnalytics';
import FavoriteIcon from '@mui/icons-material/Favorite';
import QuickStartCards from './QuickStartCards';
import NeedsAttention from './NeedsAttention';
import SetupStrip from './SetupStrip';
import { useAuth } from '../auth/AuthContext';

const DashboardPage = ({
  isAdmin, isAppUser, isWorkingEmployee = false, canEditProducts = false, canSeeStaffManagement = false,
  canEditProcessSteps = false, products = [], brands = [], company,
  onSetUpBrand, onCompletePassport, onGenerateCodesFor,
  onNavigateToNewProduct, onNavigate = () => {}, onNavigateToProducts,
  onNavigateToScanHistory, onNavigateToCaptureHistory, onNavigateToGenerateCode, onAnalyzeProduct, onNavigateToFavorites,
}) => {
  // Non-super accounts see analytics scoped to the products they own.
  const ownerKind = isAppUser ? 'User' : 'Company';
  const ownerId = company?._id || company?.id;
  // Staff see their own name; companies and consumers their account name.
  const greetingName = String(company?.displayName || company?.name || '').trim();

  // "More analytics" stays as the user left it.
  const [moreOpen, setMoreOpen] = useState(() => {
    try { return localStorage.getItem('dpp_dashboardMore') === '1'; } catch (e) { return false; }
  });
  const toggleMore = () => setMoreOpen((open) => {
    try { localStorage.setItem('dpp_dashboardMore', open ? '0' : '1'); } catch (e) { /* storage blocked */ }
    return !open;
  });
  const { token } = useAuth();
  // Total scans so far; null until the figures have loaded.
  const [scans, setScans] = useState(null);
  // The filters always shown, no button for them (client 2026-12-02).
  const filtersOpen = true;
  const [activeFilters, setActiveFilters] = useState(0);
  // One box in the top bar to type or say what to show (client 2026-12-10):
  // dates, category, where it was made, where it was scanned, a city.
  const [ask, setAsk] = useState('');
  const [askFilters, setAskFilters] = useState(null);
  const ASK_FIELDS = [
    { key: 'dates', label: 'Date range', type: 'daterange' },
    { key: 'category', label: 'Product category, e.g. coats, knitwear, shirts', type: 'text' },
    { key: 'made_in', label: 'Country where the product was made', type: 'text' },
    { key: 'destination', label: 'Country where it was scanned', type: 'text' },
    { key: 'city', label: 'City where it was scanned', type: 'text' },
  ];

  const description = isAdmin
    ? 'Activity across every company on the platform.'
    : isAppUser
      ? 'Your products and the codes you have scanned.'
      : isWorkingEmployee
        ? 'Your company’s scan activity and your own scans.'
        : 'How your products are being scanned, and where.';

  const askBox = (
    <AskField
      value={ask}
      onChange={setAsk}
      placeholder='e.g. "knitwear in Germany"'
      ariaLabel="Filter the dashboard"
      canNavigate={false}
      size="small"
            fitPlaceholder
      filterFields={ASK_FIELDS}
      onFilters={(r) => setAskFilters({ ...r, at: Date.now() })}
      sx={{ '& .MuiOutlinedInput-root': { height: 42, minHeight: 42 } }}
    />
  );
  const actions = isAppUser ? (
    <>
      {onNavigateToFavorites && <Button variant="contained" startIcon={<FavoriteIcon />} onClick={onNavigateToFavorites}>Favourites</Button>}
      {/* No My products button (client 2026-12-04). */}
      <Button variant="outlined" startIcon={<HistoryIcon />} onClick={onNavigateToScanHistory}>My scans</Button>
    </>
  ) : askBox; // No "New product" here: "Add and manage products" below has it (client 2026-12-02).

  return (
    <Box>
      <PageHeader
        // The welcome is on the Home page now (client 2026-12-16); consumers,
        // whose first page this still is, keep it.
        title={isAppUser && greetingName ? `Welcome, ${greetingName}` : 'Analytics dashboard'}
        description={description}
        // Filters: always in the header; the filter card is hidden until
        // pressed (client request 2026-11-25).
        actions={actions}
      />

      {/* The jobs people come here to do, as large cards (brands and staff;
          a consumer has their two buttons above). Each role only gets the
          cards — and the choices inside them — it can actually use. */}
      {/* A new brand's first steps. Brands only — the super admin and
          read-only roles have nothing to set up. */}
      {/* No "Getting set up" card (client 2026-12-10). */}
      {false && canEditProducts && !isAdmin && scans !== null && (
        <SetupStrip
          products={products}
          brands={brands}
          scans={scans}
          token={token}
          companyId={ownerId}
          canManageStaff={canSeeStaffManagement}
          onSetUpBrand={onSetUpBrand}
          onAddProduct={onNavigateToNewProduct}
          onCompletePassport={onCompletePassport}
          onGenerateCodes={onNavigateToGenerateCode ? (product) => (product && onGenerateCodesFor ? onGenerateCodesFor(product) : onNavigateToGenerateCode()) : undefined}
          onManageStaff={() => onNavigate('employeeAuditLog')}
        />
      )}

      {/* The big link cards along the top are hidden for every role
          (client 2026-12-09); the menu has the same pages. */}
      {false && !isAppUser && (
        <QuickStartCards
          products={products}
          platform={isAdmin}
          onManageCompanies={isAdmin ? () => onNavigate('companies') : undefined}
          onAddProduct={canEditProducts ? onNavigateToNewProduct : undefined}
          onManageProducts={onNavigateToProducts}
          onGenerateCodes={onNavigateToGenerateCode}
          onManageStaff={canSeeStaffManagement ? () => onNavigate('employeeAuditLog') : undefined}
          onManageWorkerSteps={canEditProcessSteps ? () => onNavigate('brand:workflows') : undefined}
          onAnalyzeProduct={onAnalyzeProduct}
          onManageConsumers={isAdmin ? () => onNavigate('users') : undefined}
          onWorkRecords={isWorkingEmployee ? onNavigateToCaptureHistory : undefined}
        />
      )}

      <DashboardAnalytics
        // Brands, Supervisors and the super admin: the work waiting, each
        // with the button that deals with it, beside the six figures.
        attention={!isAppUser && !isWorkingEmployee ? (
        <NeedsAttention
          token={token}
          products={products}
          brands={brands}
          company={company}
          isAdmin={isAdmin}
          onNavigate={onNavigate}
          onCompletePassport={onCompletePassport}
          onGenerateCodesFor={onNavigateToGenerateCode ? (product) => (product && onGenerateCodesFor ? onGenerateCodesFor(product) : onNavigateToGenerateCode()) : undefined}
        />
        ) : null}


        ownerKind={isAdmin ? null : ownerKind}
        ownerId={isAdmin ? null : ownerId}
        onNavigateToScanHistory={onNavigateToScanHistory}
        onNavigateToCaptureHistory={onNavigateToCaptureHistory}
        onNavigateToProducts={onNavigateToProducts}
        onNavigateToFavorites={onNavigateToFavorites}
        onNavigateToGenerateCode={onNavigateToGenerateCode}
        onNavigateToSecurity={!isAppUser && !isWorkingEmployee ? () => onNavigate('security') : undefined}
        // A Traceability overview row opens that product's journey.
        onOpenProduct={onAnalyzeProduct ? (id) => onAnalyzeProduct({ _id: id }) : undefined}
        filtersOpen={filtersOpen}
        onTotalsLoaded={(totals) => setScans(totals.scans || 0)}
        moreOpen={moreOpen}
        onToggleMore={toggleMore}
        onActiveFilterCountChange={setActiveFilters}
        askFilters={askFilters}
        onClearAsk={() => { setAsk(''); setAskFilters({ at: Date.now() }); }}
      />
    </Box>
  );
};

export default DashboardPage;
