import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import MessageDialog from '../components/MessageDialog';
import RemoveButton from '../components/RemoveButton';
import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  AppBar,
  Avatar,
  Backdrop,
  CircularProgress,
  Box,
  Button,
  Checkbox,
  Chip,
  Collapse,
  Drawer,
  FormControlLabel,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  ButtonGroup,
  ButtonBase,
  Tooltip,
  Step,
  StepButton,
  Stepper,
  Tab,
  Tabs,
  TextField,
  Toolbar,
  Typography,
  Dialog,
  Divider,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import RfidIcon from '../components/icons/RfidIcon';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered';
import PersonIcon from '@mui/icons-material/Person';
import BadgeIcon from '@mui/icons-material/Badge';
import HistoryIcon from '@mui/icons-material/History';
import EnergySavingsLeafIcon from '@mui/icons-material/EnergySavingsLeaf';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import BalanceIcon from '@mui/icons-material/Balance';
import CampaignIcon from '@mui/icons-material/Campaign';
import NotificationsIcon from '@mui/icons-material/Notifications';
import HandymanIcon from '@mui/icons-material/Handyman';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CloseIcon from '@mui/icons-material/Close';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import RouteOutlinedIcon from '@mui/icons-material/RouteOutlined';
import QueryStatsIcon from '@mui/icons-material/QueryStats';
import RecyclingIcon from '@mui/icons-material/Recycling';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import InsightsIcon from '@mui/icons-material/Insights';
import GroupsIcon from '@mui/icons-material/Groups';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import CategoryIcon from '@mui/icons-material/Category';
import LogoutIcon from '@mui/icons-material/Logout';
import PolicyOutlinedIcon from '@mui/icons-material/PolicyOutlined';
import LegalPage from '../components/LegalPage';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import StorefrontIcon from '@mui/icons-material/Storefront';
import Webcam from 'react-webcam';
import io from 'socket.io-client';

import {
  addProduct,
  getProductsByUser,
  getOwnedProducts,
  getOwnedItemCodes,
  getProductIdentifiers,
  getProductQRcodes,
  getSelectedProductData,
  productMint,
  removeProduct,
  getProductRemovalSummary,
  updateProduct,
  uploadFile,
  uploadFiles,
  generateSecurityQRCodes,
  getSecurityQRCodes,
  deleteQrCode,
  deleteSecurityQrCode,
  checkUsernameExists,
  listBrands,
} from '../helper';
import CareSymbols from '../components/CareSymbols';
import VideoListEditor from '../components/VideoListEditor';
import MediaViewer from '../components/MediaViewer';
import Admin from '../components/admin';
import AuthPage, { StaffConciergeWelcome } from '../components/AuthPage';
import AiConciergeConsentPage from '../components/AiConciergeConsentPage';
import { useAuthBackgroundSlide } from '../components/AuthShell';
import yometelLogoWhite from '../assets/yometel-logo-white.png';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import { onBarTitle } from '../components/PageHeader/barTitle';
import ProfilePage from '../features/profile/ProfilePage';
import EditProfilePage from '../features/profile/EditProfilePage';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import EmployeeManagementPage from '../features/employee-audit/EmployeeManagementPage';
import ProcessStepsPage from '../features/process-steps/ProcessStepsPage';
import CaptureHistoryPage from '../features/capture-history/CaptureHistoryPage';
import ProductSidePanel from '../features/products/ProductSidePanel';
import GenerateAndPrintPanel from '../features/products/GenerateAndPrintPanel';
import ProductOwnerSection from '../features/products/ProductOwnerSection';
import ProductImportDialog from '../features/products/ProductImportDialog';
import { downloadCsv } from '../utils/csv';
import { productsToCsvRows } from '../utils/productCsv';
import { CERTIFICATE_STATUS, certificateStatus, certificateWarnings } from '../utils/certificates';
import { PassportScore, PassportReadinessBoard, setPassportEditor } from '../features/products/PassportReadinessPanel';
import { passportCompleteness } from '../utils/passportCompleteness';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import DashboardPage from '../features/dashboard/DashboardPage';
import HomePage from '../features/home/HomePage';
import HistoryPage, { openScansWith } from '../features/history/HistoryPage';
import SustainabilityPage from '../features/sustainability/SustainabilityPage';
import ItemTracePage from '../features/trace/ItemTracePage';
import SecurityPage from '../features/security/SecurityPage';
import SecondLifeRequestsPage from '../features/secondlife/SecondLifeRequestsPage';
import PreOwnedPage from '../features/secondlife/PreOwnedPage';
import RecyclingPage from '../features/secondlife/RecyclingPage';
import SecondLifeSettingsPage from '../features/secondlife/SecondLifeSettingsPage';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import RentalInventoryPage from '../features/rental/RentalInventoryPage';
import RentalsPage from '../features/rental/RentalsPage';
import { startRequestsAt } from '../features/secondlife/requestKinds';
import CleaningPage from '../features/rental/CleaningPage';
import RentalSettingsPage from '../features/rental/RentalSettingsPage';
import AllInboxIcon from '@mui/icons-material/AllInbox';
import DryCleaningIcon from '@mui/icons-material/DryCleaning';
import ShipmentInspectionPage from '../features/shipment/ShipmentInspectionPage';
import RfidScanPage from '../features/rfid/RfidScanPage';
import { isDesktopApp } from '../features/rfid/rfidReader';
import BrandPage from '../features/brand/BrandPage';
import PageHeaderContext from '../components/PageHeader/PageHeaderContext';
import ProductBar from '../components/ProductBar';
import ProductChooser from '../components/ProductChooser';
import ShopperPreviewPage from '../features/recommendations/ShopperPreviewPage';
import FavoritesPage from '../features/favorites/FavoritesPage';
import FavoriteIcon from '@mui/icons-material/Favorite';
import NotificationBell from '../features/notifications/NotificationBell';
import SystemNotificationsPage from '../features/notifications/SystemNotificationsPage';
import AllNotificationsPage from '../features/notifications/AllNotificationsPage';
import ProductHistoryDialog from '../features/products/ProductHistoryDialog';
import ProductTransferDialog from '../features/products/ProductTransferDialog';
import { getFileUrl, getSizedFileUrl, getItemCategories, getYoutubeVideoId, isVideoFileUrl, updateBrandById } from '../helper';
import DppThemeEditor from '../features/products/DppThemeEditor';
import { normalizeDppTheme } from '../utils/dppTheme';
import ManageCategoriesDialog from '../features/products/ManageCategoriesDialog';
import CompanyManagementSection from '../features/admin/CompanyManagementSection';
import PageHeader, { BarTabs } from '../components/PageHeader';
import AppearanceMenu from '../components/AppearanceMenu';
import AskField from '../components/AskField';
import MediaSourceDialog from '../components/MediaSourceDialog';
import PageHelp from '../components/PageHelp';
import CircularityEditor from '../features/products/CircularityEditor';
import { normalizeCircularity, disposalFromCircularity } from '../utils/circularity';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { compactMediaQuery } from '../theme';
import { confirmAction, notify, notifyError, notifySuccess } from '../utils/feedbackBus';
// The passport consumers see, in an iPhone: the studio's preview and the
// Preview dialog.
import AppDraftPhone from '../features/products/AppDraftPhone';
import { CROP, cropFiles, cropImage } from '../components/ImageCrop';
import ProductShowcase from '../features/products/ProductShowcase';
import ProductPreviewDialog from '../features/products/ProductPreviewDialog';
import { clearBackSteps, noteBackPage, runPageBack, useBackTrail } from '../utils/pageBack';
import { clearPageChoices, pageCompanyChoice, pageProductIn, rememberPageCompany, rememberPageProduct } from '../utils/selectionMemory';
import { fmtDay } from '../utils/euDate';

// PrintModal pulls in the heavy PDF stack (@react-pdf/renderer) — lazy-loaded
// so that weight only downloads when a user actually opens the print dialog.
const PrintModal = React.lazy(() => import('../components/printModal'));


