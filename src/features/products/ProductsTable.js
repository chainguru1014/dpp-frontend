import { createPortal } from 'react-dom';
import React, { useEffect, useMemo, useState } from 'react';
import { Box, ButtonBase, Link, Typography } from '@mui/material';
import { ShowMore, ShowMoreButton } from '../../components/TopPager';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import StorefrontIcon from '@mui/icons-material/Storefront';
import EmptyState from '../../components/EmptyState';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { getSizedFileUrl } from '../../helper';
import Loader from '../../components/Loader';
import useSaveCounts from './useSaveCounts';
import FavoriteIcon from '@mui/icons-material/Favorite';
import useSmallLaptop from '../../hooks/useSmallLaptop';
import useFitRows, { useFitGrid } from '../../hooks/useFitRows';
import { PassportScore } from './PassportReadinessPanel';
import { passportCompleteness } from '../../utils/passportCompleteness';
import { fmtDayMonth } from '../../utils/euDate';

// Per page; with brand groups more fit, since the headings split the grid.

// One product as a card. Two layouts share the same content:
//  - the default wide row (photo, then name/brand, then the figures that
//    matter, left to right) — used standalone, e.g. Generate Code's "already
//    picked" banner, where the card gets the full container width to itself;
//  - `compact`, a vertical card (photo on top, text and figures stacked
//    below) — used by ProductsTable's grid below, where each card only gets
//    ~1/4 (or 1/2) of the row and the wide layout would squeeze everything
//    unreadably thin.
// cardInfo(product): the lines a page wants under the name instead of the
// usual saves / owner / passport and codes (e.g. Sustainability).
// The model alone on a card: "Nappa lambskin · funnel neck" -> "Nappa
// lambskin" (client 2026-12-11: the extra description is for the product page).
const cardModel = (model) => String(model || '').split(/\s+[·•|]\s+/)[0].trim();