// Every page the shell can show. Each one has its own web address
// (/admin/<page>) so the browser Back/Forward buttons and bookmarks work.
const KNOWN_PAGES = [
  'home', 'dashboard', 'rfidScan', 'products', 'newProduct', 'generateCode', 'shipmentInspection', 'users', 'companies', 'employeeAuditLog',
  'processSteps', 'captureHistory', 'history', 'lca', 'esg', 'notifications',
  'allNotifications', 'recommendations', 'chat', 'profile', 'itemSearch', 'security', 'serviceRequests', 'brand', 'favorites', 'productView',
  'rentalInventory', 'rentals', 'rentalCleaning', 'rentalSettings',
  'preOwned', 'recycling', 'secondLifeSettings',
  'privacy', 'terms', 'legal', 'privacyPreferences', 'editProfile',
];
const pageFromPath = (pathname) => {
  const match = String(pathname || '').match(/^\/admin\/([^/?#]+)/);
  // Old bookmarks: the Ownership Transfers page ('trace') became
  // Sustainability, which is now the LCA and ESG pages.
  const page = match && ['trace', 'sustainability'].includes(match[1]) ? 'lca' : match && match[1];
  return page && KNOWN_PAGES.includes(page) ? page : null;
};

// Product form steps (was 6 unlabeled tabs) — shown as a numbered stepper
// with Back / Next so a first-time user always knows where they are.
// Ids stay as they were (saved progress, passport rules point at them);
// STEP_ORDER is the order shown (client 2026-12-09: Photos & videos second,
// a clearer name for the second-life part).
const PRODUCT_FORM_STEPS = [
  'Basics',
  'Materials',
  'Care',
  '2nd life',
  'Journey',
  'Warranty & impact',
  'Media',
];
// The last part: how the product page looks in the app.
const DESIGN_TAB_LABEL = 'Page design';
const STEP_ORDER = [0, 6, 1, 2, 3, 4, 5];
const nextStepOf = (id) => STEP_ORDER[STEP_ORDER.indexOf(id) + 1];
// The product window is a three-part "DPP Studio": fill in the data, check
// how the consumer's page looks, then create the codes that go on the item.
// Per-step video lists (product.tabVideos), keyed by the app Lifecycle tab
// each one shows on.
const EMPTY_TAB_VIDEOS = { materials: [], care: [], dispose: [], traceability: [], warranty: [], repair: [], resell: [], rent: [], recycle: [] };
// The second-life services as tabs on their step (client 2026-12-09).
const SECOND_LIFE_TABS = [['repair', 'Repair'], ['resell', 'Resale'], ['rent', 'Rental'], ['recycle', 'Recycling']];
const normalizeTabVideos = (raw) => Object.fromEntries(
  Object.keys(EMPTY_TAB_VIDEOS).map((key) => [key, Array.isArray(raw?.[key]) ? raw[key] : []]),
);
// The product window's two steps; codes are made on Generate Code, which
// opens with the product selected once it is saved.
const STUDIO_PHASES = [
  { mode: 'edit', label: 'Product details' },
  { mode: 'experience', label: 'Page design' },
];
// Default item categories — only used until the managed list (super admin,
// Products > Manage Categories) loads from the backend.
const ITEM_CATEGORY_OPTIONS = [
  { value: 'denim', label: 'Denim' },
  { value: 'tops', label: 'Tops (T-Shirts / Knit)' },
  { value: 'bottoms', label: 'Bottoms' },
  { value: 'outerwear', label: 'Outerwear' },
  { value: 'others', label: 'Others' },
];
// The left menu's width; the logo sits centred over it in the top bar.
const MENU_W = { md: 250, xl: 262 };
// The top bar and the left menu (client design 2026-12-30): one gradient in
// the chosen theme's colour, white words, and pills with a thin white line.
const BAR_BG = 'linear-gradient(90deg, var(--y-bar-a), var(--y-bar-b))';
const MENU_BG = 'linear-gradient(180deg, var(--y-bar-a), var(--y-bar-b))';
const BAR_H = { roomy: 72, compact: 64 };
// Round buttons on the bar.
const ON_BAR = {
  color: '#ffffff',
  backgroundColor: 'rgba(255,255,255,0.16)',
  border: '1px solid rgba(255,255,255,0.55)',
  '&:hover': { backgroundColor: 'rgba(255,255,255,0.3)' },
  '&:focus-visible': { outline: '2px solid #ffffff', outlineOffset: 2 },
};
// Menu names, for pages whose header doesn't report its own title.
const NAV_LABELS = {
  home: 'Home', dashboard: 'Analytics dashboard', products: 'Products', generateCode: 'Product codes', captureHistory: 'Staff scans',
  shipmentInspection: 'Shipments', rfidScan: 'RFID scanning', history: 'Consumer scans', lca: 'Sustainability',
  serviceRequests: 'Requests', recommendations: 'AI recommendations', notifications: 'Announcements',
  companies: 'Companies', processSteps: 'Workflows', employeeAuditLog: 'Employees', users: 'Consumers', brand: 'Company brand',
  rentalInventory: 'Rental inventory', rentals: 'Requests', rentalCleaning: 'Rental care', rentalSettings: 'Rental settings',
  preOwned: 'Resale inventory', recycling: 'Recycling', secondLifeSettings: 'Second life settings',
};
const MOBILE_NAV_WIDTH = 270;

// The super admin's Scans page: every company, all dates.
const localDayOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const NO_SCAN_FILTER = { companyId: '', from: '', to: '' };

const InnerPage = () => {
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    firstName: '',
    lastName: '',
    addressStreet: '',
    addressCity: '',
    addressState: '',
    addressZipCode: '',
    addressCountry: '',
    phoneNumber: '',
    gender: '',
    dateOfBirth: '',
  });
  const {
    company,
    token,
    loginWithGoogle,
    loginWithApple,
    requestOtp,
    verifyOtp,
    previewLogin,
    completeProfile,
    saveAiConciergeConsent,
    isAdmin,
    isAppUser,
    canManageProducts,
    logout,
  } = useAuth();
  // Owner scope for non-super accounts (company / app user): their analytics,
  // ESG and LCA feeds are restricted to the products they own.
  const ownerScopeKind = isAppUser ? 'User' : 'Company';
  const ownerScopeId = company?._id || company?.id;

  // A corporate employee (working_employee or supervisor) — signed in through
  // the normal login when their email is a staff employee's (see
  // AuthContext.buildEmployeeSession). Their session reuses this same
  // `company` slot (role: 'company', so canManageProducts/isAdmin above
  // already compute correctly) so the dashboard pages work unmodified, but
  // they only ever see the pages listed below, never Users/ESG.
  const isEmployeeActor = company?.actorKind === 'Employee';
  // Shared by every non-admin role: LCA, Notifications, Recommendations, Chat.
  const COMMON_PAGES = ['home', 'dashboard', 'products', 'profile', 'lca', 'esg', 'allNotifications', 'recommendations', 'chat'];
  const EMPLOYEE_ALLOWED_PAGES = [...COMMON_PAGES, 'rfidScan', 'newProduct', 'generateCode', 'shipmentInspection', 'processSteps', 'history', 'captureHistory', 'employeeAuditLog', 'itemSearch', 'security', 'serviceRequests', 'brand', 'rentalInventory', 'rentals', 'rentalCleaning', 'rentalSettings', 'preOwned', 'recycling', 'secondLifeSettings'];
  const isSupervisor = isEmployeeActor && company?.employeeType === 'supervisor';
  // RFID Scan: company staff (working employees and Supervisors) in any
  // browser; other accounts only in the desktop app.
  const canSeeRfidScan = isDesktopApp || isEmployeeActor;
  const isWorkingEmployee = isEmployeeActor && !isSupervisor;
  // My profile is the company's own page: not for its Supervisor or staff.
  useEffect(() => { if (isEmployeeActor && activePage === 'profile') setActivePage('home'); });
  // A working employee: only what their job needs — Dashboard, Products
  // (read-only), Generate Code and their own Capture History (plus Profile
  // and their notification inbox). Transfers/Recommendations/Chat are for
  // brands and consumers and only cluttered their menu.
  const WORKING_EMPLOYEE_ALLOWED_PAGES = ['home', 'dashboard', 'rfidScan', 'products', 'itemSearch', 'profile', 'allNotifications', 'captureHistory', 'rentalInventory'];
  // A normal DPP (app) user: the common pages (Products read-only), plus
  // Scan History.
  const APP_USER_ALLOWED_PAGES = [...COMMON_PAGES.filter((p) => p !== 'home'), 'history', 'favorites', 'productView'];
  // Create/edit/delete products — never a working employee or an app user.
  // The super admin views every company's products but changes none: a
  // company's products and codes are its own Supervisor's (user, 2026-12-21).
  const canEditProducts = canManageProducts && !isWorkingEmployee && !isAdmin;
  // A company login (its admin email) acts as that company's Supervisor.
  const isCompanyAccount = !isAdmin && !isAppUser && !isEmployeeActor;
  // Generate Code page: super admin (every product), a company account /
  // Supervisor and a working employee (their own company's products —
  // `products` is scoped that way).
  // Generate codes: only the super admin and Supervisors (client 2026-12-09).
  // Since 2026-12-21 the super admin no longer creates a company's codes;
  // the super admin still sees every product's codes (view only).
  const canSeeGenerateCode = isSupervisor || isAdmin;
  const canMakeCodes = canManageProducts && !isAdmin;
  // Staff Management: super admin (every company), a company account or a
  // Supervisor (their own company's staff).
  const canSeeStaffManagement = isAdmin || isSupervisor || isCompanyAccount;
  // Capture History: super admin (every company), a Supervisor or a plain
  // Company account (their company's working employees), or a working
  // employee (their own captures only).
  const canSeeCaptureHistory = !isAppUser;
  // Shipment Inspection: super admin (every company) and a Supervisor
  // ("company advisor" role, per the CEO's naming) only — not a plain
  // Company account, a working employee, or an app user.
  const canSeeShipmentInspection = isAdmin || isSupervisor;
  // Product Journey (a product's lifecycle and history, or one item's by its code): brands and Supervisors.
  const canSeeItemSearch = !isAppUser && !isWorkingEmployee;
  // A code typed into the top bar, handed to the Product Journey page.
  const [headerSearch, setHeaderSearch] = useState('');
  // Bumped by a menu click: the rental pages start on their list again.
  const [menuStamp, setMenuStamp] = useState(0);
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  // Where Product analysis was opened from, to go back there as it was
  // (client 2026-12-10: Suspected copies with the same code's window open).
  const [itemSearchReturn, setItemSearchReturn] = useState('');
  const [securityReopen, setSecurityReopen] = useState('');
  // The code whose window was open on Suspected copies when one of its items
  // was opened in Product analysis: it opens again only when Back returns
  // there, never when the tab is opened from the menu (client 2026-12-11).
  const securityReturnKeyRef = useRef('');
  // A product picked on the dashboard ("Analyze products") to open there.
  const [itemSearchProductId, setItemSearchProductId] = useState('');
  // "Analyze a product" on the dashboard: Product Journey opens on its
  // product list (not on the last product) so the person picks one.
  const [itemSearchPick, setItemSearchPick] = useState(false);

  // AuthPage and AiConciergeConsentPage are separate conditional
  // early-returns below, each mounting its own <AuthShell> — called once
  // here (a stable parent across those swaps) and passed down as
  // `activeSlide` so the background slideshow continues from wherever it
  // was instead of resetting to slide 1 every time Privacy Preferences (or
  // the post-signup consent gate) opens or closes.
  const authBgSlide = useAuthBackgroundSlide();

  // GDPR: the "Privacy Preferences" link (on AuthPage) can reopen the AI
  // Concierge consent screen at any time, independent of the login/profile
  // gates below — see the top-level render branches.
  const [showPrivacyPreferences, setShowPrivacyPreferences] = useState(false);
  // The AI Concierge note after a staff sign-in (see handleAuthSuccess).
  const [staffWelcome, setStaffWelcome] = useState(false);
  const [aiConsentBusy, setAiConsentBusy] = useState(false);
  const [aiConsentError, setAiConsentError] = useState('');
  // Device-local AI Concierge choice ({ consent, decidedAt } | null) — pre-
  // fills the pre-login "Privacy Preferences" review screen, and is also the
  // post-login gate's fallback for Company/Admin/Employee accounts (see
  // `aiConciergeAlreadyDecided` below), since only User accounts can persist
  // the decision to the backend (`aiConciergeConsentAt`).
  const [aiConsentChoice, setAiConsentChoice] = useState(() => {
    try {
      const stored = localStorage.getItem('dpp_aiConciergeConsentChoice');
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      return null;
    }
  });

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productNameFilter, setProductNameFilter] = useState('');
  const [productName, setProductName] = useState('');
  const [productModel, setProductModel] = useState('');
  const [productDetail, setProductDetail] = useState('');
  const [aboutProduct, setAboutProduct] = useState('');
  const [productType, setProductType] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [manufactureDate, setManufactureDate] = useState('');
  const [warrantyStatus, setWarrantyStatus] = useState('');
  const [warrantyValidYears, setWarrantyValidYears] = useState(0);
  const [itemCategory, setItemCategory] = useState('');
  const [skuStyleNumber, setSkuStyleNumber] = useState('');
  // GS1 product number, and whether new QR codes carry the GS1 Digital Link.
  const [gtin, setGtin] = useState('');
  const [gs1DigitalLink, setGs1DigitalLink] = useState(false);
  // Shown on the app's Cart / Purchase pages.
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [purchaseUrl, setPurchaseUrl] = useState('');
  // Managed item categories (product form options). Reloaded after the super
  // admin edits them in Manage Categories.
  const [itemCategoryOptions, setItemCategoryOptions] = useState(ITEM_CATEGORY_OPTIONS);
  const [openManageCategories, setOpenManageCategories] = useState(false);
  const [openProductImport, setOpenProductImport] = useState(false);
  // Generate Code page: true while the product list is shown to pick another product.
  const [pickingCodeProduct, setPickingCodeProduct] = useState(false);
  // New products open as a short "quick add" form (name, category, photo,
  // brand); the full studio appears on request or when editing.
  const [quickAdd, setQuickAdd] = useState(false);
  const loadItemCategoryOptions = async () => {
    const list = await getItemCategories();
    if (list.length) setItemCategoryOptions(list.map((c) => ({ value: c.key, label: c.label })));
  };
  useEffect(() => {
    loadItemCategoryOptions();
  }, []);
  const [detailFacts, setDetailFacts] = useState({ material: '', fit: '', wash: '', durability: '', traceableIdentity: '' });
  const [brandInfo, setBrandInfo] = useState({
    name: '',
    detail: '',
    websiteUrl: '',
    logoUrl: '',
    coverUrl: '',
  });
  const [isUploadingBrandLogo, setIsUploadingBrandLogo] = useState(false);
  const [isUploadingBrandCover, setIsUploadingBrandCover] = useState(false);
  // Lifecycle extras (app: Product Lifecycle screen). All optional.
  const [certifications, setCertifications] = useState([]);
  // The brand's own papers for this product (the app's Documents and certificates page).
  const [productDocuments, setProductDocuments] = useState([]);
  const [sustainabilityImpact, setSustainabilityImpact] = useState({ co2Avoided: '', waterSaved: '', energySaved: '', items: [] });
  // selectedProduct is initialized above with localStorage
  const [mintAmount, setMintAmount] = useState(10);
  const [qrcodes, setQrCodes] = useState([]);
  const [securityQRCodes, setSecurityQRCodes] = useState([]);
  // True while the chosen product's codes load (Generate codes shows Loading, not "No … yet").
  const [codesLoading, setCodesLoading] = useState(false);
  const [productImages, setProductImages] = useState([]);
  const [wgImages, setWGImages] = useState([]);
  const [mcImages, setMCImages] = useState([]);
  const [serials, setSerials] = useState([]);
  const [productImageInputs, setProductImageInputs] = useState([]);
  const [productCaptureImages, setProductCaptureImages] = useState([]);
  const [wgCaptureImages, setWGCaptureImages] = useState([]);
  const [mcCaptureImages, setMCCaptureImages] = useState([]);
  const [wgImageInputs, setWGImageInputs] = useState([]);
  const [mcImageInputs, setMCImageInputs] = useState([]);
  const [productFiles, setProductFiles] = useState([]);
  const [productFileInputs, setProductFileInputs] = useState([]);
  const [wgFiles, setWGFiles] = useState([]);
  const [wgFileInputs, setWGFileInputs] = useState([]);
  const [mcFiles, setMCFiles] = useState([]);
  const [mcFileInputs, setMCFileInputs] = useState([]);
  const [warrantyPeriod, setWarrantyPeriod] = useState(0);
  const [identifiers, setIdentifiers] = useState([]);
  const [warrantyUnit, setWarrantyUnit] = useState(0);
  const [guaranteePeriod, setGuaranteePeriod] = useState(0);
  const [guaranteeUnit, setGuaranteeUnit] = useState(0);
  const [manualsAndCerts, setManualsAndCerts] = useState({
    public: '',
    private: '',
  });
  const [productVideos, setProductVideos] = useState([]);
  // Videos for each data step, shown on the matching app Lifecycle tab.
  const [tabVideos, setTabVideos] = useState(EMPTY_TAB_VIDEOS);
  const setTabVideoList = (key) => (list) => setTabVideos((prev) => ({ ...prev, [key]: list }));
  // Which upload buttons are busy, so each shows "Uploading…" while it works.
  const [uploadingKeys, setUploadingKeys] = useState({});
  const setUploadingKey = (key, busy) => setUploadingKeys((prev) => {
    const next = { ...prev };
    if (busy) next[key] = true; else delete next[key];
    return next;
  });
  const [wgVideos, setWGVideos] = useState([]);
  const [mcVideos, setMCVideos] = useState([]);
  const [noWarranty, setNoWarranty] = useState(false);
  const [lifetimeWarranty, setLifetimeWarranty] = useState(false);
  const [noGuarantee, setNoGuarantee] = useState(false);
  const [lifetimeGuarantee, setLifetimeGuarantee] = useState(false);
  const [updates, setUpdates] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [page, setPage] = useState(1);

  const [isMinting, setIsMinting] = useState(false);
  // Read inside the live-update handler (which keeps its first render's state).
  const isMintingRef = useRef(false);
  useEffect(() => { isMintingRef.current = isMinting; }, [isMinting]);
  const [startAmount, setStartAmount] = useState(0);
  const [mintingProgress, setMintingProgress] = useState(0);

  // Consumer Preview chose a product: Products shows it selected (once).
  const keepProductOnOpenRef = useRef(false);
  const productImageInputRefs = useRef([]);
  const productFileInputRefs = useRef([]);
  const wgImageInputRefs = useRef([]);
  const wgFileInputRefs = useRef([]);
  const mcImageInputRefs = useRef([]);
  const mcFileInputRefs = useRef([]);

  const productCardRef = useRef(null);
  const productWebcamRef = useRef(null);
  const wgWebcamRef = useRef(null);
  const mcWebcamRef = useRef(null);

  const [parentProduct, setParentProduct] = useState(null);
  const [parentProductCount, setParentProductCount] = useState(0);
  const [captureStart, setCaptureStart] = useState([false, false, false]);
  const [isEditing, setIsEditing] = useState(0);

  const [materialSize, setMaterialSize] = useState({ size: '', materials: [] });
  const [maintenance, setMaintenance] = useState({ iconIds: [], description: '', tips: [] });
  // Repair / resell / rent / recycle in detail. `disposal` (below) keeps
  // each service's web link in its old place, for older apps and exports.
  // A new product offers every second-life service from the start, with
  // requests in the app on (client 2026-12-10); the brand turns off what it
  // does not offer.
  const newProductCircularity = () => {
    const c = normalizeCircularity(null, null, { trim: false });
    Object.keys(c).forEach((k) => { c[k] = { ...c[k], enabled: true, acceptRequests: true }; });
    return c;
  };
  const [circularity, setCircularity] = useState(newProductCircularity);
  const changeCircularity = (next) => {
    setCircularity(next);
    setDisposal(disposalFromCircularity(next));
  };
  const [disposal, setDisposal] = useState({
    repairUrl: '',
    reuseUrl: '',
    rentalUrl: '',
    disposeUrl: '',
  });
  const [traceabilityEsg, setTraceabilityEsg] = useState({
    madeIn: '',
    originCountry: '',
    materialOrigins: [],
    shippingLog: '',
    distance: '',
    co2Production: '',
    co2Transportation: '',
    route: { origin: '', destination: '', mode: '', emissions: '' },
  });

  const [openPrintModal, setOpenPrintModal] = useState(false);
  const [openPreviewModal, setOpenPreviewModal] = useState(false);
  const [openOwnerDialog, setOpenOwnerDialog] = useState(false);
  const [ownerInfo, setOwnerInfo] = useState(null);
  const [openProductHistory, setOpenProductHistory] = useState(false);
  const [historyProduct, setHistoryProduct] = useState(null);
  const [openTransferDialog, setOpenTransferDialog] = useState(false);
  const [transferProduct, setTransferProduct] = useState(null);

  // Load state from localStorage
  const loadStateFromStorage = (key, defaultValue) => {
    try {
      const stored = localStorage.getItem(`dpp_${key}`);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error(`Error loading ${key} from storage:`, error);
    }
    return defaultValue;
  };

  // Save state to localStorage
  const saveStateToStorage = (key, value) => {
    try {
      localStorage.setItem(`dpp_${key}`, JSON.stringify(value));
    } catch (error) {
      console.error(`Error saving ${key} to storage:`, error);
    }
  };

  const navigate = useNavigate();
  const location = useLocation();
  // The URL wins (so a bookmark or the browser Back button lands on the
  // right page); localStorage is only the fallback for a bare /admin visit.
  const [activePage, setActivePage] = useState(
    () => pageFromPath(location.pathname) || loadStateFromStorage('activePage', 'home')
  );
  // The page on screen, for Back's steps (utils/pageBack).
  noteBackPage(activePage);

  // Keep the address bar in step with the page (push, so Back works). The
  // product dialog ('newProduct') is an overlay on Products, not a page of
  // its own, so it doesn't get an address.
  useEffect(() => {
    if (!company || activePage === 'newProduct') return;
    if (pageFromPath(location.pathname) !== activePage) {
      navigate(`/admin/${activePage}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage, company]);

  // When Back was last pressed (top bar or browser), for pages that ask
  // something on arrival (the no-products popup).
  const backPressedAtRef = useRef(0);
  const browserBackRef = useRef(false);
  // Browser Back / Forward: follow the address bar.
  useEffect(() => {
    const fromUrl = pageFromPath(location.pathname);
    if (fromUrl && fromUrl !== activePage) { browserBackRef.current = true; setActivePage(fromUrl); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // activePage persists across sessions via localStorage (see saveStateToStorage
  // below), so a Supervisor employee could otherwise land straight back on a
  // page (Chat, Users, ESG…) a previous Company session left behind on this
  // browser. Force them back to Dashboard the moment that happens.
  // The first page: Home (client 2026-12-16); consumers keep their Dashboard.
  const homePage = isAppUser ? 'dashboard' : 'home';
  // Whether this role may open a page (the same gates as the menu); the
  // Home page shows only what passes.
  const canOpenPage = (page) => {
    // Pages only the super admin manages, and the one page (worker app
    // steps, a per-company setting) the super admin has no company for.
    const ADMIN_ONLY = ['users', 'companies', 'notifications'];
    const allowed = isWorkingEmployee
      ? WORKING_EMPLOYEE_ALLOWED_PAGES
      : isEmployeeActor
        ? EMPLOYEE_ALLOWED_PAGES
        : isAppUser
          ? APP_USER_ALLOWED_PAGES
          : isAdmin
            ? KNOWN_PAGES
            : KNOWN_PAGES.filter((p) => !ADMIN_ONLY.includes(p));
    // Pages a role's menu hides can't be opened by typing their address.
    const hiddenForRole = (page) => (
      (page === 'shipmentInspection' && !canSeeShipmentInspection)
      || (['itemSearch', 'security', 'serviceRequests', 'brand', 'preOwned', 'recycling', 'secondLifeSettings'].includes(page) && !canSeeItemSearch && !isWorkingEmployee)
      || (page === 'employeeAuditLog' && !canSeeStaffManagement)
      || (page === 'processSteps' && !(isAdmin || isCompanyAccount || isSupervisor))
    );
    // Opening a product's own code panel ('newProduct' in print mode) stays
    // reachable from the Products page for read-only roles.
    // RFID Scan exists only in the desktop app; a browser bookmark or typed
    // /admin/rfidScan lands on Dashboard instead.
    const desktopOnlyBlocked = page === 'rfidScan' && !canSeeRfidScan;
    // The legal pages are open to everyone signed in (client 2026-12-21).
    if (['privacy', 'terms', 'legal', 'privacyPreferences'].includes(page)) return true;
    // Edit profile: the super admin and company staff (client 2026-12-23).
    if (page === 'editProfile') return isAdmin || isEmployeeActor;
    return !desktopOnlyBlocked && !hiddenForRole(page) && (allowed.includes(page) || page === 'newProduct');
  };
  useEffect(() => {
    if (!company) return;
    if (!canOpenPage(activePage)) {
      setActivePage(homePage);
      return;
    }
    // The product window without a product to show (e.g. a working employee
    // typing /admin/newProduct): back to Products instead of a blank page.
    if (activePage === 'newProduct' && !canEditProducts && !selectedProduct) {
      setActivePage('products');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company, isAdmin, isEmployeeActor, isWorkingEmployee, isAppUser, activePage]);
  const [previousPage, setPreviousPage] = useState(() => loadStateFromStorage('previousPage', 'home'));
  // The pages visited, in order (client 2026-12-09): every Back (the top
  // bar's <, the editor's "<- Products") returns to the page actually
  // visited before, never round in a loop. Coming back to the page before
  // (also with the browser's Back) steps the list back; any other page is
  // added. Kept for the browser tab's session.
  const visitsRef = useRef((() => {
    try { const v = JSON.parse(window.sessionStorage.getItem('yometel.visits') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  })());
  useEffect(() => {
    const v = visitsRef.current;
    if (v[v.length - 1] !== activePage) {
      if (v.length >= 2 && v[v.length - 2] === activePage) v.pop();
      else v.push(activePage);
      if (v.length > 60) v.splice(0, v.length - 60);
      try { window.sessionStorage.setItem('yometel.visits', JSON.stringify(v)); } catch (e) { /* storage off */ }
    }
  }, [activePage]);
  // A search box's AI sends the user to another page (components/AskField):
  // that page opens on its chooser, with the search filled in.
  const goRef = useRef(null);
  useEffect(() => {
    const onGo = (e) => {
      const page = e.detail?.page;
      if (!page || !goRef.current) return;
      clearPageChoices();
      goRef.current(page, e.detail?.query || '');
    };
    window.addEventListener('dpp-ai-go', onGo);
    return () => window.removeEventListener('dpp-ai-go', onGo);
  }, []);
  // The product window's own history (see goStep / backPress).
  const editorHistoryRef = useRef([]);
  useEffect(() => { if (activePage !== 'newProduct') editorHistoryRef.current = []; }, [activePage]);
  // Where Back goes: the last page visited before this one (the product
  // window is not a page of its own), else `fallback`.
  const backTarget = (fallback = homePage) => {
    const v = visitsRef.current;
    for (let i = v.length - 1; i >= 0; i -= 1) {
      if (v[i] !== activePage && v[i] !== 'newProduct') return v[i];
    }
    return fallback;
  };
  const [selectedProduct, setSelectedProduct] = useState(() => loadStateFromStorage('selectedProduct', null));
  useBackTrail(selectedProduct, setSelectedProduct, true, (p) => p?._id || '');
  // Sustainability: the product chosen there, kept across Life cycle / ESG.
  const [sustainProductId, setSustainProductId] = useState('');
  // Consumers: the product opened from Favorites or Recommendations.
  const [shopperView, setShopperView] = useState(null);
  useEffect(() => {
    if (activePage === 'productView' && !shopperView) setActivePage('favorites');
  }, [activePage, shopperView]);
  const [detailTab, setDetailTab] = useState(0);
  const [lifeTab, setLifeTab] = useState('repair');
  const [photoPick, setPhotoPick] = useState(false);
  // A photo or picture of the product editor shown full screen (client 2026-12-11).
  const [mediaView, setMediaView] = useState(null);
  // Which product panel to show: 'edit' (product form), 'experience' (the
  // consumer's page preview + passport readiness) or 'print' (QR generate/print).
  const [productPanelMode, setProductPanelMode] = useState('edit');

  // Unsaved-changes guard for the product form: remember what the form held
  // when it opened, and ask before closing if anything differs.
  // Open for the whole studio (not only the Data part), so moving between
  // its parts never forgets that something was changed.
  const productFormOpen = activePage === 'newProduct' && canEditProducts;
  const productFormSignature = JSON.stringify([
    productName, productModel, aboutProduct, productType, color, size, manufactureDate,
    warrantyStatus, warrantyValidYears, itemCategory, skuStyleNumber, gtin, gs1DigitalLink, price, currency, purchaseUrl, detailFacts, brandInfo,
    productImages, productFiles, productVideos, tabVideos, materialSize, maintenance, disposal, circularity,
    traceabilityEsg, certifications, productDocuments, sustainabilityImpact, parentProduct, parentProductCount,
  ]);
  const productFormSnapshotRef = useRef(null);
  useEffect(() => {
    productFormSnapshotRef.current = productFormOpen ? productFormSignature : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productFormOpen, isEditing]);
  const isProductFormDirty = productFormOpen
    && productFormSnapshotRef.current !== null
    && productFormSnapshotRef.current !== productFormSignature;
  // The product as the form currently holds it — what the studio's preview
  // and passport-readiness panel are drawn from.
  const formProduct = {
    name: productName,
    model: productModel,
    aboutProduct,
    productType, color, size, manufactureDate, warrantyStatus, warrantyValidYears,
    itemCategory, skuStyleNumber: skuStyleNumber.trim(),
    detailFacts,
    brandInfo,
    images: productImages,
    files: productFiles,
    videos: productVideos,
    tabVideos,
    materialSize,
    maintenance,
    disposal,
    circularity,
    traceabilityEsg,
    certifications,
    documents: productDocuments,
    sustainabilityImpact,
  };
  // The brands this account can see (Brand page), each with its details and
  // its product page design. A new product starts from one of them, and the
  // previews are drawn in the design of the product's own brand.
  const [brands, setBrands] = useState([]);
  // The brand the Brand page should open on ({ companyId, name }), when
  // another page sends the user there.
  const [brandPageTarget, setBrandPageTarget] = useState(null);
  // Super admin: the company chosen on the Employees page.
  const [employeesCompanyId, setEmployeesCompanyId] = useState(() => pageCompanyChoice('employees') || '');
  // Back undoes these choices in the order they were made on their page
  // (client 2026-12-10); one handed over from another page is not undone.
  useBackTrail(employeesCompanyId, setEmployeesCompanyId);
  useBackTrail(brandPageTarget, (old) => setBrandPageTarget((t) => ({ ...(t || {}), companyId: old?.companyId || '' })), true, (t) => t?.companyId || '');
  useBackTrail(sustainProductId, setSustainProductId);
  useBackTrail(pickingCodeProduct, setPickingCodeProduct);
  // Super admin: the brand company a new product is added to.
  const [productCompanyId, setProductCompanyId] = useState('');
  // The product just added, while the "What next?" window is open.
  const [addedProduct, setAddedProduct] = useState(null);
  useEffect(() => {
    if (!company || !token || isAppUser) return;
    let cancelled = false;
    listBrands(token).then((res) => {
      if (!cancelled) setBrands(res?.brands || []);
    });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company?._id, token]);
  // The brand a product belongs to: same company, same brand name.
  const brandOf = (companyRef, brandName) => {
    const companyId = String(companyRef?._id || companyRef || '');
    const name = String(brandName || '').trim().toLowerCase();
    return brands.find((b) => String(b.company_id) === companyId && String(b.name || '').trim().toLowerCase() === name) || null;
  };
  // This account's own brands (for the super admin: of its own account only).
  const ownBrands = brands.filter((b) => String(b.company_id) === String(company?._id || ''));
  // The company the product in the form belongs to (the super admin can open
  // another company's product), and the design of the brand typed into it.
  const formCompanyId = String((isEditing && (selectedProduct?.company_id?._id || selectedProduct?.company_id)) || (isAdmin && productCompanyId) || company?._id || '');
  // One brand per company: the product shows its company's brand (the super
  // admin's own account is not a brand; its products keep what they have).
  // One company = one brand: the product's company's brand.
  const formBrand = brands.find((b) => String(b.company_id) === formCompanyId) || brandOf(formCompanyId, brandInfo.name) || null;
  // The design being changed on the Experience step (null: as saved).
  const [designDraft, setDesignDraft] = useState(null);
  const [designSaving, setDesignSaving] = useState(false);
  useEffect(() => { setDesignDraft(null); }, [formBrand?._id]);
  // Saved with the product (Save changes); true when there was nothing to
  // save or it worked.
  const saveDesign = async () => {
    if (!formBrand || !designDraft) return true;
    if (JSON.stringify(normalizeDppTheme(designDraft)) === JSON.stringify(normalizeDppTheme(formBrand.dppTheme))) { setDesignDraft(null); return true; }
    setDesignSaving(true);
    const res = await updateBrandById(token, formBrand._id, { dppTheme: normalizeDppTheme(designDraft) });
    setDesignSaving(false);
    if (!res.ok) { notifyError(res.message); return false; }
    setBrands((list) => list.map((b) => (b._id === formBrand._id ? { ...b, ...(res.data || {}), dppTheme: res.data?.dppTheme || normalizeDppTheme(designDraft) } : b)));
    setDesignDraft(null);
    return true;
  };
  // Brand companies the super admin can add a product to.
  const brandCompanies = brands.filter((b, i, all) => String(b.company_id) !== String(company?._id || '')
    && all.findIndex((x) => String(x.company_id) === String(b.company_id)) === i);
  useEffect(() => {
    if (!formBrand) return;
    setBrandInfo((prev) => ({
      name: formBrand.name || prev.name,
      detail: formBrand.detail || prev.detail,
      websiteUrl: formBrand.websiteUrl || prev.websiteUrl,
      logoUrl: formBrand.logoUrl || prev.logoUrl,
      coverUrl: formBrand.coverUrl || prev.coverUrl,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formBrand?._id, formBrand?.name, formBrand?.logoUrl, formBrand?.detail, formBrand?.websiteUrl, formBrand?.coverUrl]);
  const [sidebarOpen, setSidebarOpen] = useState(() => loadStateFromStorage('sidebarOpen', true));
  const [profileMenuAnchor, setProfileMenuAnchor] = useState(null);
  // Privacy and legal opens right in the menu (client 2026-12-20).
  const [legalOpen, setLegalOpen] = useState(false);
  // Rental management in the menu: null = open while one of its pages is on.
  // The menu group opened by hand ('' = all closed, null = the open page's).
  const [menuGroup, setMenuGroup] = useState(null);
  // The super admin's Scans page: one company and period for both its tabs.
  const [scanFilter, setScanFilter] = useState(NO_SCAN_FILTER);
  // Suspected copies: the code to open in its product (Traceability).
  const [itemSearchCode, setItemSearchCode] = useState(null);
  // Mobile/tablet: the left nav becomes a toggleable overlay drawer.
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  // The product editor shows its step list and live preview beside the form.
  const wideEditor = useMediaQuery('(min-width:1280px)');
  // Small laptops (the CEO's 1280 x 720, up to 1366 wide): shorter top-bar buttons.
  const compactBar = useMediaQuery('(max-width:1366px)');
  // The window's height: the menu's rows are sized from it (below).
  const [winH, setWinH] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 900));
  useEffect(() => {
    const on = () => setWinH(window.innerHeight);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  // The product editor as a page (wide screens, the full form).
  // Not tied to activePage: when the menu leaves the editor, the dialog must
  // close as the same in-page element. Switching it to a portal with a
  // backdrop while closing left an invisible layer over the next page
  // (nothing could be clicked).
  // The product editor is a page at every laptop size (client 2026-12-10:
  // the same as on a large screen), not a pop-up below 1280 px.
  const editorPageWide = useMediaQuery('(min-width:800px)');
  const editorAsPage = editorPageWide && !quickAdd && canEditProducts;
  // Two pages under one menu item share a title, with tabs under the header.
  // The tab strip's height, for pages that size themselves to the window
  // (--page-tabs-h); when it changes they measure again, as on a resize.
  const contentRef = React.useRef(null);
  useEffect(() => {
    const box = contentRef.current;
    const strip = document.getElementById('page-tabs');
    if (!box || !strip || typeof ResizeObserver === 'undefined') return undefined;
    let last = 0;
    const read = () => {
      const h = Math.round(strip.getBoundingClientRect().height);
      if (h === last) return;
      last = h;
      box.style.setProperty('--page-tabs-h', `${h}px`);
      window.dispatchEvent(new Event('resize'));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(strip);
    return () => ro.disconnect();
  }, []);
  // The toolbar's title: what the page's PageHeader reports, else its menu name.
  const [barTitles, setBarTitles] = useState({});
  const activePageRef = React.useRef(activePage);
  activePageRef.current = activePage;
  useEffect(() => onBarTitle((title) => {
    const page = activePageRef.current;
    setBarTitles((m) => (m[page] === title ? m : { ...m, [page]: title }));
  }), []);
  const navLabelOf = (page) => {
    const extra = { editProfile: 'Edit profile', profile: 'My profile', allNotifications: 'Notifications', newProduct: 'New product', editProduct: 'Edit product', itemSearch: 'Traceability', security: 'Suspected copies', esg: 'Sustainability', chat: 'Consumer app preview', favorites: 'Favourites', privacy: 'Privacy and legal', terms: 'Privacy and legal', legal: 'Privacy and legal', privacyPreferences: 'Privacy and legal' };
    return extra[page] || NAV_LABELS[page] || '';
  };

  const sharedHeader = (() => {
    // Super admin: consumer scans and staff scans are one page with two tabs
    // (client 2026-12-31); a Supervisor has a page for each.
    if (isAdmin && (activePage === 'history' || activePage === 'captureHistory')) {
      return { title: 'Scans', tabs: [['history', 'Consumer scans'], ['captureHistory', 'Staff scans']], active: activePage, onChange: (p) => go(p) };
    }
    if (activePage === 'lca' || activePage === 'esg') {
      return { title: 'Sustainability', tabs: [['lca', 'Life cycle'], ['esg', 'ESG']], active: activePage, onChange: (p) => go(p) };
    }
    // The three legal pages: one page with tabs, as in the account menu.
    if (['privacy', 'terms', 'legal', 'privacyPreferences'].includes(activePage)) {
      return { title: 'Privacy and legal', tabs: [['privacy', 'Privacy policy'], ['terms', 'Terms of use'], ['legal', 'Legal notice'], ['privacyPreferences', 'Privacy preferences']], active: activePage, onChange: (p) => go(p) };
    }
    return null;
  })();

  // Save state to localStorage whenever it changes
  useEffect(() => {
    saveStateToStorage('activePage', activePage);
    // The menu opens the group the page is in.
    setMenuGroup(null);
  }, [activePage]);

  useEffect(() => {
    saveStateToStorage('previousPage', previousPage);
  }, [previousPage]);

  useEffect(() => {
    saveStateToStorage('selectedProduct', selectedProduct);
  }, [selectedProduct]);

  useEffect(() => {
    saveStateToStorage('sidebarOpen', sidebarOpen);
  }, [sidebarOpen]);

  productImageInputRefs.current = productImageInputs.map(
    (_, i) => productImageInputRefs.current[i] ?? React.createRef(),
  );
  productFileInputRefs.current = productFileInputs.map(
    (_, i) => productFileInputRefs.current[i] ?? React.createRef(),
  );
  wgImageInputRefs.current = wgImageInputs.map(
    (_, i) => wgImageInputRefs.current[i] ?? React.createRef(),
  );
  wgFileInputRefs.current = wgFileInputs.map(
    (_, i) => wgFileInputRefs.current[i] ?? React.createRef(),
  );
  mcImageInputRefs.current = mcImageInputs.map(
    (_, i) => mcImageInputRefs.current[i] ?? React.createRef(),
  );
  mcFileInputRefs.current = mcFileInputs.map(
    (_, i) => mcFileInputRefs.current[i] ?? React.createRef(),
  );

  useEffect(() => {
    if (!selectedProduct || !company) return;

    const socketUrl = process.env.REACT_APP_SOCKET_URL || 'https://api.innosynch.com/';
    const socket = io(socketUrl);

    socket.on('connect', () => {
      // connected
    });

    socket.on('Refresh product data', async () => {
      if (!selectedProduct) return;

      await loadProductsForCurrentCompany();

      const selectedProductData = await getSelectedProductData(
        selectedProduct._id,
      );
      if (selectedProductData) {
        setTotalAmount(selectedProductData.total_minted_amount || 0);
      } else {
        // Product was deleted or not found
        setSelectedProduct(null);
        setTotalAmount(0);
      }
      // While codes are being created only the progress moves; the new
      // codes appear together once all are made (client 2026-12-10: half a
      // batch showing first looked unfinished).
      if (isMintingRef.current) return;
      const res = await getProductQRcodes(selectedProduct._id, 1);
      setQrCodes(res);
      const identiferRes = await getProductIdentifiers(selectedProduct._id, 1);
      setIdentifiers(identiferRes);
      setPage(1);
    });

    return () => {
      socket.disconnect();
    };
  }, [selectedProduct, company]);

  useEffect(() => {
    const amount = Number(mintAmount);
    if (isMinting && amount > 0) {
      const minted = (Number(totalAmount) || 0) - (Number(startAmount) || 0);
      const pct = Math.ceil((minted * 100) / amount);
      // Guard against NaN/Infinity (e.g. when totalAmount isn't loaded yet) and clamp 0–100.
      setMintingProgress(Number.isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0);
    }
  }, [totalAmount, isMinting, mintAmount, startAmount]);

  // Shared by every passwordless auth method: once we have a signed-in actor,
  // send them to the dashboard. If their profile isn't complete yet, the
  // top-level `needsProfileCompletion` gate below shows the profile-completion
  // form instead regardless of activePage.
  const handleAuthSuccess = (user) => {
    if (!user) return;
    setActivePage('home');
    // Supervisors, employees and the super admin: the AI Concierge note in
    // the sign-in card first (client 2026-12-23), until they agree on this
    // browser.
    const superAdmin = user.role === 'super' || user.role === 'admin' || user.name === 'admin';
    if (user.actorKind === 'Employee' || superAdmin) {
      let agreed = false;
      try { agreed = !!localStorage.getItem(`dpp_staffConcierge_${user.employeeId || user._id || user.email}`); } catch (e) { /* private mode */ }
      if (!agreed) setStaffWelcome(true);
    }
  };

  const googleCredentialHandler = async (idToken) => {
    const user = await loginWithGoogle(idToken);
    handleAuthSuccess(user);
  };

  const appleCredentialHandler = async (identityToken, appleUser) => {
    const user = await loginWithApple(identityToken, appleUser);
    handleAuthSuccess(user);
  };

  // Returns { ok, message } straight through so the AuthPage OTP UI can show
  // inline state (sent / rate-limited / failed).
  const requestOtpHandler = async (email, mode) => requestOtp(email, mode);

  // Test sign-in (until release): Admin / Company Supervisor / Company
  // Employee / Consumer, each straight into its test account.
  const previewLoginHandler = async (role, creds) => {
    const res = await previewLogin(role, creds);
    if (res?.ok) handleAuthSuccess(res.user);
    return res;
  };

  const verifyOtpHandler = async (email, code, mode) => {
    const res = await verifyOtp(email, code, mode);
    if (res?.ok) handleAuthSuccess(res.user);
    return res;
  };

  const completeProfileHandler = async (data) => {
    const normalizedName = (data?.name || '').trim();
    if (
      !normalizedName ||
      !data?.email ||
      !data?.firstName ||
      !data?.lastName ||
      !data?.addressStreet ||
      !data?.addressCity ||
      !data?.addressZipCode ||
      !data?.addressCountry ||
      !data?.phoneNumber
    ) { // Region, gender and date of birth are optional (GDPR data minimisation, 2026-12-17).
      notify('Please fill in every field marked with *.', 'warning');
      return;
    }

    try {
      const usernameExists = await checkUsernameExists(normalizedName);
      if (usernameExists) {
        notify('That username is already taken. Please choose a different one.', 'warning');
        return;
      }

      const user = await completeProfile({
        name: normalizedName,
        // The profile-completion form only collects the fields the backend's
        // 'agent' branch requires; extend with a userType toggle if the
        // client-only fields (age/country) ever need to be collected here too.
        userType: 'agent',
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        addressStreet: data.addressStreet,
        addressCity: data.addressCity,
        addressState: data.addressState,
        addressZipCode: data.addressZipCode,
        addressCountry: data.addressCountry,
        phoneNumber: data.phoneNumber,
        gender: data.gender,
        dateOfBirth: data.dateOfBirth,
      });

      handleAuthSuccess(user);
    } catch (error) {
      console.error('Profile completion error:', error);
    }
  };

  // Persists the choice locally (source of truth — this is a preference, not
  // an auth-gated action) and best-effort syncs it to the account if one is
  // signed in. Never blocks on the sync failing: an auth/network hiccup must
  // not trap the user on this screen.
  const persistAiConsentChoice = async (consent) => {
    const choice = { consent, decidedAt: Date.now() };
    saveStateToStorage('aiConciergeConsentChoice', choice);
    setAiConsentChoice(choice);
    if (company) {
      const updated = await saveAiConciergeConsent(consent);
      if (!updated) {
        console.warn('Could not sync AI Concierge consent to account');
      }
    }
  };

  // Pre-login gate (see `aiConsentChoice` above) — clearing it here falls
  // through to whatever the next render pass decides (Login if signed out,
  // straight to the dashboard if a session happens to already exist).
  const handleAiConsentGateSubmit = async (consent) => {
    setAiConsentBusy(true);
    await persistAiConsentChoice(consent);
    setAiConsentBusy(false);
  };

  // "Privacy Preferences" link — always returns to wherever it was opened
  // from once the local choice is updated.
  const handleAiConsentSubmit = async (consent) => {
    setAiConsentBusy(true);
    setAiConsentError('');
    await persistAiConsentChoice(consent);
    setAiConsentBusy(false);
    setShowPrivacyPreferences(false);
  };

  const resetFields = () => {
    setProductName('');
    setProductModel('');
    setProductDetail('');
    setAboutProduct('');
    setProductType('');
    setColor('');
    setSize('');
    setManufactureDate('');
    setWarrantyStatus('');
    setWarrantyValidYears(0);
    setItemCategory('');
    setSkuStyleNumber('');
    setGtin('');
    setPrice('');
    setCurrency('EUR');
    setPurchaseUrl('');
    setGs1DigitalLink(false);
    setDetailFacts({ material: '', fit: '', wash: '', durability: '', traceableIdentity: '' });
    // A company's new product starts with a brand from its Brand page (its
    // first one — with several, the quick-add form lets the user pick), so
    // adding a product does not mean typing the brand in again.
    // With neither it starts from the company's own name — never another
    // brand's. The super admin (who sees every company's products) types
    // the brand in.
    const ownBrand = isAdmin
      ? null
      : (ownBrands.find((b) => b.logoUrl) || ownBrands[0] || products.find((p) => p.brandInfo?.name && p.brandInfo?.logoUrl)?.brandInfo || null);
    setBrandInfo({
      name: ownBrand?.name || (isAdmin ? '' : (company?.name || '')),
      detail: ownBrand?.detail || '',
      websiteUrl: ownBrand?.websiteUrl || '',
      logoUrl: ownBrand?.logoUrl || '',
      coverUrl: ownBrand?.coverUrl || '',
    });
    // New product opens the full editor straight away (no quick-add step).
    setQuickAdd(false);
    setProductCompanyId(isAdmin ? (brandPageTarget?.companyId || '') : '');
    setIsUploadingBrandLogo(false);
    setIsUploadingBrandCover(false);
    setCertifications([]);
    setProductDocuments([]);
    setSustainabilityImpact({ co2Avoided: '', waterSaved: '', energySaved: '', items: [] });
    setProductImages([]);
    setWGImages([]);
    setMCImages([]);
    setProductFiles([]);
    setWGFiles([]);
    setMCFiles([]);
    setProductVideos([]);
    setTabVideos(EMPTY_TAB_VIDEOS);
    setWGVideos([]);
    setMCVideos([]);
    setProductImageInputs([]);
    setWGImageInputs([]);
    setMCImageInputs([]);
    setNoWarranty(false);
    setLifetimeWarranty(false);
    setNoGuarantee(false);
    setLifetimeGuarantee(false);
    setProductFileInputs([]);
    setWGFileInputs([]);
    setMCFileInputs([]);
    setWarrantyPeriod(0);
    setWarrantyUnit(0);
    setGuaranteePeriod(0);
    setGuaranteeUnit(0);
    setProductCaptureImages([]);
    setWGCaptureImages([]);
    setMCCaptureImages([]);
    setManualsAndCerts({
      public: '',
      private: '',
    });
    setParentProduct(null);
    setParentProductCount(0);
    setIsEditing(0);
    setUpdates(0);
    setDetailTab(0);
    setShowFieldErrors(false);
    setMaterialSize({ size: '', materials: [] });
    setMaintenance({ iconIds: [], description: '', tips: [] });
    setDisposal({ repairUrl: '', reuseUrl: '', rentalUrl: '', disposeUrl: '' });
    setCircularity(newProductCircularity());
    setTraceabilityEsg({
      madeIn: '',
      originCountry: '',
      materialOrigins: [],
      shippingLog: '',
      distance: '',
      co2Production: '',
      co2Transportation: '',
      route: { origin: '', destination: '', mode: '', emissions: '' },
    });
  };

  const handleBrandLogoChange = async (event) => {
    event.stopPropagation();
    const file = await cropImage(event.target.files?.[0], CROP.logo);
    if (!file) { event.target.value = ''; return; }
    try {
      setIsUploadingBrandLogo(true);
      const body = new FormData();
      body.append('file', file);
      const uploadedUrl = await uploadFile(body);
      if (uploadedUrl) {
        setBrandInfo((prev) => ({ ...prev, logoUrl: uploadedUrl }));
      } else {
        notifyError('The logo could not be uploaded. Please try another image.');
      }
    } catch (error) {
      console.error('Brand logo upload failed:', error);
      notifyError('The logo could not be uploaded. Please try another image.');
    } finally {
      setIsUploadingBrandLogo(false);
      event.target.value = '';
    }
  };

  const handleBrandCoverChange = async (event) => {
    event.stopPropagation();
    const file = await cropImage(event.target.files?.[0], CROP.cover);
    if (!file) { event.target.value = ''; return; }
    try {
      setIsUploadingBrandCover(true);
      const body = new FormData();
      body.append('file', file);
      const uploadedUrl = await uploadFile(body);
      if (uploadedUrl) {
        setBrandInfo((prev) => ({ ...prev, coverUrl: uploadedUrl }));
      } else {
        notifyError('The cover image could not be uploaded. Please try another image.');
      }
    } catch (error) {
      console.error('Brand cover upload failed:', error);
      notifyError('The cover image could not be uploaded. Please try another image.');
    } finally {
      setIsUploadingBrandCover(false);
      event.target.value = '';
    }
  };

  // Generic small-icon upload for certification / material-origin / impact rows.
  // Icons are cropped square first; certificate and document files (a PDF or
  // a picture of the paper) are uploaded as they are.
  const uploadRowIcon = async (event, apply, key) => {
    const isFile = /^(certFile|docFile)/.test(String(key || ''));
    const file = await cropImage(event.target.files?.[0], isFile ? { skip: true } : CROP.icon);
    if (!file) { event.target.value = ''; return; }
    if (key) setUploadingKey(key, true);
    try {
      const body = new FormData();
      body.append('file', file);
      const url = await uploadFile(body);
      if (url) apply(url);
      else notifyError('The icon could not be uploaded. Please try another image.');
    } catch (e) {
      notifyError('The icon could not be uploaded. Please try another image.');
    } finally {
      if (key) setUploadingKey(key, false);
      event.target.value = '';
    }
  };

  // Required fields, in the order they appear in the form. Drives both the
  // Save button and the "Still needed" hint so the two never disagree.
  const missingProductFields = () => [
    !productName.trim() && 'Product name',
    !itemCategory && 'Item category',
    productImages.length === 0 && 'At least one product photo',
    !brandInfo.name.trim() && 'Brand',
  ].filter(Boolean);

  const [savingProduct, setSavingProduct] = useState(false);
  // Turns on red "required" marks after the user presses Next / Add product
  // with something missing (not before — an empty new form shouldn't shout).
  const [showFieldErrors, setShowFieldErrors] = useState(false);

  // Checks the required fields; if any are missing, shows them in red, goes
  // to step 1 where they all live, scrolls to the first one and says what's
  // needed. Returns true when everything required is filled in.
  const validateRequiredProductFields = () => {
    const missing = missingProductFields();
    if (!missing.length) return true;
    setShowFieldErrors(true);
    setDetailTab(0);
    notify(`Please fill in: ${missing.join(', ')}.`, 'warning');
    setTimeout(() => {
      const first = document.querySelector('[role="dialog"] .Mui-error, [role="dialog"] [data-required-missing="true"]');
      if (first) {
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const input = first.querySelector ? first.querySelector('input, textarea') : null;
        if (input) input.focus({ preventScroll: true });
      }
    }, 150);
    return false;
  };

  // After a product is saved: close the window and open Generate Code with
  // the product selected (its codes are the next step).
  const openCodesFor = (prod) => {
    resetFields();
    setProductPanelMode('edit');
    keepGenerateSelectionRef.current = true;
    selectGenerateCodeProduct(prod);
    setPickingCodeProduct(false);
    go('generateCode');
    // Start at the top of Generate Code (the editor had scrolled down).
    const toTop = () => {
      window.scrollTo({ top: 0 });
      document.querySelectorAll('main, [data-main-scroll]').forEach((el) => { el.scrollTop = 0; });
      document.scrollingElement && (document.scrollingElement.scrollTop = 0);
    };
    setTimeout(toTop, 0);
    setTimeout(toTop, 300);
  };

  // Every YouTube link must be a real YouTube video address (client
  // 2026-12-10); uploaded files are fine as they are.
  const youtubeLinksOk = () => {
    const lists = [productVideos, ...Object.values(tabVideos || {})].filter(Array.isArray);
    const bad = lists.flat().find((v) => v && String(v.url || '').trim() && !isVideoFileUrl(v.url) && !getYoutubeVideoId(v.url));
    if (!bad) return true;
    notify(`“${String(bad.url).trim()}” is not a YouTube video link. Please paste the address of the video, e.g. https://www.youtube.com/watch?v=…`, 'warning');
    return false;
  };

  const addProductHandler = async ({ thenCodes = false } = {}) => {
    if (!youtubeLinksOk()) return;
    if (!validateRequiredProductFields()) return;
    // The DPP UI Design changes (the brand's design) are saved too.
    if (!(await saveDesign())) return;
    setSavingProduct(true);
    const ok = await addProduct({
      name: productName,
      model: productModel,
      detail: productDetail,
      aboutProduct,
      productType, color, size, manufactureDate, warrantyStatus, warrantyValidYears,
      itemCategory, skuStyleNumber: skuStyleNumber.trim(),
      gtin: gtin.trim(), gs1DigitalLink: !!gtin.trim(),
      price: price === '' ? null : Number(price), currency: currency.trim().toUpperCase() || 'EUR', purchaseUrl: purchaseUrl.trim(),
      detailFacts,
      brandInfo,
      company_id: isAdmin && productCompanyId ? productCompanyId : company._id,
      images: productImages,
      files: productFiles,
      videos: productVideos,
      tabVideos,
      serials,
      materialSize,
      maintenance,
      disposal,
      circularity: normalizeCircularity(circularity, disposal),
      traceabilityEsg,
      certifications,
      documents: cleanDocuments(productDocuments),
      sustainabilityImpact,
      warrantyAndGuarantee: {
        images: wgImages,
        files: wgFiles,
        videos: wgVideos,
        warranty: {
          period: warrantyPeriod,
          unit: warrantyUnit,
          notime: noWarranty,
          lifetime: lifetimeWarranty,
        },
        guarantee: {
          period: guaranteePeriod,
          unit: guaranteeUnit,
          notime: noGuarantee,
          lifetime: lifetimeGuarantee,
        },
      },
      manualsAndCerts: {
        images: mcImages,
        files: mcFiles,
        videos: mcVideos,
        ...manualsAndCerts,
      },
      parent: parentProduct,
      parentCount: parentProductCount,
    });
    setSavingProduct(false);
    // Keep the form (and everything typed) open if saving failed.
    if (!ok) return;
    const list = await loadProductsForCurrentCompany();
    const savedNew = (list || []).find((p) => p._id === ok._id);
    if (savedNew) {
      openCodesFor(savedNew);
      return;
    }
    resetFields();
    // Redirect to previous page (dashboard or products)
    setActivePage(backTarget('products'));
    // ...and ask what to do next with the new product.
    const added = (list || []).find((p) => p._id === ok._id);
    if (added) setAddedProduct(added);
  };

  // stay: save and stay on this part (a video card's Save, client 2026-12-10).
  const updateProductHandler = async ({ thenCodes = false, stay = false } = {}) => {
    if (!validateRequiredProductFields()) return;
    if (!youtubeLinksOk()) return;
    // The DPP UI Design changes (the brand's design) are saved too.
    if (!(await saveDesign())) return;
    setSavingProduct(true);
    const ok = await updateProduct({
      _id: isEditing,
      name: productName,
      model: productModel,
      detail: productDetail,
      aboutProduct,
      productType, color, size, manufactureDate, warrantyStatus, warrantyValidYears,
      itemCategory, skuStyleNumber: skuStyleNumber.trim(),
      gtin: gtin.trim(), gs1DigitalLink: !!gtin.trim(),
      price: price === '' ? null : Number(price), currency: currency.trim().toUpperCase() || 'EUR', purchaseUrl: purchaseUrl.trim(),
      detailFacts,
      brandInfo,
      // No company_id: an edit never moves a product to the signed-in
      // account's company (saving moved Vellacorte pieces to "Koji Wada").
      images: productImages,
      files: productFiles,
      videos: productVideos,
      tabVideos,
      serials,
      materialSize,
      maintenance,
      disposal,
      circularity: normalizeCircularity(circularity, disposal),
      traceabilityEsg,
      certifications,
      documents: cleanDocuments(productDocuments),
      sustainabilityImpact,
      warrantyAndGuarantee: {
        images: wgImages,
        files: wgFiles,
        videos: wgVideos,
        warranty: {
          period: warrantyPeriod,
          unit: warrantyUnit,
          notime: noWarranty,
          lifetime: lifetimeWarranty,
        },
        guarantee: {
          period: guaranteePeriod,
          unit: guaranteeUnit,
          notime: noGuarantee,
          lifetime: lifetimeGuarantee,
        },
      },
      manualsAndCerts: {
        images: mcImages,
        files: mcFiles,
        videos: mcVideos,
        ...manualsAndCerts,
      },
      parent: parentProduct,
      parentCount: parentProductCount,
    });
    if (!ok) { setSavingProduct(false); return; }
    // Saved, and the lists are fresh: only then the spinner stops and the
    // message shows (client 2026-12-10: no "saved" while still loading).
    const list = await loadProductsForCurrentCompany();
    setSavingProduct(false);
    notifySuccess('Your changes have been saved.');
    const savedEdit = (list || []).find((p) => p._id === isEditing);
    if (savedEdit) {
      productFormSnapshotRef.current = productFormSignature;
      // Save changes on an edit stays in the editor (client 2026-12-11);
      // only the Codes step (thenCodes) opens Generate codes. A new
      // product still goes straight to Generate codes (addProductHandler).
      if (stay || !thenCodes) return true;
      openCodesFor(savedEdit);
      return;
    }
    resetFields();
    // Close the form and go back to where we came from (same as Add).
    setActivePage(backTarget('products'));
  };

  useEffect(() => {
    if (!company) {
      console.log('useEffect: No company, skipping product load');
      return;
    }
    console.log('useEffect: Company found, loading products. Company:', company);
    (async () => {
      await loadProductsForCurrentCompany();
    })();
  }, [company]);

  // Opens the product window for a product, given either its position in
  // `products` or the product itself.
  const editProductHandler = async (indexOrProduct) => {
    const prod = typeof indexOrProduct === 'number' ? products[indexOrProduct] : indexOrProduct;
    if (!prod) return;
    setSelectedProduct(prod);
    setTotalAmount(prod.total_minted_amount || 0);
    setPage(1);
    const wg = prod.warrantyAndGuarantee || {};
    const w = wg.warranty || {};
    const g = wg.guarantee || {};
    const mc = prod.manualsAndCerts || {};
    setIsEditing(prod._id);
    setQuickAdd(false);
    setDetailTab(0);
    setShowFieldErrors(false);
    setProductName(prod.name || '');
    setProductModel(prod.model || '');
    setProductDetail(prod.detail || '');
    setAboutProduct(prod.aboutProduct || '');
    setProductType(prod.productType || '');
    setColor(prod.color || '');
    setSize(prod.size || '');
    setManufactureDate(prod.manufactureDate || '');
    setWarrantyStatus(prod.warrantyStatus || '');
    setWarrantyValidYears(Number(prod.warrantyValidYears) || 0);
    setItemCategory(prod.itemCategory || '');
    setSkuStyleNumber(prod.skuStyleNumber || '');
    setGtin(prod.gtin || '');
    setPrice(prod.price != null ? String(prod.price) : '');
    setCurrency(prod.currency || 'EUR');
    setPurchaseUrl(prod.purchaseUrl || '');
    setGs1DigitalLink(!!prod.gs1DigitalLink);
    setDetailFacts({
      material: prod.detailFacts?.material || '',
      fit: prod.detailFacts?.fit || '',
      wash: prod.detailFacts?.wash || '',
      durability: prod.detailFacts?.durability || '',
      traceableIdentity: prod.detailFacts?.traceableIdentity || '',
    });
    setBrandInfo({
      name: prod.brandInfo?.name || '',
      detail: prod.brandInfo?.detail || '',
      websiteUrl: prod.brandInfo?.websiteUrl || '',
      logoUrl: prod.brandInfo?.logoUrl || '',
      coverUrl: prod.brandInfo?.coverUrl || '',
    });
    setCertifications(
      Array.isArray(prod.certifications)
        ? prod.certifications.map((c) => (typeof c === 'string'
          ? { icon: '', title: c, content: '', issuer: '', number: '', validUntil: '', fileUrl: '' }
          : {
              icon: c.icon || '', title: c.title || '', content: c.content || '',
              issuer: c.issuer || '', number: c.number || '', validUntil: c.validUntil || '', fileUrl: c.fileUrl || '',
            }))
        : []
    );
    setProductDocuments(
      Array.isArray(prod.documents)
        ? prod.documents.filter((d) => d && typeof d === 'object').map((d) => ({
            title: d.title || '', kind: d.kind || 'other', issuer: d.issuer || '', date: d.date || '', fileUrl: d.fileUrl || '', note: d.note || '',
          }))
        : []
    );
    setSustainabilityImpact({
      co2Avoided: prod.sustainabilityImpact?.co2Avoided || '',
      waterSaved: prod.sustainabilityImpact?.waterSaved || '',
      energySaved: prod.sustainabilityImpact?.energySaved || '',
      items: Array.isArray(prod.sustainabilityImpact?.items) ? prod.sustainabilityImpact.items : [],
    });
    setProductImages(Array.isArray(prod.images) ? prod.images : []);
    setWGImages(Array.isArray(wg.images) ? wg.images : []);
    setMCImages(Array.isArray(mc.images) ? mc.images : []);
    setProductFiles(Array.isArray(prod.files) ? prod.files : []);
    setWGFiles(Array.isArray(wg.files) ? wg.files : []);
    setMCFiles(Array.isArray(mc.files) ? mc.files : []);
    setProductVideos(Array.isArray(prod.videos) ? prod.videos : []);
    setTabVideos(normalizeTabVideos(prod.tabVideos));
    setWGVideos(Array.isArray(wg.videos) ? wg.videos : []);
    setMCVideos(Array.isArray(mc.videos) ? mc.videos : []);
    setProductImageInputs(Array.isArray(prod.images) && prod.images.length > 0 ? [prod.images] : []);
    setWGImageInputs(Array.isArray(wg.images) && wg.images.length > 0 ? [wg.images] : []);
    setMCImageInputs(Array.isArray(mc.images) && mc.images.length > 0 ? [mc.images] : []);
    setNoWarranty(!!w.notime);
    setLifetimeWarranty(!!w.lifetime);
    setNoGuarantee(!!g.notime);
    setLifetimeGuarantee(!!g.lifetime);
    setProductFileInputs(Array.isArray(prod.files) && prod.files.length > 0 ? [prod.files] : []);
    setWGFileInputs(Array.isArray(wg.files) && wg.files.length > 0 ? [wg.files] : []);
    setMCFileInputs(Array.isArray(mc.files) && mc.files.length > 0 ? [mc.files] : []);
    setWarrantyPeriod(Number(w.period) || 0);
    setWarrantyUnit(Number(w.unit) || 0);
    setGuaranteePeriod(Number(g.period) || 0);
    setGuaranteeUnit(Number(g.unit) || 0);
    setManualsAndCerts({
      public: mc.public || '',
      private: mc.private || '',
    });
    setParentProduct(prod.parent ?? null);
    setParentProductCount(prod.parentCount ?? 0);
    setSerials(Array.isArray(prod.serials) ? prod.serials : []);
    setMaterialSize(prod.materialSize
      ? { size: prod.materialSize.size || '', materials: Array.isArray(prod.materialSize.materials) ? prod.materialSize.materials : [] }
      : { size: '', materials: [] });
    setMaintenance(prod.maintenance
      ? {
          iconIds: Array.isArray(prod.maintenance.iconIds) ? prod.maintenance.iconIds : [],
          description: prod.maintenance.description || '',
          tips: Array.isArray(prod.maintenance.tips) ? prod.maintenance.tips : [],
        }
      : { iconIds: [], description: '', tips: [] });
    setCircularity(normalizeCircularity(prod.circularity, prod.disposal, { trim: false }));
    setDisposal(prod.disposal
      ? { repairUrl: prod.disposal.repairUrl || '', reuseUrl: prod.disposal.reuseUrl || '', rentalUrl: prod.disposal.rentalUrl || '', disposeUrl: prod.disposal.disposeUrl || '' }
      : { repairUrl: '', reuseUrl: '', rentalUrl: '', disposeUrl: '' });
    setTraceabilityEsg(prod.traceabilityEsg
      ? {
          madeIn: prod.traceabilityEsg.madeIn || '',
          originCountry: prod.traceabilityEsg.originCountry || '',
          materialOrigins: Array.isArray(prod.traceabilityEsg.materialOrigins) ? prod.traceabilityEsg.materialOrigins : [],
          shippingLog: prod.traceabilityEsg.shippingLog || '',
          distance: prod.traceabilityEsg.distance || '',
          co2Production: prod.traceabilityEsg.co2Production || '',
          co2Transportation: prod.traceabilityEsg.co2Transportation || '',
          route: {
            origin: prod.traceabilityEsg.route?.origin || '',
            destination: prod.traceabilityEsg.route?.destination || '',
            mode: prod.traceabilityEsg.route?.mode || '',
            emissions: prod.traceabilityEsg.route?.emissions || '',
          },
        }
      : { madeIn: '', originCountry: '', materialOrigins: [], shippingLog: '', distance: '', co2Production: '', co2Transportation: '', route: { origin: '', destination: '', mode: '', emissions: '' } });
    setActivePage('newProduct');
  };

  const deleteProductHandler = async (index) => {
    const target = products[index];
    if (!target) return;
    const name = target.name || 'This product';
    // A product with codes can be removed too (client 2026-12-11): the
    // popup lists everything that goes with it. Wording: a "code" is the
    // label (QR, RFID, NFC); an "item" is the physical piece it is on.
    const s = await getProductRemovalSummary(target._id);
    const codes = s ? s.codes : (Number(target.total_minted_amount) || 0);
    const n = (count, one, many) => `${Number(count).toLocaleString('en-GB')} ${count === 1 ? one : many}`;
    const details = s ? [
      s.codes > 0 && n(s.codes, 'QR code', 'QR codes'),
      s.securityCodes > 0 && n(s.securityCodes, 'Security QR code', 'Security QR codes'),
      s.tags > 0 && n(s.tags, 'paired tag (RFID, NFC or barcode)', 'paired tags (RFID, NFC or barcode)'),
      s.scans > 0 && n(s.scans, 'scan record', 'scan records'),
      (s.owners > 0 || s.transfers > 0) && `Ownership records and transfers (${(s.owners + s.transfers).toLocaleString('en-GB')})`,
      s.consumerSaves > 0 && `Consumers’ likes, carts and saved items (${s.consumerSaves.toLocaleString('en-GB')})`,
      s.serviceRequests > 0 && n(s.serviceRequests, 'service request', 'service requests'),
      s.shipments > 0 && n(s.shipments, 'shipment', 'shipments'),
    ].filter(Boolean) : (codes > 0 ? [n(codes, 'code', 'codes'), 'All scan and ownership records'] : []);
    const hasRecords = codes > 0 || details.length > 0;
    const sure = await confirmAction(hasRecords ? {
      title: 'Remove this product and all its records?',
      message: codes > 0
        ? `Codes have already been created for the items of “${name}”. Removing the product will also permanently delete:`
        : `Removing “${name}” will also permanently delete:`,
      details,
      note: codes > 0
        ? 'Anyone who scans these codes afterwards will no longer see the product page. This cannot be undone.'
        : 'This cannot be undone.',
      confirmText: 'Remove permanently',
      cancelText: 'Keep product',
      danger: true,
    } : {
      title: 'Remove this product?',
      message: `“${name}” and its product page will be permanently removed. This cannot be undone.`,
      confirmText: 'Remove product',
      cancelText: 'Keep product',
      danger: true,
    });
    if (!sure) return;
    const deletedProductId = target._id;
    if (!(await removeProduct(deletedProductId, target.name))) return;
    await loadProductsForCurrentCompany();
    // Clear selected product if it was the deleted one
    if (selectedProduct && selectedProduct._id === deletedProductId) {
      setSelectedProduct(null);
      setTotalAmount(0);
    }
    resetFields();
  };

  const productSelectHandler = (data) => {
    setSelectedProduct(data);
    setTotalAmount(data?.total_minted_amount || 0);
    if (data?.company_id) {
      setOwnerInfo(data.company_id);
    } else {
      setOwnerInfo(null);
    }
    // On the Products page, selecting a row populates the inline featured
    // card instead of popping the preview modal — "Preview DPP" on that card
    // opens the modal explicitly for the fuller multi-section view.
  };

  // Creating codes can't be undone in bulk, so double-check big batches.
  const confirmLargeBatch = async (what) => {
    const n = Number(mintAmount) || 0;
    if (n <= 100) return true;
    return confirmAction({
      title: `Create ${n} ${what}?`,
      message: `This creates ${n} new ${what} for “${selectedProduct?.name || 'this product'}”.`,
      confirmText: `Create ${n}`,
    });
  };

  const batchMintHandler = async () => {
    if (!selectedProduct) return;
    if (!(await confirmLargeBatch('QR codes'))) return;
    setIsMinting(true);
    setStartAmount(totalAmount);
    setMintingProgress(0);
    const totalAmount1 = await productMint(
      selectedProduct._id,
      parseInt(mintAmount, 10),
    );
    setTotalAmount(totalAmount1);
    const res = await getProductQRcodes(selectedProduct._id, 1);
    setQrCodes(res);
    const identiferRes = await getProductIdentifiers(selectedProduct._id, 1);
    setIdentifiers(identiferRes);
    setPage(1);
    setIsMinting(false);
    const created = (Number(totalAmount1) || 0) - (Number(totalAmount) || 0);
    if (created > 0) notifySuccess(`${created} QR code${created === 1 ? '' : 's'} created.`);
  };

  const generateSecurityQRHandler = async () => {
    if (!selectedProduct || !mintAmount || mintAmount <= 0) {
      notify('Please enter how many codes you need (1 or more).', 'warning');
      return;
    }
    
    if (!company || !company._id) {
      notifyError('Your company details couldn’t be loaded. Please sign out and sign in again.');
      return;
    }
    if (!(await confirmLargeBatch('Security QR codes'))) return;

    try {
      setIsMinting(true);
      setMintingProgress(0);
      
      // Generate security QR codes independently
      const companyId = company._id || company.id;
      const encryptedKeys = await generateSecurityQRCodes(
        selectedProduct._id,
        parseInt(mintAmount, 10),
        companyId
      );
      
      if (encryptedKeys && encryptedKeys.length > 0) {
        // Load security QR codes for current page
        const res = await getSecurityQRCodes(selectedProduct._id, 1);
        setSecurityQRCodes(res);
        notifySuccess(`${encryptedKeys.length} Security QR code${encryptedKeys.length === 1 ? '' : 's'} created.`);
      }
      
      setIsMinting(false);
      setMintingProgress(0);
    } catch (error) {
      console.error('Error generating security QR codes:', error);
      setIsMinting(false);
      setMintingProgress(0);
    }
  };

  // Voids one minted QR code / Security QR code from the Generate & Print
  // dialog. Removed locally on success rather than re-fetching the whole
  // page — cheaper, and getQRcodesWithProductId/getSerials only return
  // still-existing ids anyway so a re-fetch would show the same result.
  const confirmDeleteCode = (label) => confirmAction({
    title: 'Remove this code?',
    message: `${label} will stop working. Any label already printed with it will no longer open the product page.`,
    confirmText: 'Remove code',
    danger: true,
  });

  const deleteQrCodeHandler = async (qrcodeId) => {
    if (!selectedProduct) return;
    if (!(await confirmDeleteCode('This QR code'))) return;
    if (await deleteQrCode(selectedProduct._id, qrcodeId)) {
      setQrCodes((prev) => prev.filter((item) => item.qrcode_id !== qrcodeId));
      setIdentifiers((prev) => prev.filter((item) => item.qrcode_id !== qrcodeId));
    }
  };

  const deleteSecurityQrCodeHandler = async (securityQrcodeId) => {
    if (!selectedProduct) return;
    if (!(await confirmDeleteCode('This Security QR code'))) return;
    if (await deleteSecurityQrCode(selectedProduct._id, securityQrcodeId)) {
      setSecurityQRCodes((prev) => prev.filter((item) => item.security_qrcode_id !== securityQrcodeId));
    }
  };

  // Set once the product list has loaded without an error.
  const productsKnownRef = useRef(false);
  const loadProductsForCurrentCompany = async () => {
    if (!company) {
      console.log('No company found, cannot load products');
      return;
    }

    setProductsLoading(true);
    let loaded = [];
    try {
      console.log('Loading products for company:', company);
      console.log('Company _id:', company._id);
      console.log('Company name:', company.name);
      let res = [];
      const ownerId = company._id || company.id;

      if (isAdmin) {
        // Admin sees the whole catalog; annotate each with the admin's owned qty.
        // Both at once (they used to go one after the other).
        const [all, owned] = await Promise.all([
          getProductsByUser(),
          ownerId ? getOwnedProducts('Company', ownerId) : [],
        ]);
        const ownedMap = {};
        owned.forEach((p) => { ownedMap[String(p._id)] = p.heldQuantity || 0; });
        res = (Array.isArray(all) ? all : []).map((p) => ({
          ...p,
          ownedQuantity: ownedMap[String(p._id)] || 0,
        }));
      } else if (!ownerId) {
        console.error('Account object missing _id or id field:', company);
        setProducts([]);
        return;
      } else {
        // A logged-in app user or brand company sees the products they OWN
        // (held units in the ownership ledger), with their owned count.
        const ownerKind = isAppUser ? 'User' : 'Company';
        const owned = await getOwnedProducts(ownerKind, ownerId);
        res = (Array.isArray(owned) ? owned : []).map((p) => ({
          ...p,
          ownedQuantity: p.heldQuantity || 0,
        }));
      }

      // Loaded without an error: an empty list really means no products.
      productsKnownRef.current = true;
      if (Array.isArray(res) && res.length > 0) {
        const ptmp = res.map((p, i) => ({
          id: i + 1,
          ...p,
        }));
        setProducts(ptmp);
        loaded = ptmp;
        productsKnownRef.current = true;
        // Default the Products page's info card to the first row of the table
        // (rows render in `ptmp` order) — only when nothing is already
        // selected, so this never clobbers a selection the user (or another
        // page, e.g. mint/print) is actively using.
        if (!selectedProduct) {
          productSelectHandler(ptmp[0]);
        }
      } else {
        setProducts([]);
      }
    } catch (error) {
      console.error('Error loading products:', error);
      console.error('Error details:', error.message, error.stack);
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
    return loaded;
  };

  // No products yet (client 2026-12-16): opening Products goes straight to
  // the New product form. A page that starts with choosing a product
  // (Generate codes, Life cycle, Sustainability, Product analysis) first
  // asks in a popup; "Add product" goes to Products, where the form opens,
  // so Back from it leads to the list.
  // Once per visit, and not when arriving with Back, so Back never loops.
  const autoNewProductRef = useRef(false);
  const promptedForRef = useRef(null);
  const [noProductsFor, setNoProductsFor] = useState(null);
  const pageNowRef = useRef(activePage);
  const arrivedByBackRef = useRef(false);
  useEffect(() => {
    if (pageNowRef.current !== activePage) {
      // Back (ours or the browser's) to a page: no popup there again.
      arrivedByBackRef.current = Date.now() - backPressedAtRef.current < 2000 || browserBackRef.current;
      browserBackRef.current = false;
      pageNowRef.current = activePage;
    }
    if (activePage !== 'products' && activePage !== 'newProduct') autoNewProductRef.current = false;
    if (promptedForRef.current !== activePage) promptedForRef.current = null;
    if (!canEditProducts || isAppUser) return;
    if (productsLoading || !productsKnownRef.current || products.length > 0) return;
    if (['generateCode', 'lca', 'esg', 'itemSearch'].includes(activePage)) {
      if (arrivedByBackRef.current) return;
      if (promptedForRef.current === activePage) return;
      promptedForRef.current = activePage;
      setNoProductsFor(activePage);
      return;
    }
    if (activePage !== 'products' || autoNewProductRef.current) return;
    // Wait until the address bar shows Products too, or following it
    // would close the form again.
    if (pageFromPath(location.pathname) !== 'products') return;
    autoNewProductRef.current = true;
    resetFields();
    setProductPanelMode('edit');
    setPreviousPage('products');
    setActivePage('newProduct');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage, location.pathname, productsLoading, products.length, canEditProducts, isAppUser]);

  // Which product and page of codes is loaded (see the two effects below).
  const codesPagedFor = useRef(null);
  const codesPageLoaded = useRef(1);
  useEffect(() => {
    if (!selectedProduct) return undefined;
    codesPageLoaded.current = 1;
    let alive = true;
    setCodesLoading(true);
    (async () => {
      try {
      // Normal users see only the QR codes of the items they actually own.
      if (!canManageProducts) {
        const ownerId = company?._id || company?.id;
        const owned = ownerId ? await getOwnedItemCodes(selectedProduct._id, ownerId) : { data: [] };
        if (!alive) return;
        const urls = Array.isArray(owned?.data) ? owned.data : [];
        setQrCodes(urls);
        setIdentifiers([]);
        setSecurityQRCodes([]);
        setTotalAmount(urls.length);
        setPage(1);
        return;
      }
      // The four lookups are independent: side by side, one round trip
      // instead of four one after another.
      const id = selectedProduct._id;
      const [selectedProductData, res, securityRes, identiferRes] = await Promise.all([
        getSelectedProductData(id),
        getProductQRcodes(id, 1),
        getSecurityQRCodes(id, 1),
        getProductIdentifiers(id, 1),
      ]);
      if (!alive) return;
      setTotalAmount(selectedProductData ? selectedProductData.total_minted_amount || 0 : 0);
      setQrCodes(res);
      setSecurityQRCodes(securityRes || []);
      setIdentifiers(identiferRes);
      setPage(1);
      } finally { if (alive) setCodesLoading(false); }
    })();
    // A product picked before this one's answers came: they are dropped.
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProduct]);

  // Other pages of codes (the effect above loads the first page of a newly
  // picked product; this one used to load that same page a second time).
  useEffect(() => {
    if (!selectedProduct) return;
    // Normal users already have all their owned codes loaded above (no backend paging).
    if (!canManageProducts) return;
    const productChanged = codesPagedFor.current !== selectedProduct;
    codesPagedFor.current = selectedProduct;
    if (productChanged || page === codesPageLoaded.current) return;
    codesPageLoaded.current = page;
    (async () => {
      const res = await getProductQRcodes(selectedProduct._id, page);
      setQrCodes(res);
      // Security QR codes are managed separately, no need to update here
      const identiferRes = await getProductIdentifiers(selectedProduct._id, 1);
      setIdentifiers(identiferRes);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, selectedProduct]);

  // Generate Code page — reuses selectedProduct (so the QR/identifier loading
  // effects above run as-is), but only counts it when it's in this account's
  // own `products` list.
  // A download to print updates the open product only; copy its printed
  // counts into the list, which the dashboard and the product rows read.
  // Counts only ever go up here, so an older copy of the product can't undo
  // a newer list.
  useEffect(() => {
    if (!selectedProduct?._id) return;
    setProducts((list) => {
      const i = list.findIndex((p) => p._id === selectedProduct._id);
      if (i < 0) return list;
      const row = list[i];
      const tags = { ...(row.identifier_printed_amounts || {}) };
      Object.entries(selectedProduct.identifier_printed_amounts || {}).forEach(([type, n]) => {
        tags[type] = Math.max(Number(tags[type]) || 0, Number(n) || 0);
      });
      const next = {
        printed_amount: Math.max(row.printed_amount || 0, selectedProduct.printed_amount || 0),
        security_printed_amount: Math.max(row.security_printed_amount || 0, selectedProduct.security_printed_amount || 0),
        identifier_printed_amounts: tags,
      };
      if (next.printed_amount === (row.printed_amount || 0)
        && next.security_printed_amount === (row.security_printed_amount || 0)
        && JSON.stringify(tags) === JSON.stringify(row.identifier_printed_amounts || {})) return list;
      const copy = [...list];
      copy[i] = { ...row, ...next };
      return copy;
    });
  }, [selectedProduct]);

  const generateCodeProduct = selectedProduct && products.some((p) => p._id === selectedProduct._id)
    ? selectedProduct
    : null;
  const selectGenerateCodeProduct = (prod) => {
    if (!prod) return;
    setSelectedProduct(prod);
    setTotalAmount(prod.total_minted_amount || 0);
    setOwnerInfo(prod.company_id || null);
    setPage(1);
  };
  // Opening the page from the menu starts on "Choose a product" (the first
  // step); another page that already chose a product goes straight to it.
  const generateCodeDefaultedRef = useRef(false);
  // Set when another page opens Generate Code for a product it already chose.
  const keepGenerateSelectionRef = useRef(false);
  useEffect(() => {
    if (activePage !== 'generateCode') {
      generateCodeDefaultedRef.current = false;
      return;
    }
    if (keepGenerateSelectionRef.current) {
      keepGenerateSelectionRef.current = false;
      generateCodeDefaultedRef.current = true;
      return;
    }
    if (generateCodeDefaultedRef.current) return;
    generateCodeDefaultedRef.current = true;
    // As this page was left last time (client 2026-12-04): its product, else
    // Choose a product (also on a first visit).
    const carried = pageProductIn('generateCode', products);
    if (carried) { selectGenerateCodeProduct(carried); setPickingCodeProduct(false); } else setPickingCodeProduct(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage, products]);

  // Each page keeps its own choice (client 2026-12-04): the product it shows,
  // or '' when it was left on Choose a product.
  useEffect(() => {
    if (productsLoading || !products.length) return;
    if (activePage === 'generateCode') rememberPageProduct('generateCode', !pickingCodeProduct && generateCodeProduct ? generateCodeProduct._id : '');
    if (activePage === 'products') rememberPageProduct('products', selectedProduct && products.some((p) => p._id === selectedProduct._id) ? selectedProduct._id : '');
  }, [activePage, pickingCodeProduct, generateCodeProduct, selectedProduct, products, productsLoading]);
  useEffect(() => {
    if (activePage === 'employeeAuditLog') rememberPageCompany('employees', employeesCompanyId || '');
    if (activePage === 'brand') rememberPageCompany('brand', brandPageTarget?.companyId || '');
  }, [activePage, employeesCompanyId, brandPageTarget?.companyId]);

  const base64ToFile = (base64String, filename) => {
    const arr = base64String.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  };

  const productCapturePhoto = async () => {
    if (!captureStart[0]) {
      const next = [...captureStart];
      next[0] = true;
      setCaptureStart(next);
      return;
    }
    const imageSrc = productWebcamRef.current.getScreenshot();
    const file = base64ToFile(imageSrc, 'webcam-photo.jpg');
    const body = new FormData();
    body.append('file', file);
    setUploadingKey('camera', true);
    const res = await uploadFile(body);
    setUploadingKey('camera', false);
    if (!res) {
      notifyError('The photo could not be uploaded. Please try again.');
      return;
    }
    const temp = [...productCaptureImages, res];
    setProductCaptureImages(temp);
    const images = [...productImageInputs.flat(), ...temp];
    setProductImages(images);
  };

  // Products page search: one box that matches product name, model, brand
  // or owner (was three separate fields).
  const filteredProducts = useMemo(() => {
    const q = productNameFilter.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => [p.name, p.model, p.brandInfo?.name, p.company_id?.name, p.company_id?.email]
      .some((v) => String(v || '').toLowerCase().includes(q)));
  }, [products, productNameFilter]);

  const disabledProducts = useMemo(() => {
    function getChildrenProducts(id) {
      let result = products
        .filter((item) => item.parent === id)
        .map((item) => item._id);
      const productResult = [...result];
      for (const item of productResult) {
        result = [...result, ...getChildrenProducts(item)];
      }
      return result;
    }
    if (isEditing) {
      return getChildrenProducts(isEditing);
    }
    return [];
  }, [isEditing, products]);

  // One click: pick photos and they're added (the old flow needed
  // "+ Add Image Group" and then "Choose Files").
  const handleAddProductPhotos = async (event) => {
    event.stopPropagation();
    // Each photo cropped to the app's 4:5 first (one after another).
    const picked = await cropFiles(event.target.files, CROP.productPhoto);
    if (!picked || !picked.length) { event.target.value = ''; return; }
    const body = new FormData();
    for (const singleFile of picked) body.append('files', singleFile);
    setUploadingKey('photos', true);
    const res = await uploadFiles(body);
    setUploadingKey('photos', false);
    event.target.value = '';
    const fileList = (Array.isArray(res) ? res : (res ? [res] : [])).filter(Boolean);
    if (!fileList.length) {
      notifyError('The photos could not be uploaded. Please try again.');
      return;
    }
    const tempInputs = [...productImageInputs, fileList];
    setProductImageInputs(tempInputs);
    setProductImages([...tempInputs.flat().filter(Boolean), ...productCaptureImages]);
  };

  const removeProductPhoto = (url) => {
    const tempInputs = productImageInputs
      .map((group) => (Array.isArray(group) ? group.filter((img) => img !== url) : group))
      .filter((group) => Array.isArray(group) && group.length);
    const captures = productCaptureImages.filter((img) => img !== url);
    setProductImageInputs(tempInputs);
    setProductCaptureImages(captures);
    setProductImages([...tempInputs.flat().filter(Boolean), ...captures]);
  };

  // Click a photo → confirm → it moves to the front and becomes the main
  // picture (client 2026-12-11). Kept on save, like removing a photo.
  const makeMainProductPhoto = async (url, idx) => {
    if (idx === 0) return;
    const sure = await confirmAction({
      title: 'Make this the main photo?',
      message: `Photo ${idx + 1} becomes the main picture of this product. It is kept when you save.`,
      confirmText: 'Make main photo',
    });
    if (!sure) return;
    const rest = productImageInputs
      .map((group) => (Array.isArray(group) ? group.filter((img) => img !== url) : group))
      .filter((group) => Array.isArray(group) && group.length);
    const tempInputs = [[url], ...rest];
    const captures = productCaptureImages.filter((img) => img !== url);
    setProductImageInputs(tempInputs);
    setProductCaptureImages(captures);
    setProductImages([...tempInputs.flat().filter(Boolean), ...captures]);
  };

  const handleAddProductPdfs = async (event) => {
    event.stopPropagation();
    const picked = event.target.files;
    if (!picked || !picked.length) return;
    const body = new FormData();
    for (const singleFile of picked) body.append('files', singleFile);
    setUploadingKey('pdfs', true);
    const res = await uploadFiles(body);
    setUploadingKey('pdfs', false);
    event.target.value = '';
    const fileList = (Array.isArray(res) ? res : (res ? [res] : [])).filter(Boolean);
    if (!fileList.length) {
      notifyError('The PDF files could not be uploaded. Please try again.');
      return;
    }
    const tempInputs = [...productFileInputs, fileList];
    setProductFileInputs(tempInputs);
    setProductFiles(tempInputs.flat().filter(Boolean));
  };

  const removeProductPdf = (url) => {
    const tempInputs = productFileInputs
      .map((group) => (Array.isArray(group) ? group.filter((f) => f !== url) : group))
      .filter((group) => Array.isArray(group) && group.length);
    setProductFileInputs(tempInputs);
    setProductFiles(tempInputs.flat().filter(Boolean));
  };

  const handleLogout = () => {
    // Clear the persisted session so auth state survives reload correctly.
    logout();
    setSelectedProduct(null);
    setActivePage('home');
  };

  const isProfileMenuOpen = Boolean(profileMenuAnchor);

  // GDPR: "Privacy Preferences" reopens the AI Concierge consent screen at
  // any time, regardless of sign-in state, to review/change the locally
  // stored choice above.
  if (showPrivacyPreferences) {
    return (
      <Box sx={{ width: '100%', height: '100%', minHeight: '100vh', p: 0 }}>
        <AiConciergeConsentPage
          mode="review"
          initialConsent={aiConsentChoice ? aiConsentChoice.consent : null}
          onSubmit={handleAiConsentSubmit}
          onClose={() => { setShowPrivacyPreferences(false); setAiConsentError(''); }}
          saving={aiConsentBusy}
          apiError={aiConsentError}
          activeSlide={authBgSlide}
        />
      </Box>
    );
  }

  // Not signed in, or signed in but the passwordless account still needs its
  // profile filled out — either way, show the full-screen auth card instead
  // of the dashboard shell. Strict `=== false` (not a falsy check): accounts
  // that predate the profileCompleted field entirely (undefined) must be
  // treated as complete, not forced through profile completion again.
  const needsProfileCompletion = !!company && company.profileCompleted === false;
  if (!company || needsProfileCompletion) {
    return (
      <Box sx={{ width: '100%', height: '100%', minHeight: '100vh', p: 0 }}>
        <AuthPage
          needsProfileCompletion={needsProfileCompletion}
          registerData={registerData}
          setRegisterData={setRegisterData}
          accountEmail={company?.email || ''}
          onCompleteProfile={completeProfileHandler}
          onCancelProfileCompletion={company ? logout : undefined}
          onGoogleCredential={googleCredentialHandler}
          onAppleCredential={appleCredentialHandler}
          onRequestOtp={requestOtpHandler}
          onVerifyOtp={verifyOtpHandler}
          onPreviewLogin={previewLoginHandler}
          onOpenPrivacyPreferences={() => setShowPrivacyPreferences(true)}
          activeSlide={authBgSlide}
        />
      </Box>
    );
  }

  // Staff sign-in: the AI Concierge note in the sign-in card; I agree (kept
  // on this browser) or Not now (asked again next time), then Home.
  if (staffWelcome && (isEmployeeActor || isAdmin)) {
    const finish = (agree) => {
      if (agree) {
        try { localStorage.setItem(`dpp_staffConcierge_${company.employeeId || company._id || company.email}`, String(Date.now())); } catch (e) { /* private mode */ }
      }
      setActivePage('home');
      setStaffWelcome(false);
    };
    return (
      <Box sx={{ width: '100%', height: '100%', minHeight: '100vh', p: 0 }}>
        <StaffConciergeWelcome activeSlide={authBgSlide} onAgree={() => finish(true)} onNotNow={() => finish(false)} />
      </Box>
    );
  }

  // Post-login gate: shown once right after ANY account's first sign-in or
  // sign-up (never before login). User accounts persist the decision on the
  // account itself (`aiConciergeConsentAt`, works across browsers/devices —
  // see backend authController.aiConciergeConsent). Company/Admin/Employee
  // accounts can't: that endpoint only accepts User actorKind, so those fall
  // back to the same device-local flag (`aiConsentChoice`) the old pre-login
  // gate used — meaning for those account kinds it's once per browser, not
  // once per account. Submitting (handleAiConsentGateSubmit ->
  // persistAiConsentChoice) sets both, which clears this condition and falls
  // through to the dashboard below on the next render — the gate's own
  // button is what sends the user there.
  // Only consumers (app users) are asked: the AI Concierge personalises
  // shopping from their scans, so the question means nothing to a company
  // admin or staff member.
  const aiConciergeAlreadyDecided = isAppUser ? !!company?.aiConciergeConsentAt : true;
  if (!aiConciergeAlreadyDecided) {
    return (
      <Box sx={{ width: '100%', height: '100%', minHeight: '100vh', p: 0 }}>
        <AiConciergeConsentPage
          mode="gate"
          initialConsent={null}
          onSubmit={handleAiConsentGateSubmit}
          saving={aiConsentBusy}
          apiError={aiConsentError}
          activeSlide={authBgSlide}
        />
      </Box>
    );
  }

  // Closing the product window: a click outside it never closes it, and
  // unsaved changes need a confirmation (they used to vanish silently).
  // Resolves true when the window closed, false when the user kept editing.
  const closeProductDialog = async (event, reason) => {
    if (reason === 'backdropClick') return false;
    if (isProductFormDirty) {
      const discard = await confirmAction({
        title: 'Discard your changes?',
        message: 'You have changes to this product that are not saved yet. If you close now, they will be lost.',
        confirmText: 'Discard changes',
        cancelText: 'Keep editing',
        danger: true,
      });
      if (!discard) return false;
    }
    setCaptureStart([false, false, false]);
    setActivePage(backTarget('products'));
    return true;
  };

  // Consumers: the product opened from Favorites or Recommendations (the
  // page it came from: Change product goes back there).
  const openShopperProduct = async (p, from) => {
    const full = await getSelectedProductData(p._id).catch(() => null);
    setShopperView({ product: full || p, from });
    setActivePage('productView');
    setMobileNavOpen(false);
  };

  const go = (page) => {
    // The Dashboard's "Manage workflows": Company Profile with its
    // Workflows dialog open (client 2026-11-30).
    if (page === 'brand:workflows') {
      setBrandPageTarget((t) => ({ ...(t || {}), workflowsAt: Date.now() }));
      page = 'brand';
    } else if (page === 'brand') {
      // From the menu: the page only, no dialog.
      setBrandPageTarget((t) => (t && t.workflowsAt ? { ...t, workflowsAt: 0 } : t));
    }
    // Products opens on the list: choose a product first (client request),
    // except right after a pick was chosen in Consumer Preview: then that
    // product shows selected.
    // Products opens on the product last chosen on any page, else the list
    // (client 2026-11-30: a choice carries over between pages).
    // Since 2026-12-04 each page opens as it was left there (its own choice).
    if (page === 'products' && !keepProductOnOpenRef.current) setSelectedProduct(pageProductIn('products', products));
    if (page === 'products') keepProductOnOpenRef.current = false;
    // Employees opens on the company cards (super admin): choose a company first.
    // Employees opens on the company last chosen on any page (super admin), else the cards.
    if (page === 'employeeAuditLog') setEmployeesCompanyId(pageCompanyChoice('employees') || '');
    if (page === 'brand') setBrandPageTarget((t) => (t?.companyId ? t : { ...(t || {}), companyId: pageCompanyChoice('brand') || '' }));
    // From the menu the page starts fresh: Back leaves it.
    clearBackSteps(page);
    setActivePage(page);
    setMobileNavOpen(false);
    // Any other page from the menu: Product analysis no longer returns.
    if (page !== 'itemSearch') { setItemSearchReturn(''); setItemSearchCode(null); }
    setSecurityReopen('');
  };
  // "Add missing information" (client 2026-12-09): the product editor on its
  // Readiness part, for those who may edit products.
  const openReadiness = (prod) => {
    if (!prod) return;
    const known = products.find((p) => p._id === prod._id) || prod;
    setPreviousPage(activePage);
    editProductHandler(known);
    setProductPanelMode('readiness');
  };
  setPassportEditor(canEditProducts ? openReadiness : null);
  goRef.current = (page, query) => {
    if (page === 'itemSearch' && query) setItemSearchQuery(query);
    setSustainProductId('');
    go(page);
  };

  // Back from an item opened on another page: that page again, and on
  // Suspected copies the same code's window.
  const returnFromItem = () => {
    const back = itemSearchReturn;
    const key = securityReturnKeyRef.current;
    securityReturnKeyRef.current = '';
    setItemSearchReturn('');
    clearBackSteps('itemSearch');
    go(back);
    if (back === 'security' && key) setSecurityReopen(key);
  };
  // The product window's own history: each step tab / part opened, so the
  // top bar's Back can return to them (client 2026-12-09).
  const goStep = (id) => {
    if (id === detailTab && productPanelMode === 'edit') return;
    editorHistoryRef.current.push({ mode: productPanelMode, step: detailTab });
    setProductPanelMode('edit');
    setDetailTab(id);
  };
  const goMode = (mode) => {
    if (mode === productPanelMode) return;
    editorHistoryRef.current.push({ mode: productPanelMode, step: detailTab });
    setProductPanelMode(mode);
  };
  // The top bar's Back (client 2026-12-09): first a step back inside the
  // page (a chosen product or company back to its chooser), then the page
  // visited before.
  const backPress = () => {
    backPressedAtRef.current = Date.now();
    if (activePage === 'newProduct') {
      // Inside the product window: back to the step / part seen before,
      // then out of it (client 2026-12-09: one Back, previous UI first).
      // A step inside the current part first (e.g. the design's tabs).
      if (runPageBack()) return;
      const prev = editorHistoryRef.current.pop();
      if (prev) { setProductPanelMode(prev.mode); setDetailTab(prev.step); return; }
      closeProductDialog(null, 'closeButton');
      return;
    }
    // An item opened from another page (Suspected copies): Back returns
    // there at once (client 2026-12-11: undoing the item's own loading
    // steps kept showing the same item).
    if (activePage === 'itemSearch' && itemSearchReturn) { returnFromItem(); return; }
    // The last step made on this page (a tab, a choice, a chooser), then
    // the page before (client 2026-12-10: Back is really the previous one).
    if (runPageBack()) return;
    setActivePage(backTarget(homePage));
  };

  // Shared styling for the desktop menu and the phone / tablet one.
  const drawerPaperSx = {
    background: MENU_BG,
    color: '#ffffff',
    border: 0,
    padding: '10px 10px 12px',
    overflowX: 'hidden',
    overflowY: 'auto',
    // No scroll bar on the menu (client 2026-12-06): it still scrolls with
    // the wheel / touch on a very short window.
    scrollbarWidth: 'none',
    '&::-webkit-scrollbar': { display: 'none' },
  };
  // A page opened from the menu (or the Home page): its chooser first
  // (client 2026-12-09).
  const openFromMenu = (page) => {
    clearPageChoices();
    // The rental pages start on their list again.
    setMenuStamp(Date.now());
    setScanFilter(NO_SCAN_FILTER);
    setItemSearchCode(null);
    startRequestsAt('repair');
    // Choosers the shell keeps itself start empty too (client
    // 2026-12-09: Sustainability kept its product).
    setSustainProductId('');
    if (isAdmin && page === 'brand') setBrandPageTarget((t) => ({ ...(t || {}), companyId: '' }));
    go(page);
  };
  // The Consumer scans figure opens the scans it counts (client 2026-12-31).
  const openConsumerScans = (from = '') => {
    openScansWith({ source: 'scan', from });
    openFromMenu('history');
    if (isAdmin && from) setScanFilter({ ...NO_SCAN_FILTER, from, to: localDayOf(new Date()) });
  };
  // The Home page's tasks and figures: only what this role's menu offers.
  const homeCanSee = (page) => {
    if (page === 'generateCode' && !canSeeGenerateCode) return false;
    if (page === 'captureHistory' && !canSeeCaptureHistory) return false;
    if (page === 'brand:workflows') return (isCompanyAccount || isSupervisor) && canOpenPage('brand');
    return canOpenPage(page);
  };
  // The logo opens the Home page (client 2026-12-16: no Home item in the menu).
  const sideLogo = (
    <ButtonBase
      aria-label="Home"
      onClick={() => openFromMenu(homePage)}
      sx={{ borderRadius: '12px', p: 0.5, '&:focus-visible': { outline: '2px solid #ffffff', outlineOffset: 2 } }}
    >
      <Box component="img" src={yometelLogoWhite} alt="Yometel" sx={{ height: 36, width: 'auto', display: 'block' }} />
    </ButtonBase>
  );
  const navSx = {
    // Every row is a pill with a thin white line; the open page is filled
    // (client design 2026-12-30). Height and spacing: navList, from the window.
    '& .MuiListItemButton-root': {
      borderRadius: '22px',
      mx: 0,
      px: 1.5,
      border: '1px solid rgba(255,255,255,0.5)',
      color: '#ffffff',
    },
    '& .MuiListItemText-root': { my: 0 },
    '& .MuiListItemIcon-root': { color: '#ffffff', minWidth: 32, justifyContent: 'flex-start' },
    '& .MuiListItemText-primary': { fontSize: '1rem', fontWeight: 400, color: '#ffffff', whiteSpace: 'nowrap' },
    '& .MuiListItemButton-root:hover': { backgroundColor: 'rgba(255,255,255,0.16)' },
    '& .MuiListItemButton-root:focus-visible': { outline: '2px solid #ffffff', outlineOffset: 1 },
    '& .MuiListItemButton-root.Mui-selected, & .MuiListItemButton-root.Mui-selected:hover': {
      backgroundColor: '#ffffff',
      borderColor: '#ffffff',
      boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
    },
    '& .MuiListItemButton-root.Mui-selected .MuiListItemIcon-root, & .MuiListItemButton-root.Mui-selected .MuiListItemText-primary, & .MuiListItemButton-root.Mui-selected .nav-arrow': { color: '#1b4f72' },
    // The pages inside a group sit a step in.
    '& .nav-sub .MuiListItemButton-root': { ml: 2.25 },
    '& .nav-sub .MuiListItemText-primary': { fontSize: '0.95rem' },
  };

  // Menu (client 2026-12-31): the pages used most on top, then groups that
  // fold, one open at a time; no group headings. Working employees and
  // consumers get a plain list. Notifications live on the bell.
  // Each page: [page, label, Icon, visible, alsoActiveOn?].
  const flatMenu = isWorkingEmployee || isAppUser;
  const navTop = isAppUser ? [
    ['dashboard', 'Dashboard', DashboardIcon, true],
    ['favorites', 'Favourites', FavoriteIcon, true, ['productView']],
    ['history', 'My scans', HistoryIcon, true],
    ['recommendations', 'Recommendations', AutoAwesomeIcon, true],
  ] : [
    // No Home item: the logo opens Home; the Analytics Dashboard first,
    // under the logo (client 2026-12-17).
    ['dashboard', 'Analytics dashboard', AnalyticsIcon, true],
    ['products', 'Products', Inventory2Icon, true, ['newProduct']],
    ['generateCode', 'Product codes', QrCode2Icon, canSeeGenerateCode],
    ...(isWorkingEmployee ? [
      // Each product's journey and activity (client 2026-12-11).
      ['itemSearch', 'Traceability', RouteOutlinedIcon, true],
      // The same inventory, read only (design A37).
      ['rentalInventory', 'Rental inventory', AllInboxIcon, true],
      ['captureHistory', 'My scans', FactCheckIcon, canSeeCaptureHistory],
      ['rfidScan', 'RFID scanning', RfidIcon, canSeeRfidScan],
    ] : [
      // Scans under Product codes, then the administration pages, no longer
      // in a group (client 2026-12-31).
      isAdmin
        ? ['history', 'Scans', QrCodeScannerIcon, true, ['captureHistory']]
        : ['history', 'Consumer scans', QrCodeScannerIcon, true],
      ...(isAdmin ? [
        ['companies', 'Companies', StorefrontIcon, !isEmployeeActor, ['brand']],
        ['employeeAuditLog', 'Employees', BadgeIcon, canSeeStaffManagement],
        ['users', 'Consumers', PersonIcon, !isEmployeeActor],
        ['notifications', 'Announcements', CampaignIcon, true],
        // Only in the desktop app: a web browser can't reach the reader.
        ['rfidScan', 'RFID scanning', RfidIcon, canSeeRfidScan],
      ] : [
        ['employeeAuditLog', 'Employees', BadgeIcon, canSeeStaffManagement],
        ['brand', 'Company brand', StorefrontIcon, canSeeItemSearch],
      ]),
    ]),
  ].filter((it) => it[3]);
  const navGroups = (flatMenu ? [] : [
    {
      key: 'analysis',
      title: 'Product analysis',
      Icon: QueryStatsIcon,
      items: [
        ['itemSearch', 'Traceability', RouteOutlinedIcon, canSeeItemSearch, ['security']],
        ['lca', 'Sustainability', EnergySavingsLeafIcon, true, ['esg']],
        // The products the AI suggests to each consumer (a preview).
        ['recommendations', 'AI recommendations', AutoAwesomeIcon, true, ['chat']],
      ],
    },
    // Consumers' own pieces and the house's rental pieces: every request in
    // one page, then the two inventories and the care of rental pieces.
    {
      key: 'secondLife',
      title: 'Second life services',
      Icon: RecyclingIcon,
      items: [
        ['serviceRequests', 'Requests', HandymanIcon, canSeeItemSearch, ['rentals', 'recycling', 'secondLifeSettings', 'rentalSettings']],
        ['preOwned', 'Resale inventory', SellOutlinedIcon, canSeeItemSearch],
        ['rentalInventory', 'Rental inventory', AllInboxIcon, true],
        ['rentalCleaning', 'Rental care', DryCleaningIcon, true],
      ],
    },
    !isAdmin && {
      key: 'work',
      title: 'Daily work',
      Icon: WorkOutlineIcon,
      items: [
        ['captureHistory', 'Staff scans', FactCheckIcon, canSeeCaptureHistory],
        ['rfidScan', 'RFID scanning', RfidIcon, canSeeRfidScan],
      ],
    },
  ]).filter(Boolean).map((g) => ({ ...g, items: g.items.filter((it) => it[3]) })).filter((g) => g.items.length);

  const navOn = ([page, , , , alsoOn]) => activePage === page || (alsoOn || []).includes(activePage);
  // One group open at a time: the one opened by hand, else the open page's.
  const pageGroup = navGroups.find((g) => g.items.some(navOn))?.key || '';
  const openGroup = menuGroup == null ? pageGroup : menuGroup;
  const navItem = (item) => {
    const [page, label, Icon] = item;
    const on = navOn(item);
    return (
      <ListItem disablePadding key={page}>
        <ListItemButton
          selected={on}
          aria-current={on ? 'page' : undefined}
          // From the menu: the page's chooser first (client 2026-12-09).
          onClick={() => openFromMenu(page)}
        >
          <ListItemIcon><Icon /></ListItemIcon>
          <ListItemText primary={label} />
        </ListItemButton>
      </ListItem>
    );
  };
  const navGroup = ({ key, title, Icon, items }) => {
    const open = openGroup === key;
    return (
      <React.Fragment key={key}>
        <ListItem disablePadding>
          {/* Closed with its page on screen: the group is filled instead. */}
          <ListItemButton selected={!open && pageGroup === key} aria-expanded={open} onClick={() => setMenuGroup(open ? '' : key)}>
            <ListItemIcon><Icon /></ListItemIcon>
            <ListItemText primary={title} />
            {React.createElement(open ? ExpandLessIcon : ExpandMoreIcon, { className: 'nav-arrow', sx: { mr: -0.75, ml: 0.25, fontSize: 20, flex: 'none' } })}
          </ListItemButton>
        </ListItem>
        {open && <Box component="li" sx={{ listStyle: 'none' }}><List className="nav-sub" disablePadding aria-label={title}>{items.map(navItem)}</List></Box>}
      </React.Fragment>
    );
  };

  // The whole menu fits the window at every size, big or small, with no
  // scroll bar (client 2026-12-21): the rows share the height the window
  // leaves under the top bar. Counted with the longest group open, so rows
  // keep one height whichever group is open.
  const navRows = navTop.length + navGroups.length + Math.max(0, ...navGroups.map((g) => g.items.length));
  // The menu's own padding (22) and a little air.
  const navRoom = winH - (compactBar ? BAR_H.compact : BAR_H.roomy) - 30;
  const navEach = Math.floor(navRoom / Math.max(1, navRows));
  const navGap = navEach >= 42 ? 8 : navEach >= 32 ? 5 : 3;
  const navRowH = Math.max(22, Math.min(44, navEach - navGap));
  const navList = (
    <List component="nav" aria-label="Main menu" sx={{
      p: 0,
      '& .MuiListItemButton-root': { minHeight: navRowH, height: navRowH, py: 0, my: `${navGap / 2}px` },
      '& .MuiListItemIcon-root .MuiSvgIcon-root': { fontSize: navRowH < 26 ? 17 : navRowH < 32 ? 19 : 22 },
      '&& .MuiListItemText-primary': { lineHeight: 1.2, ...(navRowH < 26 ? { fontSize: 13.5 } : navRowH < 32 ? { fontSize: 14.5 } : {}) },
    }}>
      {navTop.map(navItem)}
      {navGroups.map(navGroup)}
    </List>
  );

  // Data input / DPP UI Design / Codes and the passport bar. On the editor
  // page it sits in the title row, right of the product name (client 2026-12-06).
  const studioRail = (
    <>
      <Tabs
        value={productPanelMode}
        onChange={(e, mode) => {
          setProductPanelMode(mode);
        }}
        variant="scrollable"
        allowScrollButtonsMobile
        aria-label="Product passport steps"
        sx={{ my: 1.25, flex: '0 1 auto', minWidth: 0 }}
      >
        {STUDIO_PHASES.map(({ mode, label }) => (
          <Tab
            key={mode}
            value={mode}
            // Codes belong to a saved product.
            disabled={mode === 'print' && !isEditing}
            label={mode === 'print' && !isEditing ? `${label} (save first)` : label}
            sx={{ fontWeight: 300, textTransform: 'none', fontSize: '1rem' }}
          />
        ))}
      </Tabs>
      {/* Not shown once complete (client 2026-12-10). */}
      {passportCompleteness(formProduct).percent < 100 && (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
        <Typography variant="body2" color="text.secondary">Passport</Typography>
        <PassportScore product={formProduct} />
      </Box>
      )}
    </>
  );

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* The top bar, over the whole width (client design 2026-12-30): the
          logo over the menu, then Back, the page title, its tabs, search and
          buttons, the bell and the account. */}
          <Box
            component="header"
            sx={{
              display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 }, flexShrink: 0, position: 'relative', zIndex: (t) => t.zIndex.drawer + 1,
              height: BAR_H.roomy, pr: { xs: 1.5, md: 3 }, pl: { xs: 1.5, md: 0 }, [compactMediaQuery]: { pr: 2 },
              '@media (max-width:1366px)': { height: BAR_H.compact },
              background: BAR_BG, color: '#ffffff', boxShadow: '0 2px 10px rgba(18,58,86,0.18)',
            }}
          >
            <Box sx={{ display: { xs: 'none', md: 'flex' }, width: MENU_W, flexShrink: 0, justifyContent: 'center' }}>{sideLogo}</Box>
            <IconButton
              aria-label="Open menu"
              onClick={() => setMobileNavOpen((open) => !open)}
              sx={{ ...ON_BAR, display: { xs: 'inline-flex', md: 'none' }, width: 42, height: 42 }}
            >
              <MenuIcon />
            </IconButton>
            {activePage !== homePage && (
              <IconButton
                aria-label="Back"
                onClick={backPress}
                sx={{ ...ON_BAR, width: 42, height: 42, flexShrink: 0 }}
              >
                <ChevronLeftIcon sx={{ fontSize: 28 }} />
              </IconButton>
            )}
            <Typography component="h1" sx={{ fontSize: { xs: 19, sm: 24, md: 30 }, '@media (min-width:900px) and (max-width:1366px)': { fontSize: 25 }, '@media (min-width:900px) and (max-width:1279px)': { fontSize: 22 }, lineHeight: 1.4 /* room for g, p and y: 1.2 cut their tails off (client 2026-12-21) */, color: '#ffffff', whiteSpace: 'nowrap', flexShrink: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {barTitles[activePage] || (activePage === 'newProduct' && isEditing ? 'Edit product' : navLabelOf(activePage))}
            </Typography>
            {/* The page's buttons come up here (PageHeader portals them in);
                on narrow screens they stay on the page. Its tabs are in the
                strip over the content (#page-tabs, client 2026-12-30). */}
            <Box sx={{ flexGrow: 1 }} />
            {/* On every page the search box comes first and the page's
                buttons sit on its right (client 2026-12-20). */}
            {/* From 1024 px everything is on this one line (client
                2026-12-11); below 1280 px the buttons are a little smaller and
                the search box gives way first. */}
            <Box id="toolbar-actions" sx={{
              display: 'none', '@media (min-width:1024px)': { display: 'flex' },
              alignItems: 'center', gap: 1, flexShrink: 50 /* the search box gives way before the title */, flexWrap: 'nowrap',
              '& > .ask-field, & > :has(.ask-field)': { order: -1 },
              '& .ask-field': { flexShrink: 1, minWidth: 150 },
              // No outline round the search box, also while typing (client 2026-12-31).
              '& .MuiOutlinedInput-notchedOutline': { border: '0 !important' },
              // On the blue bar: the main button white, the others outlined.
              '& .MuiButton-contained': { backgroundImage: 'none', backgroundColor: '#ffffff', color: '#1b4f72', boxShadow: '0 3px 10px rgba(0,0,0,0.18)' },
              '& .MuiButton-contained:hover': { backgroundImage: 'none', backgroundColor: '#eef5fd' },
              '& .MuiButton-outlined, & .MuiButton-text': { backgroundColor: 'rgba(255,255,255,0.14)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.6)' },
              '& .MuiButton-outlined:hover, & .MuiButton-text:hover': { backgroundColor: 'rgba(255,255,255,0.28)', border: '1px solid rgba(255,255,255,0.6)' },
              '& .MuiButton-root.Mui-disabled': { backgroundColor: 'rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.7)', border: 0 },
              // Buttons keep their words on one line; groups never wrap.
              '& .MuiButton-root': { whiteSpace: 'nowrap', flexShrink: 0 },
              '& .MuiStack-root': { flexWrap: 'nowrap' },
              '@media (max-width:1279px)': {
                '& .MuiButton-root': { px: 1.75, fontSize: '0.875rem', height: 40, minHeight: 40 },
                '& .MuiIconButton-root': { width: 40, height: 40 },
              },
            }} />
          {/* Find any item from any page: type or scan a code, press Enter.
              Not on the product editor: its part tabs need the room. */}
          {false && canSeeItemSearch && activePage !== 'newProduct' && (
            <Box
              // Shrinks first so the bell and the account button always keep
              // their full size (client 2026-12-05).
              sx={{ display: { xs: 'none', md: 'block' }, width: { md: 250, xl: 320 }, flexShrink: 1, minWidth: 120 }}
            >
              {/* Ask or search anything (client 2026-12-09): the AI opens
                  the right page; otherwise the item is looked up by its code. */}
              <AskField
                size="small"
                page={activePage}
                hint="find an item by any of its codes, or ask for anything in the admin"
                placeholder='e.g. "PMC-…" or a question'
                ariaLabel="Find an item by any of its codes, or ask"
                value={headerSearch}
                onChange={setHeaderSearch}
                onSubmit={(q) => {
                  if (String(q || '').trim().length < 2) return;
                  setItemSearchQuery(String(q).trim());
                  setHeaderSearch('');
                  go('itemSearch');
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '21px', minHeight: 42, bgcolor: 'rgba(255,255,255,0.7)' } }}
              />
            </Box>
          )}
          <Box sx={{ ...ON_BAR, borderRadius: '21px', display: 'flex', alignItems: 'center', flexShrink: 0, '& .MuiIconButton-root': { color: '#ffffff', p: 1 } }}>
            <NotificationBell onShowAll={() => setActivePage('allNotifications')} />
          </Box>
          {/* The account button (client 2026-12-06, "more beautiful"): the
              picture in a soft round; wide screens add the name and a small
              arrow. The menu opens with who is signed in and their role. */}
          <Button
            color="inherit"
            aria-label="Account menu"
            aria-haspopup="menu"
            onClick={(e) => setProfileMenuAnchor(e.currentTarget)}
            sx={{ ...ON_BAR, textTransform: 'none', minWidth: 0, height: 42, borderRadius: '21px', p: '4px', pr: { xs: '4px', xl: 1.25 }, gap: 1, flexShrink: 0 }}
          >
            <Avatar src={getSizedFileUrl(company.avatar, 48)} sx={{ width: 36, height: 36, bgcolor: '#fff', color: '#1b4f72', fontWeight: 400, fontSize: 16, border: '2px solid #fff' }}>
              {!company.avatar && (company.displayName || company.name)?.[0]?.toUpperCase()}
            </Avatar>
            <Box component="span" sx={{ display: { xs: 'none', xl: 'inline-flex' }, alignItems: 'center', gap: 0.5, fontWeight: 400, whiteSpace: 'nowrap' }}>
              {company.displayName || company.name}
              <ExpandMoreIcon sx={{ fontSize: 18, color: '#ffffff' }} />
            </Box>
          </Button>
          <Menu
            anchorEl={profileMenuAnchor}
            open={isProfileMenuOpen}
            onClose={() => setProfileMenuAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            PaperProps={{ sx: { mt: 1, minWidth: 290, borderRadius: '14px', border: '1px solid #e3e8ef', boxShadow: '0 12px 32px rgba(31,51,97,0.14)' } }}
          >
            <Box sx={{ px: 2, pt: 1, pb: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Avatar src={getSizedFileUrl(company.avatar, 48)} sx={{ width: 40, height: 40, backgroundImage: 'linear-gradient(135deg,#2a78bd,#1b4f72)', color: '#fff', fontWeight: 300 }}>
                {!company.avatar && (company.displayName || company.name)?.[0]?.toUpperCase()}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: 15, color: '#16324a' }}>{company.displayName || company.name}</Typography>
                <Typography noWrap sx={{ fontSize: 12.5, color: '#5f6b78' }}>
                  {isAdmin ? 'Super admin' : isSupervisor ? 'Supervisor' : isWorkingEmployee ? 'Working employee' : isAppUser ? 'App user' : 'Company account'}
                  {company.email ? ` · ${company.email}` : ''}
                </Typography>
              </Box>
            </Box>
            <Divider sx={{ my: 0.5 }} />
            {/* Not for a company's Supervisor or employees (client 2026-12-10);
                hidden for everyone (client 2026-12-11). */}
            {false && !isEmployeeActor && (
            <MenuItem
              onClick={() => {
                setActivePage('profile');
                setProfileMenuAnchor(null);
              }}
            >
              <ListItemIcon><AccountCircleIcon fontSize="small" /></ListItemIcon>
              My profile
            </MenuItem>
            )}
            {/* Edit profile: cover, picture, user name, password (client 2026-12-23). */}
            {(isAdmin || isEmployeeActor) && (
            <MenuItem selected={activePage === 'editProfile'} onClick={() => { setProfileMenuAnchor(null); go('editProfile'); }}>
              <ListItemIcon><ManageAccountsOutlinedIcon fontSize="small" /></ListItemIcon>
              Edit profile
            </MenuItem>
            )}
            {/* The colour theme, as in the app's Account (client 2026-12-30). */}
            <AppearanceMenu />
            {/* The legal pages behind one row that opens here (client
                2026-12-20, as in the app's Settings). */}
            <MenuItem onClick={() => setLegalOpen((o) => !o)} aria-expanded={legalOpen}>
              <ListItemIcon><PolicyOutlinedIcon fontSize="small" /></ListItemIcon>
              <Box component="span" sx={{ flex: 1 }}>Privacy and legal</Box>
              {legalOpen ? <ExpandLessIcon fontSize="small" sx={{ ml: 2 }} /> : <ExpandMoreIcon fontSize="small" sx={{ ml: 2 }} />}
            </MenuItem>
            {/* Each opens inside the admin layout (client 2026-12-21), not a
                separate page. */}
            {legalOpen && [['Privacy policy', 'privacy'], ['Terms of use', 'terms'], ['Legal notice', 'legal'], ['Privacy preferences', 'privacyPreferences']].map(([label, page]) => (
              <MenuItem key={page} selected={activePage === page} onClick={() => { setProfileMenuAnchor(null); go(page); }}
                sx={{ pl: 7.5, fontSize: 15, fontWeight: 300, bgcolor: '#f7f8fa' }}>
                {label}
              </MenuItem>
            ))}
            <MenuItem
              onClick={() => {
                setProfileMenuAnchor(null);
                handleLogout();
              }}
            >
              <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
              Sign out
            </MenuItem>
          </Menu>
          </Box>


      {/* minHeight 0 lets the content area below be the one scrolling box
          (menu and top bar stay put, and sticky save bars work). */}
      <Box sx={{ display: 'flex', flexGrow: 1, minHeight: 0, bgcolor: '#eef1f5' }}>
        {/* Desktop sidebar (md and up) — narrower (240) from md through lg
            (covers 1280x720/1366x768 client displays), widening back to 280
            only at xl (1536px+) where there's room to spare. */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            width: MENU_W,
            flexShrink: 0,
            '& .MuiDrawer-paper': { position: 'relative', width: '100%', boxSizing: 'border-box', ...drawerPaperSx, height: '100%' },
            ...navSx,
          }}
        >
          {navList}
        </Drawer>

        {/* Mobile / tablet overlay drawer (below md) */}
        <Drawer
          variant="temporary"
          open={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
          ModalProps={{ keepMounted: true }}
          // Sit just below the AppBar (drawer+1) so the hamburger stays clickable
          // to toggle the drawer closed.
          sx={{
            display: { xs: 'block', md: 'none' },
            zIndex: (theme) => theme.zIndex.drawer,
            '& .MuiDrawer-paper': { width: MOBILE_NAV_WIDTH, boxSizing: 'border-box', ...drawerPaperSx, top: BAR_H.compact, height: `calc(100% - ${BAR_H.compact}px)` },
            ...navSx,
          }}
        >
          {navList}
        </Drawer>

        <Box ref={contentRef} sx={{ flexGrow: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', bgcolor: '#eef1f5' }}>
        {/* The page's tabs, at the top left of the content on every page and
            window size, on the theme's gradient (client 2026-12-30). They stay
            in sight while the page under them scrolls. PageHeader and BarTabs
            portal them in; without tabs the strip is not there. */}
        <Box id="page-tabs" sx={{
          position: 'relative', zIndex: 1, flexShrink: 0, minWidth: 0, display: 'flex', alignItems: 'center',
          px: { xs: 2, md: 4, xl: 5 }, [compactMediaQuery]: { px: 2.5 },
          pt: { xs: '12px', md: '16px' }, '&:empty': { display: 'none' },
          '@media (max-height:760px)': { pt: '12px' },
          '& .MuiTabs-root': { maxWidth: '100%', flexShrink: 1, background: BAR_BG, boxShadow: '0 4px 14px rgba(18,58,86,0.22)' },
          '& .MuiTab-root': { color: '#ffffff', flexShrink: 0 },
          '& .MuiTab-root:hover': { backgroundColor: 'rgba(255,255,255,0.2)' },
          '& .MuiTab-root.Mui-selected, & .MuiTab-root.Mui-selected:hover': { backgroundImage: 'none', backgroundColor: '#ffffff', color: '#1b4f72', boxShadow: '0 3px 10px rgba(0,0,0,0.22)' },
          '& .MuiTab-root.Mui-disabled': { color: 'rgba(255,255,255,0.6)' },
          '@media (max-width:899px)': { '& .MuiTab-root': { padding: '6px 14px', fontSize: '0.9375rem' } },
        }} />
        <Box
          sx={{
            flexGrow: 1,
            minWidth: 0,
            minHeight: 0,
            p: { xs: 2, md: 4, xl: 5 },
            [compactMediaQuery]: { p: 2.5 },
            pt: { xs: '14px !important', md: '18px !important' },
            // Little room under the page, so pages that fit the window do
            // not scroll (client 2026-12-03).
            pb: { xs: '16px !important', md: '20px !important' },
            bgcolor: '#eef1f5',
            overflow: 'auto',
          }}
        >
          {activePage === 'home' && (
            <HomePage
              isAdmin={isAdmin}
              isSupervisor={isSupervisor}
              isWorkingEmployee={isWorkingEmployee}
              isCompanyAccount={isCompanyAccount}
              company={company}
              products={products}
              canSee={homeCanSee}
              onOpen={openFromMenu}
              onOpenScans={openConsumerScans}
              // The Home search's products and companies (client 2026-12-16).
              onOpenProduct={(p) => {
                const known = products.find((x) => String(x._id) === String(p._id)) || p;
                openFromMenu('products');
                productSelectHandler(known);
              }}
              onOpenCompany={isAdmin ? (c) => {
                clearPageChoices();
                setBrandPageTarget({ companyId: String(c._id) });
                go('brand');
              } : undefined}
              onNewProduct={canEditProducts ? () => {
                resetFields();
                setProductPanelMode('edit');
                setPreviousPage(activePage);
                setActivePage('newProduct');
              } : undefined}
            />
          )}

          {activePage === 'dashboard' && (
            <DashboardPage
              isAdmin={isAdmin}
              isAppUser={isAppUser}
              isWorkingEmployee={isWorkingEmployee}
              canEditProducts={canEditProducts}
              canSeeStaffManagement={canSeeStaffManagement}
              canEditProcessSteps={!isAppUser && !isAdmin && (!isEmployeeActor || isSupervisor)}
              products={products}
              brands={ownBrands}
              company={company}
              // Getting set up: each step opens the place where it is done.
              onSetUpBrand={() => go('brand')}
              onCompletePassport={(prod) => openReadiness(prod)}
              onGenerateCodesFor={!canMakeCodes || !canSeeGenerateCode ? undefined : (prod) => {
                keepGenerateSelectionRef.current = true;
                selectGenerateCodeProduct(prod);
                setPickingCodeProduct(false);
                go('generateCode');
              }}
              onAnalyzeProduct={canSeeItemSearch ? (prod) => {
                if (prod) setItemSearchProductId(prod._id);
                else setItemSearchPick(true);
                go('itemSearch');
              } : undefined}
              onNavigateToNewProduct={() => {
                resetFields();
                setProductPanelMode('edit');
                setPreviousPage(activePage); // Save current page before navigating
                setActivePage('newProduct');
              }}
              onNavigate={go}
              onNavigateToUsers={() => setActivePage('users')}
              onNavigateToProducts={() => setActivePage('products')}
              onNavigateToFavorites={isAppUser ? () => go('favorites') : undefined}
              // KPI cards link to their source page -- only when the current
              // role can actually see that page (same gates as the sidebar).
              onNavigateToScanHistory={isWorkingEmployee ? undefined : isAppUser ? () => go('history') : () => openConsumerScans()}
              onNavigateToCaptureHistory={canSeeCaptureHistory ? () => go('captureHistory') : undefined}
              onNavigateToGenerateCode={canSeeGenerateCode && canMakeCodes ? () => go('generateCode') : undefined}
            />
          )}

          {activePage === 'profile' && !isEmployeeActor && <ProfilePage />}

          <PageHeaderContext.Provider value={sharedHeader}>
          {['privacy', 'terms', 'legal', 'privacyPreferences'].includes(activePage) && <LegalPage page={activePage} onOpenPage={go} />}
          {activePage === 'editProfile' && <EditProfilePage onOpenBrand={isSupervisor ? () => go('brand') : undefined} />}
          {/* Staff and super admin: Consumer Preview, one page (choices, typing,
              voice and the assistant). Consumers keep Recommendations and Chat. */}
          {(activePage === 'recommendations' || activePage === 'chat') && !isAppUser && (
            <ShopperPreviewPage
              company={company}
              selectedId={selectedProduct?._id}
              // A pick chosen there is the product selected on Products.
              onSelectProduct={(p) => {
                const known = products.find((x) => String(x._id) === String(p._id)) || p;
                productSelectHandler(known);
                keepProductOnOpenRef.current = true;
              }}
            />
          )}
          {/* Consumers: the same Consumer Preview page (client 2026-11-28); a
              pick opens the product's page. */}
          {activePage === 'recommendations' && isAppUser && (
            <ShopperPreviewPage company={company} onViewProduct={(p) => openShopperProduct(p, 'recommendations')} />
          )}
          {activePage === 'favorites' && (
            <FavoritesPage
              company={company}
              onOpenRecommendations={() => go('recommendations')}
              onOpenProduct={isAppUser ? (p) => openShopperProduct(p, 'favorites') : undefined}
            />
          )}
          {activePage === 'productView' && isAppUser && shopperView && (
            <Box>
              <PageHeader title={shopperView.product?.name || 'Product'} description="Its photos and facts, a preview of its passport and its sustainability." />
              <ProductBar
                product={shopperView.product}
                onChange={() => go(shopperView.from || 'favorites')}
              />
              <ProductShowcase
                product={shopperView.product}
                actionsLeft
                onPreview={() => setOpenPreviewModal(true)}
                onSustainability={() => go('lca')}
              />
            </Box>
          )}


          {/* Scan History and Ownership Transfers: super admin sees everything;
              company/user are scoped to owned products. */}
          {activePage === 'history' && (
            <HistoryPage
              ownerKind={isAdmin ? null : ownerScopeKind}
              ownerId={isAdmin ? null : ownerScopeId}
              isAppUser={isAppUser}
              scanFilter={isAdmin ? scanFilter : undefined}
              onScanFilter={setScanFilter}
            />
          )}

          {activePage === 'captureHistory' && canSeeCaptureHistory && (
            <CaptureHistoryPage
              token={token}
              isAdmin={isAdmin}
              scanFilter={isAdmin ? scanFilter : undefined}
              onScanFilter={setScanFilter}
              selfEmployee={isWorkingEmployee
                ? { _id: company?.employeeId, name: company?.displayName, company_id: company?._id, employeeType: 'working_employee' }
                : null}
            />
          )}

          {(activePage === 'lca' || activePage === 'esg') && (
            <SustainabilityPage
              // key: switching between the two pages starts each one fresh.
              key={activePage}
              view={activePage}
              products={isAppUser && shopperView ? [shopperView.product] : products}
              selectedProductId={sustainProductId}
              onSelectProduct={setSustainProductId}
              loading={isAppUser && shopperView ? false : productsLoading}
              canEdit={canEditProducts}
              isAppUser={isAppUser}
              showOwner={isAdmin}
              onEditProduct={(prod) => openReadiness(prod)}
            />
          )}

          {activePage === 'itemSearch' && (canSeeItemSearch || isWorkingEmployee) && (
            <ItemTracePage
              token={token}
              products={products}
              productsLoading={productsLoading}
              showOwner={isAdmin}
              onReloadProducts={loadProductsForCurrentCompany}
              query={itemSearchQuery}
              onQueryHandled={() => setItemSearchQuery('')}
              onReturn={itemSearchReturn ? returnFromItem : undefined}
              // Suspected copies belong to the brand and its Supervisors.
              canSeeCopies={canSeeItemSearch}
              // Marking a code as a copy: the company account or a Supervisor.
              canBlock={canSeeItemSearch && !isAdmin && (!isEmployeeActor || isSupervisor)}
              openCode={itemSearchCode}
              onOpenAllCopies={() => go('security')}
              productId={itemSearchProductId}
              onProductHandled={() => setItemSearchProductId('')}
              startPicking={itemSearchPick}
              onPickingHandled={() => setItemSearchPick(false)}
            />
          )}

          {activePage === 'brand' && canSeeItemSearch && (
            <BrandPage
              token={token}
              isAdmin={isAdmin}
              products={products}
              account={company}
              companyId={brandPageTarget?.companyId || ''}
              onCompanyChange={(id) => { setBrandPageTarget((t) => ({ ...(t || {}), companyId: id })); }}
              onBack={isAdmin ? () => go('companies') : undefined}
              onOpenProducts={isAdmin ? () => go('products') : undefined}
              // Super admin: staff scans and employees of this company. For a
              // Supervisor both are in the menu (client 2026-12-31).
              onOpenWorkRecords={isAdmin ? (id) => { setScanFilter({ ...NO_SCAN_FILTER, companyId: String(id?._id || id || '') }); go('captureHistory'); } : undefined}
              onOpenProfile={isEmployeeActor ? () => go('editProfile') : undefined}
              onOpenEmployees={isAdmin && canSeeStaffManagement ? (id) => { go('employeeAuditLog'); if (isAdmin && id) setEmployeesCompanyId(String(id)); } : undefined}
              onBrandsChanged={setBrands}
              canManageWorkflows={isAdmin || isCompanyAccount || isSupervisor}
              openWorkflowsAt={brandPageTarget?.workflowsAt || 0}
            />
          )}

          {activePage === 'security' && canSeeItemSearch && (
            <SecurityPage
              token={token}
              // A code opens in its product, on Suspected copies.
              onOpenCode={(row) => {
                securityReturnKeyRef.current = `${row.productId}:${row.qrcodeId}`;
                setItemSearchCode({ productId: String(row.productId), qrcodeId: row.qrcodeId });
                setItemSearchProductId(String(row.productId));
                go('itemSearch');
                setItemSearchReturn('security');
              }}
              reopenKey={securityReopen}
              onReopened={() => setSecurityReopen('')}
            />
          )}

          </PageHeaderContext.Provider>

          {activePage === 'rentalInventory' && !isAppUser && (
            <RentalInventoryPage key={`ri-${menuStamp}`} token={token} isAdmin={isAdmin} readOnly={isWorkingEmployee} onOpenPage={go} />
          )}
          {activePage === 'rentals' && !isAppUser && !isWorkingEmployee && <RentalsPage key={`rn-${menuStamp}`} token={token} onOpenPage={go} />}
          {activePage === 'rentalCleaning' && !isAppUser && !isWorkingEmployee && <CleaningPage key={`cl-${menuStamp}`} token={token} onOpenPage={go} />}
          {activePage === 'rentalSettings' && !isAppUser && !isWorkingEmployee && <RentalSettingsPage token={token} />}

          {activePage === 'preOwned' && canSeeItemSearch && <PreOwnedPage token={token} />}
          {activePage === 'recycling' && canSeeItemSearch && <RecyclingPage token={token} />}
          {activePage === 'secondLifeSettings' && canSeeItemSearch && <SecondLifeSettingsPage token={token} />}
          {activePage === 'serviceRequests' && canSeeItemSearch && (
            <SecondLifeRequestsPage token={token} showCompany={isAdmin} onOpenPage={go} onOpenProducts={() => go('products')} />
          )}

          {activePage === 'rfidScan' && !isAppUser && canSeeRfidScan && <RfidScanPage />}

          {activePage === 'shipmentInspection' && canSeeShipmentInspection && (
            <ShipmentInspectionPage token={token} products={products} />
          )}

          {activePage === 'notifications' && isAdmin && <SystemNotificationsPage />}

          {activePage === 'allNotifications' && <AllNotificationsPage />}

          {activePage === 'users' && isAdmin && (
            <Box>
              <PageHeader
                title="Consumers"
                description="People who use the Yometel DPP consumer app."
              />
              <Box>
                <Admin />
              </Box>
            </Box>
          )}

          {activePage === 'companies' && isAdmin && (
            <CompanyManagementSection
              token={token}
              onOpenBrand={(row) => {
                setBrandPageTarget({ companyId: String(row._id) });
                go('brand');
              }}
            />
          )}

          {activePage === 'employeeAuditLog' && canSeeStaffManagement && (
            <EmployeeManagementPage token={token} isAdmin={isAdmin} companyId={company?._id} chosenCompanyId={employeesCompanyId} onChooseCompany={(id) => { setEmployeesCompanyId(id || ''); }} />
          )}

          {activePage === 'processSteps' && !isAppUser && (isAdmin || !isEmployeeActor || company?.employeeType === 'supervisor') && (
            <ProcessStepsPage token={token} isAdmin={isAdmin} companyId={isAdmin ? (brandPageTarget?.companyId || '') : ''} />
          )}


          {/* Generate Code: the product dialog's Generate & Print panel as a
              full page, with the product picked from a select box at the top. */}
          {activePage === 'generateCode' && canSeeGenerateCode && (
            <Box>
              <PageHeader
                title={'Product codes'}
                description={isAdmin ? 'View the codes each company has created for its products. Only the company’s Supervisor can create, print or remove them.' : 'Create codes for a product and download them to print.'}
              />
              {/* The product in one bar with "Change product" (design); the
                  list only while choosing. */}
              {generateCodeProduct && !pickingCodeProduct ? (
                <ProductBar
                  product={generateCodeProduct}
                  onChange={products.length > 1 ? () => setPickingCodeProduct(true) : undefined}
                  right={<Typography color="text.secondary">{(Number(generateCodeProduct.total_minted_amount) || 0).toLocaleString('en-GB')} codes</Typography>}
                />
              ) : (
                // The same product chooser as on every page.
                <ProductChooser
                  aiPage="generateCode"
                  note={isAdmin ? 'Please choose a product to view its codes.' : undefined}
                  products={products}
                  loading={productsLoading}
                  selectedId={generateCodeProduct?._id}
                  showOwner={isAdmin}
                  emptyText={canEditProducts ? 'You have no products yet. Add one on the Products page first.' : 'No products yet.'}
                  onSelect={(prod) => {
                    selectGenerateCodeProduct(prod);
                    setPickingCodeProduct(false);
                  }}
                />
              )}
              {generateCodeProduct && !pickingCodeProduct && (
                <Box sx={{ mb: 2 }}>
                  <ProductOwnerSection
                    company={company}
                    ownerInfo={ownerInfo}
                    onClick={() => setOpenOwnerDialog(true)}
                  />
                  <GenerateAndPrintPanel
                    selectedProduct={generateCodeProduct}
                    setSelectedProduct={setSelectedProduct}
                    companyId={company?._id || company?.id}
                    mintAmount={mintAmount}
                    setMintAmount={setMintAmount}
                    isMinting={isMinting}
                    mintingProgress={mintingProgress}
                    totalAmount={totalAmount}
                    page={page}
                    setPage={setPage}
                    batchMintHandler={batchMintHandler}
                    qrcodes={qrcodes}
                    identifiers={identifiers}
                    onOpenPrint={() => setOpenPrintModal(true)}
                    securityQRCodes={securityQRCodes}
                    codesLoading={codesLoading}
                    onGenerateSecurityQR={canMakeCodes ? generateSecurityQRHandler : undefined}
                    onDeleteQrCode={canMakeCodes ? deleteQrCodeHandler : undefined}
                    onDeleteSecurityQrCode={canMakeCodes ? deleteSecurityQrCodeHandler : undefined}
                    canGenerate={canMakeCodes}
                  />
                </Box>
              )}
            </Box>
          )}

          {activePage === 'products' && (
            <Box>
              <PageHeader
                title={isAppUser ? 'My products' : 'Products'}
                description={isAppUser
                  ? 'The products you own.'
                  : canEditProducts
                    ? 'Click a product to see it, edit it or create its codes.'
                    : isAdmin
                      ? 'Click a product to see it, preview its page or see its codes.'
                      : canSeeGenerateCode
                      ? 'Click a product to see it, preview its page or create its codes.'
                      : 'Click a product to see it or preview its page.'}
                // New Product first, then the list tools in one row on its
                // right: Import / Export (one spreadsheet group), Categories
                // (super admin) and Reload.
                actions={(
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                    {canEditProducts && (
                      <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => {
                          resetFields();
                          setProductPanelMode('edit');
                          setPreviousPage(activePage);
                          setActivePage('newProduct');
                        }}
                        sx={{ height: 44 }}
                      >
                        New product
                      </Button>
                    )}
                    {isAdmin && (
                      <Tooltip title="The item categories every company chooses from">
                        <Button variant="outlined" startIcon={<CategoryIcon />} onClick={() => setOpenManageCategories('page')} sx={{ bgcolor: 'background.paper' }}>
                          Categories
                        </Button>
                      </Tooltip>
                    )}
                    {/* Import and Export: round icons like the bell (client 2026-12-09);
                        hidden (client 2026-12-11). */}
                    {false && canEditProducts && (
                      <>
                        <Tooltip title="Import: add or change many products from a spreadsheet">
                          <IconButton aria-label="Import products from a spreadsheet" onClick={() => setOpenProductImport(true)} sx={{ bgcolor: '#e8f1fb', width: 42, height: 42, color: '#1b4f72', '&:hover': { bgcolor: '#ffffff' } }}>
                            <UploadFileIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Export: download the list as a spreadsheet">
                          <span>
                            <IconButton
                              aria-label="Export the list as a spreadsheet"
                              disabled={!filteredProducts.length}
                              onClick={() => downloadCsv(
                                `yometel-products-${new Date().toISOString().slice(0, 10)}.csv`,
                                productsToCsvRows(filteredProducts, itemCategoryOptions),
                              )}
                              sx={{ bgcolor: '#e8f1fb', width: 42, height: 42, color: '#1b4f72', '&:hover': { bgcolor: '#ffffff' } }}
                            >
                              <DownloadIcon />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </>
                    )}
                  </Stack>
                )}
              />

              {/* Certificates that ran out or are about to — brands only. */}
              {canEditProducts && (() => {
                const warnings = certificateWarnings(products);
                if (!warnings.length) return null;
                const expired = warnings.filter((w) => w.status === 'expired').length;
                return (
                  <Alert severity={expired ? 'error' : 'warning'} sx={{ mb: 2 }}>
                    <Typography variant="subtitle2">
                      {expired
                        ? `${expired} certificate${expired === 1 ? ' has' : 's have'} expired${warnings.length > expired ? `, ${warnings.length - expired} more expire${warnings.length - expired === 1 ? 's' : ''} within 30 days` : ''}.`
                        : `${warnings.length} certificate${warnings.length === 1 ? ' expires' : 's expire'} within 30 days.`}
                    </Typography>
                    {warnings.slice(0, 5).map((w, i) => (
                      <Typography key={i} variant="body2">
                        {w.product.name}: {w.cert.title} — {w.status === 'expired' ? 'expired' : 'valid until'} {fmtDay(w.cert.validUntil)}
                      </Typography>
                    ))}
                    {warnings.length > 5 && <Typography variant="body2">…and {warnings.length - 5} more.</Typography>}
                  </Alert>
                );
              })()}
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: { xs: 'wrap', lg: 'nowrap' } }}>
                <Box sx={{ flex: '999 1 560px', minWidth: 0 }}>
              {/* Choosing a product (the same chooser as on every page); once
                  one is chosen the list makes way for its card. */}
              {!(selectedProduct && products.some((p) => p._id === selectedProduct._id)) && (
              <ProductChooser
                aiPage="products"
                searchId="product-search"
                query={productNameFilter}
                onQueryChange={setProductNameFilter}
                placeholder='e.g. "wool coat"'
                products={filteredProducts}
                loading={productsLoading}
                selectedId={selectedProduct?._id}
                isAppUser={isAppUser}
                showOwner={isAdmin}
                emptyText={productNameFilter.trim()
                  ? 'No products match your search.'
                  : isAppUser
                    ? 'You don’t own any products yet. When you scan a product code in the Yometel DPP app and claim it, it appears here.'
                    : canEditProducts
                      ? 'No products yet. Click “New product” to add your first one.'
                      : 'Your company has no products yet.'}
                onSelect={(row) => {
                  productSelectHandler(row);
                  setTimeout(() => { if (window.innerWidth < 1200) productCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
                }}
                // A click anywhere on a card selects it (the owner is plain text).
              />
              )}
                </Box>
                {/* The selected product, beside the list (it must be in the
                    current filtered list: the selection is remembered across
                    sessions). */}
              </Box>
              {selectedProduct && products.some((p) => p._id === selectedProduct._id) && (
                <Box ref={productCardRef} sx={{ scrollMarginTop: 16 }}>
                  {/* The chosen product in one bar on top (as on Generate
                      Code), with "Change product"; the card below has no
                      button of its own (client request 2026-11-25). */}
                  <ProductBar
                    product={products.find((p) => p._id === selectedProduct._id) || selectedProduct}
                    onChange={() => setSelectedProduct(null)}
                    right={<Typography color="text.secondary">{(Number((products.find((p) => p._id === selectedProduct._id) || selectedProduct).total_minted_amount) || 0).toLocaleString('en-GB')} codes</Typography>}
                  />
                  <ProductShowcase
                    product={products.find((p) => p._id === selectedProduct._id) || selectedProduct}
                    onPreview={() => setOpenPreviewModal(true)}
                    // Its Product Journey (client 2026-12-03).
                    // Working employees too (client 2026-12-11).
                    onAnalyze={canSeeItemSearch || isWorkingEmployee ? () => { setItemSearchProductId(selectedProduct._id); go('itemSearch'); } : undefined}
                    // Its sustainability page, this product open there (client
                    // 2026-12-09); not for a working employee, who has no such page.
                    onSustainability={isWorkingEmployee ? undefined : () => { setSustainProductId(selectedProduct._id); go('lca'); }}
                    // The super admin only views codes: "View codes", and the
                    // four buttons in one row under the photos (client 2026-12-21).
                    codesLabel={isAdmin ? 'View codes' : 'Product codes'}
                    allUnderPhotos={isAdmin}
                    onCodes={!canSeeGenerateCode ? undefined : () => {
                      keepGenerateSelectionRef.current = true;
                      selectGenerateCodeProduct(selectedProduct);
                      setPickingCodeProduct(false);
                      go('generateCode');
                    }}
                    onEdit={canEditProducts ? () => {
                      const index = products.findIndex((p) => p._id === selectedProduct._id);
                      if (index >= 0) {
                        setProductPanelMode('edit');
                        setPreviousPage('products');
                        editProductHandler(index);
                      }
                    } : undefined}
                    onRemove={canEditProducts ? () => {
                      const index = products.findIndex((p) => p._id === selectedProduct._id);
                      if (index >= 0) deleteProductHandler(index);
                    } : undefined}
                  />
                </Box>
              )}

            </Box>
          )}

          <Dialog
            // Read-only roles may only open a product's code panel ('print'),
            // never the create/edit form.
            open={activePage === 'newProduct' && (canEditProducts || productPanelMode === 'print')}
            onClose={closeProductDialog}
            fullWidth
            maxWidth={quickAdd ? 'sm' : productPanelMode === 'edit' ? (wideEditor ? 'xl' : 'md') : 'lg'}
            fullScreen={isMobile}
            scroll="paper"
            PaperProps={{ sx: { height: productPanelMode !== 'print' && !quickAdd && !isMobile ? 'calc(100% - 48px)' : undefined } }}
            aria-labelledby="product-dialog-title"
            // Wide screens: the editor is a page in the main area (design),
            // not a window over it — the menu and top bar stay visible.
            {...(editorAsPage ? {
              transitionDuration: 0,
              disablePortal: true,
              hideBackdrop: true,
              disableScrollLock: true,
              disableEnforceFocus: true,
              sx: { position: 'static', '& .MuiDialog-container': { display: 'block', height: 'auto' } },
              PaperProps: { sx: { m: 0, width: '100%', maxWidth: 'none', maxHeight: 'none', height: 'calc(100vh - 120px - var(--page-tabs-h, 0px))', borderRadius: '24px', border: '1px solid #dfe5ec', boxShadow: '0 8px 24px rgba(31,51,97,0.08)' } },
            } : {})}
          >
            {/* Data input / DPP UI Design: tabs in the shell's top bar. */}
            {/* Every part of the product as a tab in the shell's top bar
                (client 2026-12-09): Basics … Warranty & impact, then the
                page design. */}
            {(editorAsPage || productPanelMode !== 'print') && !quickAdd && (
              <BarTabs
                value={productPanelMode === 'experience' ? 'design' : productPanelMode === 'readiness' ? 'ready' : `s${detailTab}`}
                onChange={(v) => (v === 'design' ? goMode('experience') : v === 'ready' ? goMode('readiness') : goStep(Number(String(v).slice(1))))}
                label="Parts of the product"
                dense
                tabs={[...STEP_ORDER.map((id) => [`s${id}`, PRODUCT_FORM_STEPS[id]]), ['design', DESIGN_TAB_LABEL]]}
              />
            )}
            {/* No header row on the wide editor (client 2026-12-09): the
                parts are tabs in the top bar, Back is the top bar's. */}
            {!editorAsPage && (
            <DialogTitle
              component="div"
              sx={editorAsPage
                ? { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, backgroundImage: 'none', bgcolor: '#fff', color: '#16324a', fontSize: 26, fontWeight: 300, px: 3, py: 0.75, borderBottom: '1px solid #e8edf3' }
                : { display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}
            >
              {/* No "<- Products" here (client 2026-12-09): the top bar's Back
                  is the only one. In Data input the steps are tabs in this
                  row, in the tab style of the top bar. */}
              {editorAsPage && productPanelMode === 'edit' && !quickAdd ? (
                <Tabs value={detailTab} onChange={(e, v) => goStep(v)} variant="scrollable" scrollButtons="auto" aria-label="Product steps"
                  sx={{ flex: '1 1 auto', minWidth: 0, my: 0.5, '& .MuiTab-root': { px: 2, '@media (max-width:1366px)': { px: 1.4, fontSize: '0.95rem' } } }}>
                  {STEP_ORDER.map((id) => <Tab key={id} value={id} label={PRODUCT_FORM_STEPS[id]} />)}
                </Tabs>
              ) : null}
              <Box component="h2" id="product-dialog-title" sx={{ ...(editorAsPage && productPanelMode === 'edit' && !quickAdd ? { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' } : { flex: 1, minWidth: 0 }), m: 0, font: 'inherit', color: 'inherit', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {productPanelMode === 'print'
                ? `Codes for ${selectedProduct?.name || 'this product'}`
                : isEditing
                ? (productName || 'Edit product')
                : 'New product'}
              </Box>
              {/* Data input / DPP UI Design in the top bar beside the title,
                  as the other pages' tabs (client 2026-12-09); the passport
                  bar stays here. */}
              {editorAsPage && (
                <>
                  {/* No passport bar here (client 2026-12-09). */}
                </>
              )}
              {!editorAsPage && (
                <IconButton onClick={() => closeProductDialog(null, 'closeButton')} color="inherit" aria-label="Close">
                  <CloseIcon />
                </IconButton>
              )}
            </DialogTitle>
            )}

            {/* Studio rail: Data > Experience > Codes. Read-only roles only
                ever open the Codes part, so they get no rail. */}
            {canEditProducts && !quickAdd && !editorAsPage && (
              <Box sx={{ px: { xs: 1, sm: 3 }, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', flexShrink: 0 }}>
                {studioRail}
              </Box>
            )}

            {productPanelMode === 'edit' && !quickAdd && !wideEditor && !editorAsPage && ( /* the page has its tabs in the top bar */
              <Box sx={{ px: { xs: 1, sm: 3 }, pt: 2, pb: 1.5, borderBottom: 1, borderColor: 'divider', overflowX: 'auto', flexShrink: 0 }}>
                <Stepper nonLinear activeStep={detailTab} alternativeLabel sx={{ minWidth: 640 }}>
                  {PRODUCT_FORM_STEPS.map((label, i) => (
                    <Step key={label} completed={false}>
                      <StepButton
                        onClick={() => setDetailTab(i)}
                        optional={i === 0
                          ? <Typography variant="caption" color={showFieldErrors && missingProductFields().length ? 'error' : 'text.secondary'}>{showFieldErrors && missingProductFields().length ? 'Needs attention' : 'Required'}</Typography>
                          : <Typography variant="caption" color="text.secondary">Optional</Typography>}
                      >
                        {label}
                      </StepButton>
                    </Step>
                  ))}
                </Stepper>
              </Box>
            )}

            <Box sx={{ display: 'flex', flex: '1 1 auto', minHeight: 0 }}>
            {/* Left: steps, form and the footer (Back / Next / Preview / Save);
                right: the consumer preview from top to bottom. */}
            <Box sx={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minWidth: 0, minHeight: 0 }}>
            <Box sx={{ display: 'flex', flex: '1 1 auto', minHeight: 0 }}>
            {false && productPanelMode === 'edit' && !quickAdd && wideEditor && (() => {
              // One step list with a tick for each step whose passport
              // fields are all filled in (step 1 also needs its required ones).
              const { missing: passportMissing } = passportCompleteness(formProduct);
              const stepState = (i) => {
                if (i === 0 && showFieldErrors && missingProductFields().length) return 'need';
                return passportMissing.some((m) => m.step === i) ? 'todo' : 'done';
              };
              return (
                <Box component="nav" aria-label="Product steps" sx={{ flex: '0 0 232px', borderRight: 1, borderColor: 'divider', p: 1.25, overflowY: 'auto' }}>
                  {PRODUCT_FORM_STEPS.map((label, i) => {
                    const state = stepState(i);
                    const on = detailTab === i;
                    return (
                      <Box
                        key={label}
                        component="button"
                        type="button"
                        onClick={() => setDetailTab(i)}
                        aria-current={on ? 'step' : undefined}
                        sx={{
                          width: '100%', minHeight: 52, display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, border: 0, borderRadius: 2.5, cursor: 'pointer',
                          bgcolor: on ? '#eaf2fc' : 'transparent', color: '#16324a', font: 'inherit', fontSize: 15, fontWeight: on ? 400 : 400, textAlign: 'left', whiteSpace: 'nowrap',
                          '&:hover': { bgcolor: on ? '#eaf2fc' : '#f2f5f9' },
                        }}
                      >
                        {state === 'done' ? <CheckCircleIcon sx={{ color: '#1b4f72' }} />
                          : state === 'need' ? <ErrorOutlineIcon sx={{ color: '#1b4f72' }} />
                            : <RadioButtonUncheckedIcon sx={{ color: '#8a97aa' }} />}
                        <span>{i + 1}. {label}</span>
                      </Box>
                    );
                  })}
                  {!!isEditing && (
                    <>
                      <Divider sx={{ my: 1 }} />
                      <Box component="button" type="button"
                        onClick={() => (isProductFormDirty ? updateProductHandler({ thenCodes: true }) : openCodesFor(selectedProduct))}
                        sx={{ width: '100%', minHeight: 52, display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, border: 0, borderRadius: 2.5, cursor: 'pointer', bgcolor: 'transparent', color: '#16324a', font: 'inherit', fontSize: 15.5, '&:hover': { bgcolor: '#f2f5f9' } }}>
                        <QrCode2Icon /><span style={{ flex: 1 }}>Codes</span>
                        <Typography variant="body2" color="text.secondary">{(Number(selectedProduct?.total_minted_amount) || 0).toLocaleString('en-GB')}</Typography>
                      </Box>
                    </>
                  )}
                </Box>
              );
            })()}
            <DialogContent dividers={productPanelMode === 'print'} sx={{
              flex: '1 1 auto', minWidth: 0,
              // A shorter form (client 2026-12-09): fields a little lower,
              // help lines close under them, less room between sections.
              ...(productPanelMode !== 'print' ? {
                '& .MuiFormHelperText-root': { mt: 0.25, lineHeight: 1.35 },
                '& .MuiOutlinedInput-input:not(.MuiInputBase-inputMultiline)': { py: '11px' },
                '& .MuiInputLabel-outlined:not(.MuiInputLabel-shrink)': { transform: 'translate(14px, 12px) scale(1)' },
                '& section > h3': { fontSize: 19 },
              } : {}),
            }}>
              <Box sx={{ pb: 1 }}>
                {selectedProduct && productPanelMode === 'print' && (
                  <Box sx={{ mb: 2, p: 2, borderRadius: '24px', bgcolor: 'background.paper', boxShadow: 1, border: '1px solid', borderColor: 'divider' }}>
                    <ProductOwnerSection
                      company={company}
                      ownerInfo={ownerInfo}
                      onClick={() => setOpenOwnerDialog(true)}
                    />
                    <GenerateAndPrintPanel
                      selectedProduct={selectedProduct}
                      setSelectedProduct={setSelectedProduct}
                      companyId={company?._id || company?.id}
                      mintAmount={mintAmount}
                      setMintAmount={setMintAmount}
                      isMinting={isMinting}
                      mintingProgress={mintingProgress}
                      totalAmount={totalAmount}
                      page={page}
                      setPage={setPage}
                      batchMintHandler={batchMintHandler}
                      qrcodes={qrcodes}
                      identifiers={identifiers}
                      onOpenPrint={() => setOpenPrintModal(true)}
                      securityQRCodes={securityQRCodes}
                    codesLoading={codesLoading}
                      onGenerateSecurityQR={canMakeCodes ? generateSecurityQRHandler : undefined}
                      onDeleteQrCode={canMakeCodes ? deleteQrCodeHandler : undefined}
                      onDeleteSecurityQrCode={canMakeCodes ? deleteSecurityQrCodeHandler : undefined}
                      canGenerate={canMakeCodes}
                    />
                  </Box>
                )}

                {productPanelMode === 'readiness' && (
                  <PassportReadinessBoard
                    product={formProduct}
                    stepLabel={(step) => PRODUCT_FORM_STEPS[step] || ''}
                    onGoToStep={(step) => goStep(step)}
                  />
                )}

                {productPanelMode === 'experience' && (
                  <Grid container spacing={3}>
                    {/* Passport readiness; What consumers see is the full-height column on
                        the right (wide screens), or next to it here (narrow). */}
                    {!wideEditor && (
                    <Grid item xs={12} md={5} sx={{ order: { md: 2 } }}>
                      <Box sx={{ position: { md: 'sticky' }, top: { md: 0 } }}>
                      <Suspense fallback={<Box sx={{ height: 620, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1.5 }}><CircularProgress size={28} /><Typography variant="body2" color="text.secondary">Loading the preview…</Typography></Box>}>
                        <AppDraftPhone product={{ ...formProduct, price: Number(price) || 0, currency, ...(formBrand ? { dppTheme: normalizeDppTheme(designDraft || formBrand.dppTheme) } : {}) }} width={300} />
                      </Suspense>
                      </Box>
                    </Grid>
                    )}
                    <Grid item xs={12} md={wideEditor ? 12 : 7} sx={{ order: { md: 1 } }}>
                      <Grid container spacing={3}>
                        {/* Only the design here (client 2026-12-09): passport
                            readiness is not part of the page's look. */}
                        {/* The product page design (colours, font, layout…) of
                            the product's brand: every product of the brand uses
                            it. Saved to the brand. */}
                        <Grid item xs={12}>
                          {formBrand ? (
                            <DppThemeEditor
                              theme={designDraft || normalizeDppTheme(formBrand.dppTheme)}
                              onChange={(next) => setDesignDraft(next)}
                              onReset={() => setDesignDraft(null)}
                              saving={designSaving}
                              dirty={!!designDraft && JSON.stringify(normalizeDppTheme(designDraft)) !== JSON.stringify(normalizeDppTheme(formBrand.dppTheme))}
                              canEdit={canEditProducts}
                            />
                          ) : (
                            <Typography color="text.secondary">Choose the product’s company on step 1 to change its design.</Typography>
                          )}
                        </Grid>
                      </Grid>
                    </Grid>
                  </Grid>
                )}

                {productPanelMode === 'edit' && (
                <>
                {detailTab === 0 && (
                  <Stack spacing={2}>
                    <Box component="section">
                      {/* The title and its line on the left, the product's company on
                          the right (client 2026-12-09). */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Basic information</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {quickAdd
                              ? 'This is all a product needs to start. The rest of its passport can be added afterwards.'
                              : 'Fields marked with * are required. Everything else can be added later.'}
                          </Typography>
                        </Box>
                        {formBrand && !(isAdmin && !isEditing) && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, pl: 0.75, pr: 0.5, py: 0.5, borderRadius: '999px', bgcolor: '#f5f8fc', border: '1px solid #e3e8ef', flexShrink: 0, maxWidth: '50%' }}>
                            {formBrand.logoUrl
                              ? <Box component="img" src={getSizedFileUrl(formBrand.logoUrl, 48)} alt="" sx={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'contain', bgcolor: '#fff', border: '1px solid #dfe5ec', p: '3px', boxSizing: 'border-box', flex: 'none' }} />
                              : <Box aria-hidden sx={{ width: 40, height: 40, borderRadius: '50%', bgcolor: '#16324a', color: '#c9dcef', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Georgia, serif', fontSize: 18, flex: 'none' }}>{String(formBrand.name || '?').charAt(0).toUpperCase()}</Box>}
                            <Typography noWrap sx={{ fontWeight: 300, color: '#16324a', minWidth: 0 }}>
                              {formBrand.name}{formBrand.tagline ? <Typography component="span" color="text.secondary">{` · ${formBrand.tagline}`}</Typography> : null}
                            </Typography>
                            {canSeeItemSearch && !isSupervisor && ( /* not for a Supervisor (client 2026-12-10) */
                              <Tooltip title={isAdmin ? 'Edit the company' : 'Edit the company profile'}>
                                <IconButton size="small" aria-label={isAdmin ? 'Edit the company' : 'Edit the company profile'}
                                  onClick={async () => {
                                    const target = { companyId: formCompanyId };
                                    if (await closeProductDialog(null, 'closeButton')) { setBrandPageTarget(target); setActivePage('brand'); }
                                  }}
                                  sx={{ bgcolor: '#fff', border: '1px solid #dfe5ec', flex: 'none' }}>
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Box>
                        )}
                      </Box>
                      <Stack spacing={2}>
                        {/* Name and model side by side, the same width; price, buy
                            link and category on one line (client 2026-12-09). */}
                        <Box sx={{ display: 'grid', gridTemplateColumns: quickAdd ? '1fr' : '1fr 1fr', gap: 2, alignItems: 'start' }}>
                          <TextField label="Product name" required value={productName} onChange={(e) => setProductName(e.target.value)}
                            error={showFieldErrors && !productName.trim()} helperText={showFieldErrors && !productName.trim() ? 'Please enter the product name.' : undefined} />
                          {!quickAdd && (
                            <TextField label="Model or short description" placeholder="e.g. Slim Fit" value={productModel} onChange={(e) => setProductModel(e.target.value)} />
                          )}
                        </Box>
                        <Box sx={{ display: 'grid', gridTemplateColumns: '170px minmax(0, 1.3fr) minmax(0, 1fr)', gap: 2, alignItems: 'start' }}>
                          <TextField label="Price" placeholder="e.g. 89.90"
                            value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))}
                            inputProps={{ inputMode: 'decimal' }}
                            InputProps={{ startAdornment: <InputAdornment position="start">{currency || 'EUR'}</InputAdornment> }}
                            helperText="Empty: not sold online." />
                          <TextField label="Buy link" placeholder="https://shop.example.com/item"
                            InputLabelProps={{ shrink: true }}
                            value={purchaseUrl} onChange={(e) => setPurchaseUrl(e.target.value)}
                            helperText="Empty: the brand website." />
                          <TextField select label="Item category" required
                            value={itemCategory} onChange={(e) => setItemCategory(e.target.value)}
                            error={showFieldErrors && !itemCategory}
                            helperText={showFieldErrors && !itemCategory ? 'Please choose a category.' : 'Groups products on the dashboard.'}>
                            {itemCategoryOptions.map((opt) => (
                              <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                            ))}
                          </TextField>
                        </Box>
                        {!quickAdd && (
                        <TextField
                          label="About this product"
                          placeholder="Design, features and intended use."
                          fullWidth multiline minRows={2}
                          value={aboutProduct}
                          onChange={(e) => setAboutProduct(e.target.value)}
                          helperText="Shown to consumers under Details in the app."
                        />
                        )}
                      </Stack>
                    </Box>

                    {/* The company: a chip by the title now; this card only to pick
                        the company of a new product (super admin). */}
                    {formBrand && !(isAdmin && !isEditing) ? null : (isAdmin && !isEditing) ? (
                      <Box component="section" sx={{ display: 'flex', alignItems: 'center', gap: 1.75, p: 2, borderRadius: '24px', bgcolor: '#f5f8fc', border: '1px solid', borderColor: 'divider', flexWrap: 'wrap' }}
                        data-required-missing={showFieldErrors && !brandInfo.name.trim() ? 'true' : undefined}>
                        {formBrand?.logoUrl ? (
                          <Box component="img" src={getFileUrl(formBrand.logoUrl)} alt=""
                            sx={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'contain', bgcolor: '#eef2f7', border: '1px solid #dfe5ec', flex: 'none' }} />
                        ) : (
                          <Box aria-hidden sx={{ width: 48, height: 48, borderRadius: '50%', bgcolor: '#16324a', color: '#c9dcef', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Georgia, serif', fontWeight: 300, fontSize: 22, flex: 'none' }}>
                            {String(formBrand?.name || '?').charAt(0).toUpperCase()}
                          </Box>
                        )}
                        <Box sx={{ flex: 1, minWidth: 200 }}>
                          {isAdmin && !isEditing ? (
                            <TextField
                              select
                              fullWidth
                              required
                              label="Company"
                              value={productCompanyId}
                              onChange={(e) => setProductCompanyId(e.target.value)}
                              error={showFieldErrors && !productCompanyId}
                              helperText={showFieldErrors && !productCompanyId ? 'Please choose the company this product belongs to.' : 'Its brand (name, logo, website and page design) comes from the company’s profile.'}
                            >
                              {brandCompanies.map((b) => <MenuItem key={b.company_id} value={String(b.company_id)}>{b.name}</MenuItem>)}
                            </TextField>
                          ) : (
                            <>
                              <Typography sx={{ fontWeight: 300, color: '#16324a' }}>
                                {formBrand?.name || brandInfo.name}
                                {formBrand?.tagline ? <Typography component="span" color="text.secondary">{` · ${formBrand.tagline}`}</Typography> : null}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                Brand name, logo, website and page design come from {isAdmin ? 'the company’s profile' : 'your Company brand page'}.
                              </Typography>
                            </>
                          )}
                        </Box>
                        {canSeeItemSearch && formBrand && (
                          <Tooltip title={isAdmin ? 'Edit the company' : 'Edit the company profile'}>
                            <IconButton
                              aria-label={isAdmin ? 'Edit the company' : 'Edit the company profile'}
                              onClick={async () => {
                                const target = { companyId: formCompanyId };
                                if (await closeProductDialog(null, 'closeButton')) {
                                  setBrandPageTarget(target);
                                  setActivePage('brand');
                                }
                              }}
                              sx={{ bgcolor: '#fff', border: '1px solid #dfe5ec' }}
                            >
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    ) : (
                    <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Brand</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Shown on the product page consumers see after scanning.
                      </Typography>
                      <Stack spacing={2}>
                        <TextField label="Brand name" fullWidth required value={brandInfo.name}
                          error={showFieldErrors && !brandInfo.name.trim()} helperText={showFieldErrors && !brandInfo.name.trim() ? 'Please enter the brand name.' : undefined}
                          onChange={(e) => setBrandInfo((prev) => ({ ...prev, name: e.target.value }))} />
                        <TextField label="Brand description" fullWidth required multiline minRows={2} value={brandInfo.detail}
                          error={showFieldErrors && !brandInfo.detail.trim()} helperText={showFieldErrors && !brandInfo.detail.trim() ? 'Please describe the brand in a sentence or two.' : undefined}
                          onChange={(e) => setBrandInfo((prev) => ({ ...prev, detail: e.target.value }))} />
                        <TextField label="Brand website" placeholder="https://www.example.com" fullWidth required value={brandInfo.websiteUrl}
                          error={showFieldErrors && !brandInfo.websiteUrl.trim()} helperText={showFieldErrors && !brandInfo.websiteUrl.trim() ? 'Please enter the brand website address.' : undefined}
                          onChange={(e) => setBrandInfo((prev) => ({ ...prev, websiteUrl: e.target.value }))} />
                      </Stack>
                      <Grid container spacing={2} sx={{ mt: 0.5 }}>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="subtitle2" sx={{ mb: 1 }} color={showFieldErrors && !brandInfo.logoUrl ? 'error' : undefined}
                            data-required-missing={showFieldErrors && !brandInfo.logoUrl ? 'true' : undefined}>
                            Brand logo *{showFieldErrors && !brandInfo.logoUrl ? ' (please upload a logo)' : ''}
                          </Typography>
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            {brandInfo.logoUrl ? (
                              <Box component="img" src={getFileUrl(brandInfo.logoUrl)} alt="Brand logo"
                                role="button" tabIndex={0} aria-label="See the brand logo full screen"
                                onClick={() => setMediaView({ kind: 'image', src: getFileUrl(brandInfo.logoUrl), title: 'Brand logo' })}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMediaView({ kind: 'image', src: getFileUrl(brandInfo.logoUrl), title: 'Brand logo' }); } }}
                                sx={{ cursor: 'zoom-in', width: 72, height: 72, objectFit: 'contain', border: '1px solid', borderColor: 'divider', borderRadius: 1.5, bgcolor: '#e6eaf0', p: 0.5 }} />
                            ) : null}
                            <Button variant="outlined" component="label" disabled={isUploadingBrandLogo}>
                              {isUploadingBrandLogo ? 'Uploading…' : brandInfo.logoUrl ? 'Replace logo' : 'Upload logo'}
                              <input type="file" accept="image/*" hidden onChange={handleBrandLogoChange} />
                            </Button>
                          </Stack>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="subtitle2" sx={{ mb: 1 }}>Brand cover image (optional)</Typography>
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            {brandInfo.coverUrl ? (
                              <Box component="img" src={getFileUrl(brandInfo.coverUrl)} alt="Brand cover"
                                role="button" tabIndex={0} aria-label="See the brand cover full screen"
                                onClick={() => setMediaView({ kind: 'image', src: getFileUrl(brandInfo.coverUrl), title: 'Brand cover' })}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMediaView({ kind: 'image', src: getFileUrl(brandInfo.coverUrl), title: 'Brand cover' }); } }}
                                sx={{ cursor: 'zoom-in', width: 128, height: 72, objectFit: 'cover', border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }} />
                            ) : null}
                            <Button variant="outlined" component="label" disabled={isUploadingBrandCover}>
                              {isUploadingBrandCover ? 'Uploading…' : brandInfo.coverUrl ? 'Replace cover' : 'Upload cover'}
                              <input type="file" accept="image/*" hidden onChange={handleBrandCoverChange} />
                            </Button>
                          </Stack>
                        </Grid>
                      </Grid>
                    </Box>

                    )}

                    {!quickAdd && (
                    <>
                    <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Product facts</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Optional. Shown as a short list on the product page.</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6} md={4}>
                          <TextField label="Style / SKU number" placeholder="e.g. DNM-2501-01" fullWidth
                            value={skuStyleNumber} onChange={(e) => setSkuStyleNumber(e.target.value)}
                            helperText="Leave empty to create one automatically." />
                        </Grid>
                        {/* No GTIN / GS1 link choice here (client 2026-12-09). */}
                        <Grid item xs={12} sm={6} md={4}>
                          <TextField label="Product type" placeholder="e.g. Men’s outerwear" fullWidth
                            value={productType} onChange={(e) => setProductType(e.target.value)} />
                        </Grid>
                        <Grid item xs={12} sm={6} md={4}>
                          <TextField label="Colour" placeholder="e.g. Midnight black" fullWidth
                            value={color} onChange={(e) => setColor(e.target.value)} />
                        </Grid>
                        <Grid item xs={12} sm={6} md={4}>
                          <TextField label="Size" placeholder="e.g. M" fullWidth
                            value={size} onChange={(e) => setSize(e.target.value)} />
                        </Grid>
                        <Grid item xs={12} sm={6} md={4}>
                          <TextField label="Manufacture date" placeholder="YYYY-MM-DD" fullWidth
                            value={manufactureDate} onChange={(e) => setManufactureDate(e.target.value)} />
                        </Grid>
                        <Grid item xs={12} sm={6} md={4}>
                          <TextField label="Material" placeholder="e.g. 99% cotton, 1% elastane" fullWidth
                            value={detailFacts.material} onChange={(e) => setDetailFacts((prev) => ({ ...prev, material: e.target.value }))} />
                        </Grid>
                        <Grid item xs={12} sm={6} md={4}>
                          <TextField label="Fit" placeholder="e.g. Straight leg, mid rise" fullWidth
                            value={detailFacts.fit} onChange={(e) => setDetailFacts((prev) => ({ ...prev, fit: e.target.value }))} />
                        </Grid>
                        <Grid item xs={12} sm={6} md={4}>
                          <TextField label="Durability" placeholder="e.g. Reinforced seams" fullWidth
                            value={detailFacts.durability} onChange={(e) => setDetailFacts((prev) => ({ ...prev, durability: e.target.value }))} />
                        </Grid>
                        <Grid item xs={12} sm={6} md={4}>
                          <TextField label="Traceability note" placeholder="e.g. Every item has its own traceable ID" fullWidth
                            value={detailFacts.traceableIdentity} onChange={(e) => setDetailFacts((prev) => ({ ...prev, traceableIdentity: e.target.value }))} />
                        </Grid>
                      </Grid>
                    </Box>

                    <Accordion disableGutters variant="outlined" sx={{ borderRadius: 2, '&:before': { display: 'none' } }}>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Box>
                          <Typography variant="subtitle1">Advanced: part of another product</Typography>
                          <Typography variant="body2" color="text.secondary">
                            Only needed when this item is a component of a bigger product (for example a set).
                          </Typography>
                        </Box>
                      </AccordionSummary>
                      <AccordionDetails>
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={8}>
                            <TextField
                              select
                              fullWidth
                              label="Belongs to product"
                              value={parentProduct ?? ''}
                              onChange={(e) => setParentProduct(e.target.value || null)}
                              SelectProps={{ displayEmpty: true }}
                              InputLabelProps={{ shrink: true }}
                            >
                              <MenuItem value="">Not part of another product</MenuItem>
                              {products
                                .filter((product) => !disabledProducts.includes(product._id) && product._id !== isEditing)
                                .map((product) => (
                                  <MenuItem key={product._id} value={product._id}>{product.name}</MenuItem>
                                ))}
                            </TextField>
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <TextField
                              fullWidth
                              type="number"
                              label="How many in that product"
                              value={parentProductCount}
                              onChange={(e) => setParentProductCount(e.target.value)}
                              inputProps={{ min: 0 }}
                              disabled={!parentProduct}
                            />
                          </Grid>
                        </Grid>
                      </AccordionDetails>
                    </Accordion>
                    </>
                    )}
                  </Stack>
                )}

                <MediaViewer media={mediaView} onClose={() => setMediaView(null)} />

                {/* Photos & videos (client 2026-12-09): the product's media on
                    their own step, after Basics; no documents here. */}
                {detailTab === 6 && (
                  <Stack spacing={2}>
                    <Box component="section">
                      {/* Add photos / camera on the title's right (client 2026-12-09). */}
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="h6" component="h3" sx={{ mb: 0.5 }} color={showFieldErrors && productImages.length === 0 ? 'error' : undefined}
                        data-required-missing={showFieldErrors && productImages.length === 0 ? 'true' : undefined}>Product photos *</Typography>
                          <Typography variant="body2" color="text.secondary">
                            Add at least one photo. Click a photo to see it full screen; tick its circle to make it the main picture.
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                          {/* One button: this computer or the camera (client 2026-12-09). */}
                          <Button variant="contained" startIcon={<AddPhotoAlternateIcon />} disabled={!!uploadingKeys.photos} onClick={() => setPhotoPick(true)}>
                            {uploadingKeys.photos ? 'Uploading…' : 'Add photos'}
                          </Button>
                          <MediaSourceDialog open={photoPick} onClose={() => setPhotoPick(false)} kind="photo" multiple onFiles={handleAddProductPhotos} onCamera={productCapturePhoto} />
                          {captureStart[0] && (
                            <Button variant="outlined" startIcon={<PhotoCameraIcon />} onClick={productCapturePhoto} disabled={!!uploadingKeys.camera}>
                              {uploadingKeys.camera ? 'Uploading…' : 'Capture photo'}
                            </Button>
                          )}
                          {captureStart[0] && (
                            <Button onClick={() => setCaptureStart([false, captureStart[1], captureStart[2]])}>Close camera</Button>
                          )}
                        </Stack>
                      </Box>
                      {captureStart[0] && (
                        <Box sx={{ mb: 2, borderRadius: 2, overflow: 'hidden', maxWidth: 520 }}>
                          <Webcam audio={false} ref={productWebcamRef} screenshotFormat="image/jpeg" width="100%" />
                        </Box>
                      )}
                      {productImages.length > 0 ? (
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 1.5 }}>
                          {productImages.map((img, idx) => (
                            <Box key={`${img}-${idx}`} sx={{ position: 'relative' }}>
                              {/* A click shows the photo full screen; the circle at the
                                  top left picks the main photo (client 2026-12-11). */}
                              <Box component="img" src={getSizedFileUrl(img, 240)} alt={`Product photo ${idx + 1}`}
                                role="button" tabIndex={0} aria-label={`See photo ${idx + 1} full screen`}
                                onClick={() => setMediaView({ kind: 'image', src: getFileUrl(img), title: `Product photo ${idx + 1}` })}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMediaView({ kind: 'image', src: getFileUrl(img), title: `Product photo ${idx + 1}` }); } }}
                                sx={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: 2, border: '1px solid', borderColor: idx === 0 ? 'primary.main' : 'divider', display: 'block',
                                  cursor: 'zoom-in', transition: 'border-color .15s, box-shadow .15s',
                                  '&:hover, &:focus-visible': { borderColor: 'primary.main', boxShadow: '0 0 0 2px rgba(47,128,200,0.35)', outline: 'none' } }} />
                              <Tooltip title={idx === 0 ? 'Main photo' : 'Make this the main photo'}>
                                <IconButton size="small" aria-label={idx === 0 ? 'Main photo' : `Make photo ${idx + 1} the main photo`} aria-pressed={idx === 0}
                                  onClick={() => makeMainProductPhoto(img, idx)}
                                  sx={{ position: 'absolute', top: 4, left: 4, p: '3px', bgcolor: 'rgba(255,255,255,0.92)', '&:hover': { bgcolor: '#fff' },
                                    color: idx === 0 ? 'primary.main' : '#7a8794', cursor: idx === 0 ? 'default' : 'pointer' }}>
                                  {idx === 0 ? <CheckCircleIcon sx={{ fontSize: 22 }} /> : <RadioButtonUncheckedIcon sx={{ fontSize: 22 }} />}
                                </IconButton>
                              </Tooltip>
                              {idx === 0 && (
                                <Typography variant="caption" sx={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', bottom: 6, bgcolor: 'primary.main', color: '#fff', px: 1, borderRadius: '999px', pointerEvents: 'none' }}>Main</Typography>
                              )}
                              <Box sx={{ position: 'absolute', top: 4, right: 4 }}>
                                <RemoveButton what={`photo ${idx + 1}`} message="It is taken off this product when you save." onRemove={() => removeProductPhoto(img)}
                                  sx={{ bgcolor: 'rgba(255,255,255,0.92)', '&:hover': { bgcolor: '#fff' } }} />
                              </Box>
                            </Box>
                          ))}
                        </Box>
                      ) : (
                        <Typography color={showFieldErrors ? 'error' : 'text.secondary'}>
                          {showFieldErrors ? 'Please add at least one photo.' : 'No photos yet.'}
                        </Typography>
                      )}
                    </Box>

                    <VideoListEditor title="Product videos" hint="Optional. A YouTube link or a video file you upload, shown with the photos in the app." videos={productVideos} onChange={setProductVideos} onSave={isEditing ? () => updateProductHandler({ stay: true }) : undefined} />
                  </Stack>
                )}

                {detailTab === 1 && (
                  <Stack spacing={2}>
                    <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Materials</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        What the product is made of. The percentages should add up to 100%. Tick “Required for verification” for a
                        material that must be backed by a certificate, then choose which certificate (added below) covers it.
                      </Typography>
                      <Stack spacing={1.5}>
                        {materialSize.materials.map((row, i) => (
                          // One line on every screen (client 2026-12-09).
                          <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'nowrap' }}>
                            <TextField label={`Material ${i + 1}`} placeholder="e.g. Cotton" sx={{ flex: '1.4 1 0', minWidth: 0 }} value={row.material}
                              onChange={(e) => {
                                const next = [...materialSize.materials];
                                next[i] = { ...next[i], material: e.target.value };
                                setMaterialSize((prev) => ({ ...prev, materials: next }));
                              }} />
                            <TextField label="%" type="number" sx={{ width: 76, flex: 'none' }} value={row.percent}
                              onChange={(e) => {
                                const next = [...materialSize.materials];
                                next[i] = { ...next[i], percent: Number(e.target.value) || 0 };
                                setMaterialSize((prev) => ({ ...prev, materials: next }));
                              }} />
                            <TextField label="From" placeholder="e.g. Italy" sx={{ flex: '1.1 1 0', minWidth: 0 }} value={row.origin || ''}
                              onChange={(e) => {
                                const next = [...materialSize.materials];
                                next[i] = { ...next[i], origin: e.target.value };
                                setMaterialSize((prev) => ({ ...prev, materials: next }));
                              }} />
                            <TextField select label="Certificate" sx={{ flex: '1 1 0', minWidth: 0 }}
                              value={certifications.some((c) => c.title && c.title === row.certificate) ? row.certificate : ''}
                              SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }}
                              onChange={(e) => {
                                const next = [...materialSize.materials];
                                next[i] = { ...next[i], certificate: e.target.value };
                                setMaterialSize((prev) => ({ ...prev, materials: next }));
                              }}>
                              <MenuItem value="">None</MenuItem>
                              {certifications.filter((c) => c.title).map((c, ci) => (
                                <MenuItem key={ci} value={c.title}>{c.title}</MenuItem>
                              ))}
                            </TextField>
                            <FormControlLabel
                              sx={{ mr: 0, ml: 0, flex: 'none', '& .MuiFormControlLabel-label': { fontSize: 14, whiteSpace: 'nowrap' } }}
                              title="Required for verification: a certificate must cover this material"
                              label="Required"
                              control={(
                                <Checkbox
                                  checked={!!row.required}
                                  onChange={(e) => {
                                    const next = [...materialSize.materials];
                                    next[i] = { ...next[i], required: e.target.checked };
                                    setMaterialSize((prev) => ({ ...prev, materials: next }));
                                  }}
                                />
                              )}
                            />
                            <RemoveButton what={`material ${i + 1}`} size="medium" iconSize={22} sx={{ flex: 'none', p: 0.75 }}
                              onRemove={() => setMaterialSize((prev) => ({ ...prev, materials: prev.materials.filter((_, x) => x !== i) }))} />
                          </Box>
                        ))}
                      </Stack>
                      {materialSize.materials.length > 0 && (() => {
                        const total = materialSize.materials.reduce((sum, m) => sum + (Number(m.percent) || 0), 0);
                        return (
                          <Typography variant="body2" sx={{ mt: 1, color: total === 100 ? 'success.main' : 'warning.main' }}>
                            Total: {total}%{total === 100 ? '' : ' (should be 100%)'}
                          </Typography>
                        );
                      })()}
                      <Button startIcon={<AddIcon />} sx={{ mt: 1 }}
                        onClick={() => setMaterialSize((prev) => ({ ...prev, materials: [...prev.materials, { material: '', percent: 0 }] }))}>
                        Add a material
                      </Button>
                    </Box>

                    {/* No Size details here (client 2026-12-09). */}
                    {false && <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Size details</Typography>
                      <TextField
                        label="Size details"
                        placeholder="e.g. IT 40 (EU 36), length 102 cm"
                        fullWidth
                        value={materialSize.size}
                        onChange={(e) => setMaterialSize((prev) => ({ ...prev, size: e.target.value }))}
                        helperText="Longer size information for the app’s Materials page. The short size (e.g. M) is on step 1."
                      />
                    </Box>}

                    <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Certifications</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        For example GOTS or OEKO-TEX, with a short explanation. Add who issued it, its expiry date and the
                        certificate file so consumers can check it — you are warned here before it runs out.
                      </Typography>
                      <Stack spacing={1.5}>
                        {certifications.map((c, i) => (
                          // Two lines (client 2026-12-09): long fields wider, short ones
                          // narrower, Remove at the right of the second line.
                          <Box key={i} sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: '24px' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                            <Button variant="outlined" component="label" sx={{ flex: 'none' }} disabled={!!uploadingKeys[`certIcon${i}`]}>
                              {uploadingKeys[`certIcon${i}`] ? 'Uploading…' : c.icon ? 'Icon ✓' : 'Add icon'}
                              <input type="file" accept="image/*" hidden onChange={(e) => uploadRowIcon(e, (url) => {
                                setCertifications((prev) => { const next = [...prev]; next[i] = { ...next[i], icon: url }; return next; });
                              }, `certIcon${i}`)} />
                            </Button>
                            <TextField label="Name" sx={{ flex: '1 1 0', minWidth: 0 }} value={c.title || ''}
                              onChange={(e) => { const next = [...certifications]; next[i] = { ...next[i], title: e.target.value }; setCertifications(next); }} />
                            <TextField label="What it means" sx={{ flex: '2.4 1 0', minWidth: 0 }} value={c.content || ''}
                              onChange={(e) => { const next = [...certifications]; next[i] = { ...next[i], content: e.target.value }; setCertifications(next); }} />
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                            <TextField label="Issued by" placeholder="e.g. Control Union" sx={{ flex: '1 1 0', minWidth: 0 }} value={c.issuer || ''}
                              onChange={(e) => { const next = [...certifications]; next[i] = { ...next[i], issuer: e.target.value }; setCertifications(next); }} />
                            <TextField label="Number" sx={{ flex: '0.8 1 0', minWidth: 0 }} value={c.number || ''}
                              onChange={(e) => { const next = [...certifications]; next[i] = { ...next[i], number: e.target.value }; setCertifications(next); }} />
                            <TextField label="Valid until" type="date" sx={{ width: 165, flex: 'none' }} value={c.validUntil || ''}
                              InputLabelProps={{ shrink: true }}
                              onChange={(e) => { const next = [...certifications]; next[i] = { ...next[i], validUntil: e.target.value }; setCertifications(next); }} />
                            {/* "Add file" either way (client 2026-12-10); a tick and the
                                file's name when one is attached. */}
                            <Button variant="outlined" component="label" sx={{ flex: 'none' }} disabled={!!uploadingKeys[`certFile${i}`]}
                              startIcon={c.fileUrl && !uploadingKeys[`certFile${i}`] ? <CheckCircleOutlineIcon /> : undefined} title={c.fileUrl ? `Attached: ${String(c.fileUrl).split('/').pop()}. Choose another file to replace it.` : undefined}>
                              {uploadingKeys[`certFile${i}`] ? 'Uploading…' : 'Add file'}
                              <input type="file" accept=".pdf,application/pdf,image/*" hidden onChange={(e) => uploadRowIcon(e, (url) => {
                                setCertifications((prev) => { const next = [...prev]; next[i] = { ...next[i], fileUrl: url }; return next; });
                              }, `certFile${i}`)} />
                            </Button>
                            <RemoveButton what={`certification ${i + 1}`} size="medium" iconSize={22} sx={{ flex: 'none' }}
                              onRemove={() => setCertifications(certifications.filter((_, x) => x !== i))} />
                            </Box>
                          </Box>
                        ))}
                      </Stack>
                      <Button startIcon={<AddIcon />} sx={{ mt: 1 }}
                        onClick={() => setCertifications((prev) => [...prev, { icon: '', title: '', content: '', issuer: '', number: '', validUntil: '', fileUrl: '' }])}>
                        Add a certification
                      </Button>
                    </Box>

                    <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Documents</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Your own papers for this product, shown with the certificates on the app's “Documents and certificates”
                        page — for example the care guide, product safety information or a test report. Each needs a name and a file.
                      </Typography>
                      <Stack spacing={1.5}>
                        {productDocuments.map((d, i) => {
                          const setDoc = (patch) => setProductDocuments((prev) => { const next = [...prev]; next[i] = { ...next[i], ...patch }; return next; });
                          const missingFile = !!(d.title || '').trim() && !d.fileUrl;
                          return (
                            <Box key={i} sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, p: 1.5, border: '1px solid', borderColor: missingFile ? 'warning.main' : 'divider', borderRadius: '24px' }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                              <TextField select label="Type" sx={{ width: 210, flex: 'none' }} value={d.kind || 'other'} onChange={(e) => setDoc({ kind: e.target.value })}>
                                {DOCUMENT_KINDS.map((k) => <MenuItem key={k.value} value={k.value}>{k.label}</MenuItem>)}
                              </TextField>
                              <TextField required label="Name" placeholder="e.g. Care and repair guide" sx={{ flex: '1 1 0', minWidth: 0 }} value={d.title || ''}
                                onChange={(e) => setDoc({ title: e.target.value })} />
                              </Box>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                              <TextField label="Issued by" placeholder="e.g. your company" sx={{ flex: '1 1 0', minWidth: 0 }} value={d.issuer || ''}
                                onChange={(e) => setDoc({ issuer: e.target.value })} />
                              <TextField label="Date" type="date" sx={{ width: 165, flex: 'none' }} value={d.date || ''} InputLabelProps={{ shrink: true }}
                                onChange={(e) => setDoc({ date: e.target.value })} />
                              <TextField label="Short note (optional)" placeholder="e.g. Washing, drying and storage" sx={{ flex: '2 1 0', minWidth: 0 }} value={d.note || ''}
                                onChange={(e) => setDoc({ note: e.target.value })} />
                              <Button variant="outlined" component="label" sx={{ flex: 'none' }} color={missingFile ? 'warning' : 'primary'} disabled={!!uploadingKeys[`docFile${i}`]}
                                startIcon={d.fileUrl && !uploadingKeys[`docFile${i}`] ? <CheckCircleOutlineIcon /> : undefined} title={d.fileUrl ? `Attached: ${String(d.fileUrl).split('/').pop()}. Choose another file to replace it.` : undefined}>
                                {uploadingKeys[`docFile${i}`] ? 'Uploading…' : 'Add file'}
                                <input type="file" accept=".pdf,application/pdf,image/*" hidden onChange={(e) => uploadRowIcon(e, (url) => setDoc({ fileUrl: url }), `docFile${i}`)} />
                              </Button>
                              <RemoveButton what={`document ${i + 1}`} size="medium" iconSize={22} sx={{ flex: 'none' }}
                                onRemove={() => setProductDocuments((prev) => prev.filter((_, x) => x !== i))} />
                              </Box>
                              {missingFile && <Typography variant="body2" color="warning.main">Add the file — consumers only see documents they can open.</Typography>}
                            </Box>
                          );
                        })}
                      </Stack>
                      <Button startIcon={<AddIcon />} sx={{ mt: 1 }}
                        onClick={() => setProductDocuments((prev) => [...prev, { title: '', kind: 'care-guide', issuer: brandInfo?.name || '', date: '', fileUrl: '', note: '' }])}>
                        Add a document
                      </Button>
                    </Box>
                    <VideoListEditor
                      title="Videos"
                      hint="Optional. A YouTube link or a video file you upload, shown on the app's Materials tab."
                      videos={tabVideos.materials}
                      onChange={setTabVideoList('materials')}
                      onSave={isEditing ? () => updateProductHandler({ stay: true }) : undefined}
                    />
                  </Stack>
                )}

                {detailTab === 2 && (
                  <Stack spacing={2}>
                    <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Care symbols</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Click every symbol that applies. Click again to remove it.</Typography>
                      <CareSymbols
                        selectedIds={maintenance.iconIds}
                        onToggle={(id) => {
                          const next = maintenance.iconIds.includes(id)
                            ? maintenance.iconIds.filter((x) => x !== id)
                            : [...maintenance.iconIds, id];
                          setMaintenance((prev) => ({ ...prev, iconIds: next }));
                        }}
                        size={56}
                      />
                    </Box>
                    <TextField
                      label="Care instructions"
                      fullWidth
                      multiline
                      minRows={2}
                      value={maintenance.description}
                      onChange={(e) => setMaintenance((prev) => ({ ...prev, description: e.target.value }))}
                    />
                    <TextField
                      label="Care tips (one per line)"
                      fullWidth
                      multiline
                      minRows={3}
                      value={(maintenance.tips || []).join('\n')}
                      onChange={(e) => setMaintenance((prev) => ({ ...prev, tips: e.target.value.split('\n').map((t) => t.trim()).filter(Boolean) }))}
                      helperText="Shown on the app’s Care page. If left empty, tips are created from the symbols above."
                    />
                    <VideoListEditor
                      title="Videos"
                      hint="Optional. A YouTube link or a video file you upload, shown on the app's Care tab."
                      videos={tabVideos.care}
                      onChange={setTabVideoList('care')}
                      onSave={isEditing ? () => updateProductHandler({ stay: true }) : undefined}
                    />
                  </Stack>
                )}

                {detailTab === 3 && (
                  <Stack spacing={2}>
                    {/* One tab per service in the top tab style (client
                        2026-12-09), each with its own videos. */}
                    <Box>
                      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Second life services</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                        What a consumer can do with this product after buying it. Switch on only what you really offer.
                      </Typography>
                      <Tabs value={lifeTab} onChange={(e, v) => setLifeTab(v)} aria-label="Second life service">
                        {SECOND_LIFE_TABS.map(([k, label]) => <Tab key={k} value={k} label={label} />)}
                      </Tabs>
                    </Box>
                    <CircularityEditor value={circularity} onChange={changeCircularity} only={lifeTab} />

                    <VideoListEditor
                      title="Videos"
                      hint={`Optional. A YouTube link or a video file you upload, shown on the app's ${(SECOND_LIFE_TABS.find(([k]) => k === lifeTab) || [])[1] || ''} page.`}
                      videos={tabVideos[lifeTab] || []}
                      onChange={setTabVideoList(lifeTab)}
                      onSave={isEditing ? () => updateProductHandler({ stay: true }) : undefined}
                    />
                  </Stack>
                )}

                {detailTab === 4 && (
                  <Stack spacing={2}>
                    <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 1.25 }}>Where it was made</Typography>
                      {/* Fields only as wide as they need (client 2026-12-09). */}
                      <Box sx={{ display: 'flex', gap: 1.5 }}>
                        <TextField label="Made in (place of manufacture)" placeholder="e.g. Paris, France" sx={{ flex: '1 1 0', minWidth: 0 }} value={traceabilityEsg.madeIn}
                          onChange={(e) => setTraceabilityEsg((prev) => ({ ...prev, madeIn: e.target.value }))} />
                        <TextField label="Country of origin" placeholder="e.g. France" sx={{ flex: '0.8 1 0', minWidth: 0 }} value={traceabilityEsg.originCountry}
                          onChange={(e) => setTraceabilityEsg((prev) => ({ ...prev, originCountry: e.target.value }))} />
                      </Box>
                    </Box>

                    <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Material suppliers</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>Which company supplied each material, and from which country.</Typography>
                      <Stack spacing={1.5}>
                        {traceabilityEsg.materialOrigins.map((row, i) => (
                          <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'nowrap' }}>
                            <TextField label="Material" sx={{ flex: '1 1 0', minWidth: 0 }} value={row.material}
                              onChange={(e) => {
                                const next = [...traceabilityEsg.materialOrigins];
                                next[i] = { ...next[i], material: e.target.value };
                                setTraceabilityEsg((prev) => ({ ...prev, materialOrigins: next }));
                              }} />
                            <TextField label="Supplier company" sx={{ flex: '1.3 1 0', minWidth: 0 }} value={row.companyName}
                              onChange={(e) => {
                                const next = [...traceabilityEsg.materialOrigins];
                                next[i] = { ...next[i], companyName: e.target.value };
                                setTraceabilityEsg((prev) => ({ ...prev, materialOrigins: next }));
                              }} />
                            <TextField label="Country" sx={{ flex: '1 1 0', minWidth: 0 }} value={row.country || ''}
                              onChange={(e) => {
                                const next = [...traceabilityEsg.materialOrigins];
                                next[i] = { ...next[i], country: e.target.value };
                                setTraceabilityEsg((prev) => ({ ...prev, materialOrigins: next }));
                              }} />
                            <Button variant="outlined" component="label" sx={{ flex: 'none' }} disabled={!!uploadingKeys[`supplierIcon${i}`]}>
                              {uploadingKeys[`supplierIcon${i}`] ? 'Uploading…' : row.icon ? 'Icon ✓' : 'Add icon'}
                              <input type="file" accept="image/*" hidden onChange={(e) => uploadRowIcon(e, (url) => {
                                setTraceabilityEsg((prev) => {
                                  const next = [...prev.materialOrigins]; next[i] = { ...next[i], icon: url };
                                  return { ...prev, materialOrigins: next };
                                });
                              }, `supplierIcon${i}`)} />
                            </Button>
                            <RemoveButton what={`supplier ${i + 1}`} size="medium" iconSize={22} sx={{ flex: 'none' }}
                              onRemove={() => setTraceabilityEsg((prev) => ({ ...prev, materialOrigins: prev.materialOrigins.filter((_, x) => x !== i) }))} />
                          </Box>
                        ))}
                      </Stack>
                      <Button startIcon={<AddIcon />} sx={{ mt: 0.75 }}
                        onClick={() => setTraceabilityEsg((prev) => ({ ...prev, materialOrigins: [...prev.materialOrigins, { material: '', companyName: '' }] }))}>
                        Add a supplier
                      </Button>
                    </Box>

                    <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 1.25 }}>Shipping and emissions</Typography>
                      <Stack spacing={1.5}>
                        <Box sx={{ display: 'flex', gap: 1.5 }}>
                          <TextField label="Shipped from" placeholder="e.g. Florence" sx={{ flex: '1 1 0', minWidth: 0 }} value={traceabilityEsg.route.origin}
                            onChange={(e) => setTraceabilityEsg((prev) => ({ ...prev, route: { ...prev.route, origin: e.target.value } }))} />
                          <TextField label="Shipped to" placeholder="e.g. Frankfurt" sx={{ flex: '1 1 0', minWidth: 0 }} value={traceabilityEsg.route.destination}
                            onChange={(e) => setTraceabilityEsg((prev) => ({ ...prev, route: { ...prev.route, destination: e.target.value } }))} />
                          <TextField label="Transport" placeholder="e.g. Road" sx={{ flex: '0.6 1 0', minWidth: 0 }} value={traceabilityEsg.route.mode}
                            onChange={(e) => setTraceabilityEsg((prev) => ({ ...prev, route: { ...prev.route, mode: e.target.value } }))} />
                          <TextField label="Distance" placeholder="e.g. 690 km" sx={{ flex: '0.6 1 0', minWidth: 0 }} value={traceabilityEsg.distance}
                            onChange={(e) => setTraceabilityEsg((prev) => ({ ...prev, distance: e.target.value }))} />
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1.5 }}>
                          <TextField label="Shipping summary" placeholder="e.g. Italy to Germany by road" sx={{ flex: '1.6 1 0', minWidth: 0 }} value={traceabilityEsg.shippingLog}
                            onChange={(e) => setTraceabilityEsg((prev) => ({ ...prev, shippingLog: e.target.value }))} />
                          <TextField label="CO₂ production" placeholder="e.g. 25 kg" sx={{ flex: '0.7 1 0', minWidth: 0 }} value={traceabilityEsg.co2Production}
                            onChange={(e) => setTraceabilityEsg((prev) => ({ ...prev, co2Production: e.target.value }))} />
                          <TextField label="CO₂ transport" placeholder="e.g. 200 kg" sx={{ flex: '0.7 1 0', minWidth: 0 }} value={traceabilityEsg.co2Transportation}
                            onChange={(e) => setTraceabilityEsg((prev) => ({ ...prev, co2Transportation: e.target.value }))} />
                          <TextField label="Route CO₂" placeholder="e.g. 18.6 kg CO₂e" sx={{ flex: '0.7 1 0', minWidth: 0 }} value={traceabilityEsg.route.emissions}
                            onChange={(e) => setTraceabilityEsg((prev) => ({ ...prev, route: { ...prev.route, emissions: e.target.value } }))} />
                        </Box>
                      </Stack>
                    </Box>
                    <VideoListEditor
                      title="Videos"
                      hint="Optional. A YouTube link or a video file you upload, shown on the app's Traceability tab."
                      videos={tabVideos.traceability}
                      onChange={setTabVideoList('traceability')}
                      onSave={isEditing ? () => updateProductHandler({ stay: true }) : undefined}
                    />
                  </Stack>
                )}

                {detailTab === 5 && (
                  <Stack spacing={2}>
                  <Box component="section">
                    <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Warranty</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Shown on the app’s product page. The end date is counted from the day the product is added.
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <TextField label="Warranty status" placeholder="e.g. Active" fullWidth value={warrantyStatus}
                          onChange={(e) => setWarrantyStatus(e.target.value)} />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField label="Valid for" type="number" fullWidth value={warrantyValidYears}
                          InputProps={{ endAdornment: <InputAdornment position="end">years</InputAdornment> }}
                          inputProps={{ min: 0 }}
                          onChange={(e) => setWarrantyValidYears(Number(e.target.value) || 0)} />
                      </Grid>
                    </Grid>
                  </Box>
                    {/* Sustainability impact here since 2026-12-09 (client). */}
                    <Box component="section">
                      <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>Sustainability impact</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Figures such as “12.4 kg CO₂e avoided”, each with a short explanation.</Typography>
                      <Stack spacing={1.5}>
                        {(sustainabilityImpact.items || []).map((it, i) => (
                          <Box key={i} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, flexWrap: 'wrap' }}>
                            <Button variant="outlined" component="label" sx={{ mt: 0.5 }} disabled={!!uploadingKeys[`impactIcon${i}`]}>
                              {uploadingKeys[`impactIcon${i}`] ? 'Uploading…' : it.icon ? 'Icon added ✓' : 'Add icon'}
                              <input type="file" accept="image/*" hidden onChange={(e) => uploadRowIcon(e, (url) => {
                                setSustainabilityImpact((prev) => {
                                  const next = [...prev.items]; next[i] = { ...next[i], icon: url };
                                  return { ...prev, items: next };
                                });
                              }, `impactIcon${i}`)} />
                            </Button>
                            <TextField label="Value" placeholder="e.g. 12.4 kg" sx={{ width: 150 }} value={it.value || ''}
                              onChange={(e) => { const next = [...sustainabilityImpact.items]; next[i] = { ...next[i], value: e.target.value }; setSustainabilityImpact((prev) => ({ ...prev, items: next })); }} />
                            <TextField label="Label" placeholder="e.g. CO₂e avoided" sx={{ flex: '1 1 160px' }} value={it.label || ''}
                              onChange={(e) => { const next = [...sustainabilityImpact.items]; next[i] = { ...next[i], label: e.target.value }; setSustainabilityImpact((prev) => ({ ...prev, items: next })); }} />
                            <TextField label="Explanation" sx={{ flex: '2 1 220px' }} value={it.description || ''}
                              onChange={(e) => { const next = [...sustainabilityImpact.items]; next[i] = { ...next[i], description: e.target.value }; setSustainabilityImpact((prev) => ({ ...prev, items: next })); }} />
                            <RemoveButton what={`impact figure ${i + 1}`} size="medium" iconSize={22} sx={{ mt: 0.5 }}
                              onRemove={() => setSustainabilityImpact((prev) => ({ ...prev, items: prev.items.filter((_, x) => x !== i) }))} />
                          </Box>
                        ))}
                      </Stack>
                      <Button startIcon={<AddIcon />} sx={{ mt: 1 }}
                        onClick={() => setSustainabilityImpact((prev) => ({ ...prev, items: [...(prev.items || []), { icon: '', value: '', label: '', description: '' }] }))}>
                        Add an impact figure
                      </Button>
                    </Box>

                    <Accordion disableGutters variant="outlined" sx={{ borderRadius: 2, '&:before': { display: 'none' } }}>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Box>
                          <Typography variant="subtitle1">Basic impact figures</Typography>
                          <Typography variant="body2" color="text.secondary">Shown only when no impact figures are added above.</Typography>
                        </Box>
                      </AccordionSummary>
                      <AccordionDetails>
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={4}>
                            <TextField label="CO₂ avoided" fullWidth value={sustainabilityImpact.co2Avoided}
                              onChange={(e) => setSustainabilityImpact((prev) => ({ ...prev, co2Avoided: e.target.value }))} />
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <TextField label="Water saved" fullWidth value={sustainabilityImpact.waterSaved}
                              onChange={(e) => setSustainabilityImpact((prev) => ({ ...prev, waterSaved: e.target.value }))} />
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <TextField label="Energy saved" fullWidth value={sustainabilityImpact.energySaved}
                              onChange={(e) => setSustainabilityImpact((prev) => ({ ...prev, energySaved: e.target.value }))} />
                          </Grid>
                        </Grid>
                      </AccordionDetails>
                    </Accordion>
                    <VideoListEditor
                      title="Videos"
                      hint="Optional. A YouTube link or a video file you upload, shown on the app's Compliance tab."
                      videos={tabVideos.warranty}
                      onChange={setTabVideoList('warranty')}
                    />
                  </Stack>
                )}
                </>
                )}
              </Box>
            </DialogContent>
            </Box>
            {/* Pinned footer: what's still needed, step navigation, save. */}
            {productPanelMode !== 'print' && (() => {
              const missing = missingProductFields();
              const inData = productPanelMode === 'edit';
              const addLabel = isEditing ? 'Save changes' : 'Add product';
              const lastStep = STEP_ORDER[STEP_ORDER.length - 1];
              return (
                <DialogActions sx={{ flexDirection: 'column', alignItems: 'stretch', px: 3, py: 2, gap: 1.25, borderTop: 1, borderColor: 'divider' }}>
                  {/* Small laptops: only after a save was tried (client 2026-12-06). */}
                  {missing.length > 0 && (!compactBar || showFieldErrors) && (
                    <Alert severity={showFieldErrors ? 'warning' : 'info'} sx={{ py: 0.25 }}>
                      Still needed before you can save: {missing.join(', ')}.
                      {(detailTab !== 0 || !inData) && ' They are in Basics and Media.'}
                    </Alert>
                  )}
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                    {quickAdd && <Button onClick={() => setQuickAdd(false)}>Add more details now</Button>}
                    <Box sx={{ flexGrow: 1 }} />
                    {/* Back (plain) and Next (gradient) left of Save, on every
                        part but the first (client 2026-12-09). */}
                    {!quickAdd && (() => {
                      // Readiness is not a tab (client 2026-12-09); from it, Next goes to Basics.
                      const order = [...(productPanelMode === 'readiness' ? ['ready'] : []), ...STEP_ORDER.map((id) => `s${id}`), 'design'];
                      const at = productPanelMode === 'experience' ? 'design' : productPanelMode === 'readiness' ? 'ready' : `s${detailTab}`;
                      const i = order.indexOf(at);
                      const goTo = (key) => (key === 'design' ? goMode('experience') : key === 'ready' ? goMode('readiness') : goStep(Number(key.slice(1))));
                      const labelOf = (key) => (key === 'design' ? DESIGN_TAB_LABEL : key === 'ready' ? 'Readiness' : PRODUCT_FORM_STEPS[Number(key.slice(1))]);
                      return (
                        <>
                          {i > 0 && (
                            <Button variant="outlined" onClick={() => goTo(order[i - 1])}>Back</Button>
                          )}
                          {i >= 0 && i < order.length - 1 && (
                            <Button
                              variant="contained"
                              onClick={() => {
                                // All required fields are on step 1: check them before leaving it.
                                if (at === 's0' && !validateRequiredProductFields()) return;
                                goTo(order[i + 1]);
                              }}
                            >
                              Next: {labelOf(order[i + 1])}
                            </Button>
                          )}
                        </>
                      );
                    })()}
                    <Button
                      variant="contained"
                      onClick={() => (isEditing ? updateProductHandler : addProductHandler)()}
                      disabled={savingProduct}
                      startIcon={savingProduct ? <CircularProgress size={16} sx={{ color: '#fff' }} /> : undefined}
                    >
                      {savingProduct ? 'Saving…' : addLabel}
                    </Button>
                  </Box>
                </DialogActions>
              );
            })()}
            </Box>
            {(productPanelMode === 'edit' || productPanelMode === 'experience' || productPanelMode === 'readiness') && !quickAdd && wideEditor && (
              <Box component="aside" aria-label="What consumers see" sx={{ flex: compactBar ? '0 0 300px' : '0 0 360px', borderLeft: 1, borderColor: 'divider', p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, overflowY: 'auto', bgcolor: '#f8fafc' }}>
                <Suspense fallback={<Box sx={{ height: 620, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CircularProgress size={28} /></Box>}>
                  <AppDraftPhone product={{ ...formProduct, price: Number(price) || 0, currency, ...(formBrand ? { dppTheme: normalizeDppTheme(designDraft || formBrand.dppTheme) } : {}) }} width={Math.max(190, Math.min(compactBar ? 250 : 300, Math.floor((winH - 272) / 2.08)))} />
                </Suspense>
              </Box>
            )}
            </Box>
          </Dialog>
        </Box>
        </Box>
      </Box>

      {/* No products yet on a page that starts with choosing one. */}
      <MessageDialog
        open={!!noProductsFor && activePage === noProductsFor}
        onClose={() => setNoProductsFor(null)}
        icon={Inventory2OutlinedIcon}
        title="Add a product first"
        message={`There are no products yet. Please add your first product, then you can use ${noProductsFor ? navLabelOf(noProductsFor) : 'this page'}.`}
        actions={[
          { label: 'Add product', primary: true, onClick: () => { setNoProductsFor(null); autoNewProductRef.current = false; setActivePage('products'); } },
          { label: 'Not now', onClick: () => setNoProductsFor(null) },
        ]}
      />

      {/* "What next?" — right after a product is added; the standard
          message popup (client 2026-12-10). */}
      <MessageDialog
        open={!!addedProduct}
        onClose={() => setAddedProduct(null)}
        icon={CheckCircleOutlineIcon}
        title={`“${addedProduct?.name || ''}” has been added`}
        message="What would you like to do next?"
        actions={[
          {
            label: 'Create its codes',
            primary: true,
            onClick: () => {
              const prod = addedProduct;
              setAddedProduct(null);
              keepGenerateSelectionRef.current = true;
              selectGenerateCodeProduct(prod);
              setPickingCodeProduct(false);
              go('generateCode');
            },
          },
          {
            label: 'Add more details',
            onClick: () => {
              const prod = addedProduct;
              setAddedProduct(null);
              setProductPanelMode('edit');
              setPreviousPage('products');
              editProductHandler(prod);
            },
          },
          { label: 'Done for now', onClick: () => setAddedProduct(null) },
        ]}
      />

      {/* Manage Categories — opened from the Products page (super admin: full
          management) or from the product form's Manage button (add new
          categories; full management for the super admin). */}
      {canEditProducts && (
        <ManageCategoriesDialog
          open={!!openManageCategories}
          onClose={() => setOpenManageCategories(false)}
          token={token}
          canManageAll={isAdmin}
          onSaved={(res) => {
            loadItemCategoryOptions();
            // Products of removed categories were moved to "Others".
            if (res?.movedProducts) loadProductsForCurrentCompany();
            // Opened from the product form: select the category just added.
            if (openManageCategories === 'form' && res?.addedKeys?.length) {
              setItemCategory(res.addedKeys[res.addedKeys.length - 1]);
            }
          }}
        />
      )}
      {canEditProducts && (
        <ProductImportDialog
          open={openProductImport}
          onClose={() => setOpenProductImport(false)}
          token={token}
          categoryOptions={itemCategoryOptions}
          onImported={loadProductsForCurrentCompany}
        />
      )}
      {selectedProduct && openPrintModal && (
        <Suspense fallback={<Backdrop open sx={{ zIndex: (theme) => theme.zIndex.modal }}><CircularProgress sx={{ color: '#fff' }} /></Backdrop>}>
          <PrintModal
            open={openPrintModal}
            setOpen={setOpenPrintModal}
            totalAmount={totalAmount}
            product={selectedProduct}
            setProduct={setSelectedProduct}
          />
        </Suspense>
      )}
      {openOwnerDialog && ownerInfo && (
        <Dialog open={openOwnerDialog} onClose={() => setOpenOwnerDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            Owner
            <IconButton onClick={() => setOpenOwnerDialog(false)} color="inherit" aria-label="Close"><CloseIcon /></IconButton>
          </DialogTitle>
          <DialogContent dividers>
            <Typography><span>Name:</span> {ownerInfo.name}</Typography>
            {ownerInfo.email && <Typography><span>Email:</span> {ownerInfo.email}</Typography>}
            {ownerInfo.location && <Typography><span>Location:</span> {ownerInfo.location}</Typography>}
            {ownerInfo.company_name && <Typography><span>Company name:</span> {ownerInfo.company_name}</Typography>}
            {ownerInfo.company_detail && (
              <Typography sx={{ mt: 1 }}><span>About the company:</span> {ownerInfo.company_detail}</Typography>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenOwnerDialog(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      )}
      <ProductHistoryDialog
        open={openProductHistory}
        onClose={() => setOpenProductHistory(false)}
        product={historyProduct}
      />
      <ProductTransferDialog
        open={openTransferDialog}
        onClose={() => setOpenTransferDialog(false)}
        product={transferProduct}
        actor={company ? { kind: 'Company', id: company._id } : null}
        onTransferred={(msg) => {
          notifySuccess(msg);
          loadProductsForCurrentCompany();
        }}
      />
      {/* Also kept (hidden) while Products shows a product, so its phone has
          loaded before Preview product is pressed (client 2026-12-09: slow). */}
      {company && (openPreviewModal || (activePage === 'products' && selectedProduct)) && (
        <Suspense fallback={openPreviewModal ? <Backdrop open sx={{ zIndex: (theme) => theme.zIndex.modal }}><CircularProgress sx={{ color: '#fff' }} /></Backdrop> : null}>
        <ProductPreviewDialog
          theme={activePage === 'newProduct'
            ? (designDraft || formBrand?.dppTheme)
            : brands.find((b) => String(b.company_id) === String(selectedProduct?.company_id?._id || selectedProduct?.company_id || ''))?.dppTheme}
          onEdit={activePage === 'products' && selectedProduct && canEditProducts ? () => {
            const index = products.findIndex((p) => p._id === selectedProduct._id);
            if (index >= 0) {
              setProductPanelMode('edit');
              setPreviousPage('products');
              editProductHandler(index);
            }
          } : undefined}
          open={openPreviewModal}
          setOpen={setOpenPreviewModal}
          productInfo={
            // If selectedProduct exists and we're viewing from products page, use it
            // Otherwise use form data
            activePage === 'productView' && shopperView
              ? shopperView.product
              : selectedProduct && activePage === 'products'
              ? selectedProduct
              : {
                  name: productName,
                  model: productModel,
                  price: Number(price) || 0,
                  currency,
                  detail: productDetail,
                  aboutProduct,
      productType, color, size, manufactureDate, warrantyStatus, warrantyValidYears,
      itemCategory, skuStyleNumber: skuStyleNumber.trim(),
                  detailFacts,
                  brandInfo,
                  company_id: formCompanyId || company._id,
                  images: productImages,
                  files: productFiles,
                  videos: productVideos,
                  materialSize,
                  maintenance,
                  disposal,
                  traceabilityEsg,
                  certifications,
                  documents: productDocuments,
                  sustainabilityImpact,
                  warrantyAndGuarantee: {
                    images: wgImages,
                    files: wgFiles,
                    videos: wgVideos,
                    warranty: {
                      period: warrantyPeriod,
                      unit: warrantyUnit,
                      notime: noWarranty,
                      lifetime: lifetimeWarranty,
                    },
                    guarantee: {
                      period: guaranteePeriod,
                      unit: guaranteeUnit,
                      notime: noGuarantee,
                      lifetime: lifetimeGuarantee,
                    },
                  },
                  manualsAndCerts: {
                    images: mcImages,
                    files: mcFiles,
                    videos: mcVideos,
                    ...manualsAndCerts,
                  },
                }
          }
        />
        </Suspense>
      )}
    </Box>
  );
};

const Page = () => {
  return (
    <AuthProvider>
      <InnerPage />
    </AuthProvider>
  );
};

// The app's Documents and certificates page: the kinds of papers a brand
// adds for a product. Only documents with a name and a file are saved.
// Each kind shows on the app's passport tab about it (app ProductDetailScreen).
const DOCUMENT_KINDS = [
  { value: 'care-guide', label: 'Care and repair guide (app: Lifecycle)' },
  { value: 'safety', label: 'Product safety information (app: Impact)' },
  { value: 'composition', label: 'Fibre composition statement (app: Materials)' },
  { value: 'conformity', label: 'Declaration of conformity (app: Impact)' },
  { value: 'test-report', label: 'Test report (app: Impact)' },
  { value: 'warranty', label: 'Warranty (app: Lifecycle)' },
  { value: 'recycling', label: 'Recycling and take-back (app: Lifecycle)' },
  { value: 'other', label: 'Other (app: Impact)' },
];
const cleanDocuments = (list) => (Array.isArray(list) ? list : [])
  .map((d) => ({ title: String(d?.title || '').trim(), kind: d?.kind || 'other', issuer: String(d?.issuer || '').trim(), date: d?.date || '', fileUrl: d?.fileUrl || '', note: String(d?.note || '').trim() }))
  .filter((d) => d.title && d.fileUrl);

export default Page;