export function ProductRow({ product, selected = false, onClick, onOwnerClick, isAppUser = false, showOwner = false, compact = false, dense = false, cardInfo }) {
  const thumb = Array.isArray(product.images) ? product.images[0] : null;
  const owner = product.company_id;
  const subtitle = [cardModel(product.model), product.brandInfo?.name || owner?.name].filter(Boolean).join(' · ');
  const Root = onClick ? ButtonBase : Box;
  const saves = useSaveCounts().counts[String(product._id)] || 0;
  // Small laptops: lower cards in the product chooser, so every company row
  // shows on one screen (client 2026-12-06).
  const small = useSmallLaptop();

  const rootSx = compact
    ? {
        display: 'flex',
        flexDirection: 'column',
        alignItems: dense ? 'center' : 'stretch',
        gap: 1,
        width: '100%',
        height: '100%',
        textAlign: dense ? 'center' : 'left',
        p: 1.5,
        bgcolor: '#fff',
        border: '2px solid',
        borderColor: selected ? '#1b4f72' : 'transparent',
        boxShadow: 'none',
        borderRadius: '24px',
        transition: 'box-shadow 120ms, border-color 120ms',
        ...(onClick ? { '&:hover': { borderColor: selected ? '#1b4f72' : '#2f80c8', boxShadow: 3 } } : {}),
        '&:focus-visible': { outline: '3px solid #2f80c8', outlineOffset: 2 },
      }
    : {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 2,
        width: '100%',
        textAlign: 'left',
        p: 1.75,
        bgcolor: '#fff',
        border: '2px solid',
        borderColor: selected ? '#1b4f72' : 'transparent',
        boxShadow: 'none',
        borderRadius: '24px',
        transition: 'box-shadow 120ms, border-color 120ms',
        ...(onClick ? { '&:hover': { borderColor: selected ? '#1b4f72' : '#2f80c8', boxShadow: 3 } } : {}),
        '&:focus-visible': { outline: '3px solid #2f80c8', outlineOffset: 2 },
      };

  // Products / Product Journey lists: the photo on the left, the name,
  // model, owner, passport and codes on the right — a low card.
  if (compact && dense) {
    return (
      <Root
        {...(onClick ? { onClick, focusRipple: true, 'aria-pressed': selected } : {})}
        sx={{
          display: 'flex', alignItems: 'center', gap: small ? 1.25 : 1.5, width: '100%', height: '100%', textAlign: 'left', p: small ? 0.75 : 1.25,
          bgcolor: '#fff',
          border: '2px solid', borderColor: selected ? '#1b4f72' : 'transparent',
          boxShadow: 'none',
          borderRadius: '24px',
          transition: 'box-shadow 120ms, border-color 120ms',
          ...(onClick ? { '&:hover': { borderColor: selected ? '#1b4f72' : '#2f80c8', boxShadow: 3 } } : {}),
          '&:focus-visible': { outline: '3px solid #2f80c8', outlineOffset: 2 },
        }}
      >
        <Box sx={{ width: small ? 56 : 76, height: small ? 56 : 76, flexShrink: 0, borderRadius: '50%', bgcolor: '#f2f5f9', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {thumb && <Box component="img" alt="" src={getSizedFileUrl(thumb, 240)} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="subtitle2" component="span" sx={{ display: 'block', lineHeight: 1.3, fontSize: 15 }} noWrap>
            {product.name || 'Untitled product'}
          </Typography>
          {/* The model on the second line, the brand under it (client 2026-12-09). */}
          {!!cardModel(product.model) && <Typography variant="caption" color="text.secondary" component="span" sx={{ display: 'block' }} noWrap>{cardModel(product.model)}</Typography>}
          {!!(product.brandInfo?.name || product.brandName) && <Typography variant="caption" component="span" sx={{ display: 'block', color: '#1b4f72' }} noWrap>{product.brandInfo?.name || product.brandName}</Typography>}
          {/* A page's own lines (cardInfo) instead of the usual details. */}
          {cardInfo ? cardInfo(product).filter(Boolean).map((line, i) => (
            <Typography key={i} variant="caption" component="span" sx={{ display: 'block', color: i ? 'text.secondary' : '#16324a' }} noWrap>{line}</Typography>
          )) : (<>
          {!isAppUser && saves > 0 && <Typography variant="caption" component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#1b5b91' }}><FavoriteIcon sx={{ fontSize: 14, color: '#2a78bd' }} />{saves} {saves === 1 ? 'consumer saved' : 'consumers saved'} this</Typography>}
          {showOwner && owner && (
            <Link
              component="span"
              role="button"
              tabIndex={0}
              underline="hover"
              variant="caption"
              sx={{ display: 'block' }}
              onClick={(e) => {
                if (!onOwnerClick) return;
                e.stopPropagation();
                onOwnerClick(product);
              }}
            >
              <Typography variant="caption" noWrap sx={{ display: 'block' }}>Owner: {owner.name}</Typography>
            </Link>
          )}
          {isAppUser ? (
            <Typography variant="caption" color="text.secondary" component="span" sx={{ display: 'block' }}>{product.ownedQuantity || 0} I own</Typography>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: small ? 0.25 : 0.5 }}>
              <PassportScore product={product} width={44} />
              <Typography variant="caption" color="text.secondary" component="span" noWrap>
                {passportCompleteness(product).percent < 100 ? '· ' : ''}{(product.total_minted_amount || 0).toLocaleString('en-GB')} codes
              </Typography>
            </Box>
          )}
          </>)}
        </Box>
      </Root>
    );
  }

  if (compact) {
    return (
      <Root
        {...(onClick ? { onClick, focusRipple: true, 'aria-pressed': selected } : {})}
        sx={rootSx}
      >
        <Box sx={{ position: 'relative', width: '33%' }}>
          <Box
            component="img"
            alt=""
            src={thumb ? getSizedFileUrl(thumb, 240) : undefined}
            sx={{ width: '100%', aspectRatio: '1 / 1', borderRadius: 2, objectFit: 'cover', bgcolor: '#eef1f6', visibility: thumb ? 'visible' : 'hidden' }}
          />
          {onClick && !dense && (
            <ChevronRightIcon sx={{ position: 'absolute', top: 4, right: 4, color: '#fff', bgcolor: 'rgba(0,0,0,0.35)', borderRadius: '50%', p: 0.25, fontSize: 22 }} />
          )}
        </Box>
        <Box sx={{ minWidth: 0, width: dense ? '100%' : undefined }}>
          <Typography variant="subtitle2" component="span" sx={{ display: 'block', lineHeight: 1.3 }} noWrap>
            {product.name || 'Untitled product'}
          </Typography>
          {subtitle && <Typography variant="caption" color="text.secondary" component="span" sx={{ display: 'block' }} noWrap>{subtitle}</Typography>}
          {!isAppUser && saves > 0 && <Typography variant="caption" component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#1b5b91' }}><FavoriteIcon sx={{ fontSize: 14, color: '#2a78bd' }} />{saves} {saves === 1 ? 'consumer saved' : 'consumers saved'} this</Typography>}
          {showOwner && owner && (
            <Link
              component="span"
              role="button"
              tabIndex={0}
              underline="hover"
              variant="caption"
              sx={{ display: 'block' }}
              onClick={(e) => {
                if (!onOwnerClick) return;
                e.stopPropagation();
                onOwnerClick(product);
              }}
            >
              <Typography variant="caption" noWrap sx={{ display: 'block' }}>Owner: {owner.name}</Typography>
            </Link>
          )}
        </Box>
        {isAppUser ? (
          <Typography variant="caption" color="text.secondary" component="span">{product.ownedQuantity || 0} I own</Typography>
        ) : dense ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, mt: 'auto' }}>
            <PassportScore product={product} width={50} />
            <Typography variant="caption" color="text.secondary" component="span">
              {(product.total_minted_amount || 0).toLocaleString('en-GB')} codes
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mt: 'auto' }}>
            <PassportScore product={product} width={50} />
            <Typography variant="caption" color="text.secondary" component="span" sx={{ textAlign: 'right' }}>
              {(product.total_minted_amount || 0).toLocaleString('en-GB')} codes
            </Typography>
          </Box>
        )}
      </Root>
    );
  }

  return (
    <Root
      {...(onClick ? { onClick, focusRipple: true, 'aria-pressed': selected } : {})}
      sx={rootSx}
    >
      <Box
        component="img"
        alt=""
        src={thumb ? getSizedFileUrl(thumb, 240) : undefined}
        sx={{ width: 76, height: 76, borderRadius: 2, objectFit: 'cover', flexShrink: 0, bgcolor: '#eef1f6', visibility: thumb ? 'visible' : 'hidden' }}
      />
      <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
        <Typography variant="subtitle1" component="span" sx={{ display: 'block', lineHeight: 1.3 }}>
          {product.name || 'Untitled product'}
        </Typography>
        {subtitle && <Typography variant="body2" color="text.secondary" component="span" sx={{ display: 'block' }}>{subtitle}</Typography>}
        {showOwner && owner && (
          <Link
            component="span"
            role="button"
            tabIndex={0}
            underline="hover"
            variant="body2"
            onClick={(e) => {
              if (!onOwnerClick) return;
              e.stopPropagation();
              onOwnerClick(product);
            }}
          >
            Owner: {owner.name}{owner.email ? ` (${owner.email})` : ''}
          </Link>
        )}
      </Box>
      {isAppUser ? (
        <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
          <Typography variant="h6" component="span" sx={{ display: 'block', lineHeight: 1.1 }}>{product.ownedQuantity || 0}</Typography>
          <Typography variant="body2" color="text.secondary" component="span">I own</Typography>
        </Box>
      ) : (
        <>
          <Box sx={{ flexShrink: 0, display: { xs: 'none', md: 'block' } }}>
            {/* Not shown once complete (client 2026-12-10); the room is kept so the rows line up. */}
            {passportCompleteness(product).percent < 100 ? (
              <>
                <Typography variant="body2" color="text.secondary" component="span" sx={{ display: 'block', mb: 0.25 }}>Passport</Typography>
                <PassportScore product={product} width={90} />
              </>
            ) : <Box sx={{ width: 90 }} />}
          </Box>
          <Box sx={{ textAlign: 'right', flexShrink: 0, minWidth: 92, display: { xs: 'none', sm: 'block' } }}>
            <Typography variant="h6" component="span" sx={{ display: 'block', lineHeight: 1.1 }}>
              {(product.total_minted_amount || 0).toLocaleString('en-GB')}
            </Typography>
            <Typography variant="body2" color="text.secondary" component="span">
              codes · {(product.printed_amount || 0).toLocaleString('en-GB')} printed
            </Typography>
          </Box>
        </>
      )}
      {onClick && <ChevronRightIcon sx={{ color: 'text.secondary', flexShrink: 0 }} />}
    </Root>
  );
}

// The brand a product belongs to (its brand company), for grouping.
export const brandOf = (p) => String(p?.brandInfo?.name || p?.company_id?.name || 'Other').trim() || 'Other';
const groupsOf = (list) => {
  const groups = [];
  list.forEach((p) => {
    const brand = brandOf(p);
    let g = groups.find((x) => x.brand === brand);
    if (!g) { g = { brand, logo: '', items: [] }; groups.push(g); }
    if (!g.logo && p?.brandInfo?.logoUrl) g.logo = p.brandInfo.logoUrl;
    g.items.push(p);
  });
  return groups;
};

// The product list, as large photo rows (it used to be a dense grid table).
// Click a row to select it; long lists end in "Show more" (client 2026-12-20).
export default function ProductsTable({
  products,
  loading,
  onSelectProduct,
  onOwnerClick,
  selectedId,
  isAppUser = false,
  showOwner = true,
  emptyText = 'No products yet.',
  columns = 4,
  dense = false,
  // 'table' (design: one row per product with Category, Passport, Codes,
  // Updated) or the photo cards.
  layout = 'cards',
  emptyAction,
  emptyNote,
  // Cards under a heading per brand company (brands A–Z, the list's own
  // order inside each brand).
  groupByBrand = false,
  // id of an element (e.g. beside the search box) to show the page numbers in.
  pagerSlot,
  cardInfo,
  // Room taken by what the page shows under the list (a note line).
  extraBelow = 0,
}) {
  const small = useSmallLaptop();
  // Brand A–Z, then product name A–Z inside each brand (client 2026-12-11),
  // grouped or not.
  const rows = useMemo(() => {
    const cmp = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
    return (products || [])
      .map((p, i) => ({ p, i, b: brandOf(p), n: String(p?.name || '').trim() }))
      .sort((x, y) => cmp(x.b, y.b) || cmp(x.n, y.n) || x.i - y.i)
      .map((x) => x.p);
  }, [products]);
  // "Show more" in place of page numbers (client 2026-12-20): 0 = one
  // window's worth; once asked for more, a fixed count that grows.
  const [limit, setLimit] = useState(0);
  // Grouped by company: how many companies, and each company's own count.
  const [groupLimit, setGroupLimit] = useState(0);
  const [groupPages, setGroupPages] = useState({});
  // How many fit this window (client 2026-12-09: no scroll bar, no empty
  // space under the list): card rows × the columns shown, table rows, or
  // company groups — each measured from the first one on the page.
  const below = 34 + extraBelow + 60;
  // Cards keep one size; the window decides how many columns and rows fit
  // (client 2026-12-09: no stretched cards, no empty band, no scroll bar).
  const cardFit = useFitGrid({ itemW: small ? 240 : 300, itemH: small ? 116 : 140, gap: 8, below });
  const cardsRef = cardFit.ref;
  const [tableRowsRef, tableRows] = useFitRows(73, 0, below, 3, true);
  const [groupsRef, groupsFit] = useFitRows(160, small ? 10 : 20, 34 + 60 + extraBelow, 1, true);
  const PAGE_SIZE = Math.max(1, layout === 'table' ? tableRows : cardFit.perPage);
  // Back to the first window whenever the list itself changes (a search, a reload).
  useEffect(() => {
    setLimit(0);
    setGroupLimit(0);
    setGroupPages({});
  }, [rows.length]);
  const count = limit || PAGE_SIZE;
  const shown = rows.slice(0, count);
  const [slotEl, setSlotEl] = useState(null);
  useEffect(() => {
    setSlotEl(pagerSlot ? document.getElementById(pagerSlot) : null);
  }, [pagerSlot]);

  if (loading && !rows.length) return <Loader label="Loading products…" />;
  if (!rows.length) {
    if (emptyAction || emptyNote) {
      return <EmptyState icon={Inventory2Icon} title="No products here" text={emptyText} action={emptyAction} note={emptyNote} compact />;
    }
    return (
      <Box sx={{ bgcolor: '#fff', borderRadius: '24px', border: '1px dashed', borderColor: 'divider', p: 5, textAlign: 'center' }}>
        <Typography color="text.secondary" sx={{ maxWidth: 520, mx: 'auto' }}>{emptyText}</Typography>
      </Box>
    );
  }

  // Grouped by company (cards): each company shows one row, with its own
  // Show more under it, so no list-wide count of products.
  const perGroup = groupByBrand && layout !== 'table';
  // How many, beside the search (client 2026-12-09: total products), and
  // Show more under the list (client 2026-12-20).
  const totalText = `${rows.length} ${rows.length === 1 ? 'product' : 'products'}`;
  const pager = !perGroup && rows.length > 0 && (
    <>
      {slotEl && createPortal(<Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>{totalText}</Typography>, slotEl)}
      {rows.length > count && <ShowMore shown={count} total={rows.length} noun="products" onMore={() => setLimit(count + PAGE_SIZE)} />}
    </>
  );

  // Grouped: as many companies as fit the window, then Show more.
  const allGroups = perGroup ? groupsOf(rows) : [];
  const groupCount = groupLimit || Math.max(1, groupsFit);
  const visibleGroups = allGroups.slice(0, groupCount);
  const groupPager = perGroup && (
    <>
      {slotEl && createPortal(<Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>{`${allGroups.length} ${allGroups.length === 1 ? 'company' : 'companies'}`}</Typography>, slotEl)}
      {allGroups.length > groupCount && <ShowMore shown={groupCount} total={allGroups.length} noun="companies" onMore={() => setGroupLimit(groupCount + Math.max(1, groupsFit))} />}
    </>
  );


  if (layout === 'table') {
    const updated = (p) => {
      const iso = p.updatedAt || p.createdAt;
      const d = iso ? new Date(iso) : (p._id && /^[0-9a-f]{24}$/i.test(p._id) ? new Date(parseInt(p._id.slice(0, 8), 16) * 1000) : null);
      return d && !Number.isNaN(d.getTime()) ? fmtDayMonth(d) : '—';
    };
    const category = (p) => (p.itemCategory ? String(p.itemCategory).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase()) : '—');
    const cols = showOwner ? 'minmax(0, 2.6fr) minmax(0, 1.2fr) minmax(0, 1fr) 170px 90px 90px' : 'minmax(0, 2.6fr) minmax(0, 1fr) 170px 90px 90px';
    return (
      <Box>
        <Box sx={{ bgcolor: '#fff', border: '1px solid #dfe5ec', borderRadius: '24px', overflow: 'hidden', boxShadow: '0 8px 24px rgba(31,51,97,0.08)' }}>
          <Box sx={{ display: { xs: 'none', md: 'grid' }, gridTemplateColumns: cols, gap: 2, px: 2, py: 1.5, bgcolor: '#f2f5f9', fontWeight: 300, color: '#16324a' }}>
            <span>Product</span>{showOwner && <span>Company</span>}<span>Category</span><span>Passport</span><span>Codes</span><span>Updated</span>
          </Box>
          <Box ref={tableRowsRef}>
          {shown.map((p) => {
            const thumb = Array.isArray(p.images) ? p.images[0] : null;
            const on = p._id === selectedId;
            return (
              <ButtonBase
                key={p._id}
                onClick={onSelectProduct ? () => onSelectProduct(p) : undefined}
                aria-pressed={on}
                sx={{ display: 'grid', width: '100%', textAlign: 'left', gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', md: cols }, gap: 2, alignItems: 'center', px: 2, py: 1.25, borderTop: '1px solid #e8edf3', bgcolor: on ? '#eaf2fc' : 'transparent', '&:hover': { bgcolor: on ? '#eaf2fc' : '#f8fafc' } }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                  <Box sx={{ width: 48, height: 48, flex: 'none', borderRadius: 2, bgcolor: '#f2f5f9', border: '1px solid #e3e8ef', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {thumb && <Box component="img" src={getSizedFileUrl(thumb, 240)} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography noWrap sx={{ fontWeight: 300, color: '#16324a' }}>{p.name || 'Untitled product'}</Typography>
                    <Typography noWrap variant="body2" color="text.secondary">{cardModel(p.model) || p.brandInfo?.name || ''}</Typography>
                  </Box>
                </Box>
                {showOwner && <Typography noWrap sx={{ display: { xs: 'none', md: 'block' } }}>{p.brandInfo?.name || p.company_id?.name || '—'}</Typography>}
                <Typography noWrap sx={{ display: { xs: 'none', md: 'block' } }}>{category(p)}</Typography>
                <Box sx={{ display: { xs: 'none', md: 'block' } }}><PassportScore product={p} width={90} /></Box>
                <Typography sx={{ display: { xs: 'none', md: 'block' } }}>{(Number(p.total_minted_amount) || 0).toLocaleString('en-GB')}</Typography>
                <Typography color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>{updated(p)}</Typography>
                <ChevronRightIcon sx={{ display: { xs: 'block', md: 'none' }, color: 'text.secondary' }} />
              </ButtonBase>
            );
          })}
          </Box>
        </Box>
        {pager}
      </Box>
    );
  }

  return (
    <Box>
      {/* minmax(0, 1fr), not plain 1fr -- an `fr` track's implicit minimum is
          its content's min-content size, so a card with a longer name (its
          Typography noWrap can't shrink below that) would end up wider than
          its neighbors. minmax(0, 1fr) forces every column to the same
          strict 1/N width regardless of content. */}
      <Box ref={perGroup ? groupsRef : undefined}>
      {(perGroup ? visibleGroups : [{ brand: '', items: shown }]).map((group) => {
        // Grouped by company: one row per company (client 2026-11-30: 4
        // products, then that company's own pages).
        const GP = Math.max(1, columns);
        const gShown = perGroup ? Math.min(group.items.length, (groupPages[group.brand] || 1) * GP) : group.items.length;
        const g = perGroup ? { ...group, total: group.items.length, items: group.items.slice(0, gShown) } : group;
        return (
        // The groups (and cards) share the window's height: no empty band
        // under the last one (client 2026-12-09).
        <Box key={g.brand || 'all'} sx={{ mb: groupByBrand ? (small ? 1.25 : 2.5) : 0, ...(small ? { '&:last-of-type': { mb: 0 } } : {}), ...(perGroup ? { display: 'flex', flexDirection: 'column' } : {}) }}>
          {groupByBrand && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: small ? 0.75 : 1.25 }}>
              <Box sx={{ width: small ? 30 : 36, height: small ? 30 : 36, flex: 'none', borderRadius: '50%', bgcolor: '#fff', border: '1px solid #dfe5ec', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {g.logo
                  ? <Box component="img" src={getSizedFileUrl(g.logo, 80)} alt="" sx={{ width: '82%', height: '82%', objectFit: 'contain' }} />
                  : <StorefrontIcon sx={{ fontSize: 20, color: 'primary.main' }} />}
              </Box>
              <Typography sx={{ fontSize: 18, fontWeight: 300, color: '#16324a' }}>{g.brand}</Typography>
              <Box sx={{ flex: 1, height: '1px', bgcolor: '#e3e8ef', ml: 1 }} />
              {g.total > GP && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                  {/* Its product count, and Show more on the right (client 2026-12-20). */}
                  <Box sx={{ px: 1, py: 0.25, borderRadius: 999, bgcolor: '#e8f1fb', color: '#1b4f72', fontSize: 13, fontWeight: 300, whiteSpace: 'nowrap' }}>
                    {`${g.total} products`}
                  </Box>
                  {gShown < g.total && (
                    <ShowMoreButton onClick={() => setGroupPages((m) => ({ ...m, [group.brand]: (m[group.brand] || 1) + 1 }))} />
                  )}
                </Box>
              )}
            </Box>
          )}
          <Box ref={perGroup ? undefined : cardsRef} sx={perGroup
            ? { display: 'grid', gap: small ? 1.25 : 1.5, gridTemplateColumns: { xs: '1fr', sm: `repeat(${Math.min(columns, 2)}, minmax(0, 1fr))`, md: `repeat(${columns}, minmax(0, 1fr))` } }
            : cardFit.gridSx(g.items.length)}>
            {g.items.map((product) => (
              <Box key={product._id} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0, overflow: 'hidden', borderRadius: '24px' }}>
              <ProductRow
                product={product}
                selected={product._id === selectedId}
                onClick={onSelectProduct ? () => onSelectProduct(product) : undefined}
                onOwnerClick={onOwnerClick}
                isAppUser={isAppUser}
                showOwner={showOwner}
                compact
                dense={dense}
                cardInfo={cardInfo}
              />
              </Box>
            ))}
          </Box>
        </Box>
        );
      })}
      </Box>
      {pager}
      {groupPager}
    </Box>
  );
}
