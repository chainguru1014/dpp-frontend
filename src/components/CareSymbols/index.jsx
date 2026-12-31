import React from 'react';
import Box from '@mui/material/Box';

/**
 * Standard laundry care symbol icons (GINETEX / ISO 3758 style).
 * Each icon is an inline SVG for reliability without external assets.
 */
const size = 32;
const stroke = 1.7;

const ACTIVE = 'var(--y-navy, #1b4f72)';
const IDLE = '#5b6b8c';

const common = {
  fill: 'none',
  strokeWidth: stroke,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

// Evenly spread N filled dots across the symbol (heat / temperature level).
function dotPositions(count) {
  if (count <= 1) return [16];
  if (count === 2) return [13, 19];
  return [11, 16, 21];
}

function WashIcon({ temp, selected }) {
  const color = selected ? ACTIVE : IDLE;
  return (
    <Box component="svg" viewBox="0 0 32 32" width={size} height={size} sx={{ display: 'block' }}>
      <path {...common} stroke={color} d="M6 12.5 q2.5 -2.6 5 0 t5 0 t5 0 t5 0" />
      <path
        {...common}
        stroke={color}
        d="M6 12.5 L7.6 23.4 Q7.9 26 10.3 26 L21.7 26 Q24.1 26 24.4 23.4 L26 12.5"
      />
      <text x="16" y="22" textAnchor="middle" fontSize="9" fill={color} fontWeight="normal">
        {temp}
      </text>
    </Box>
  );
}

function DryCleanIcon({ letter, selected }) {
  const color = selected ? ACTIVE : IDLE;
  return (
    <Box component="svg" viewBox="0 0 32 32" width={size} height={size} sx={{ display: 'block' }}>
      <circle cx="16" cy="16" r="11.5" {...common} stroke={color} />
      <text x="16" y="20.5" textAnchor="middle" fontSize="13" fill={color} fontWeight="normal">
        {letter}
      </text>
    </Box>
  );
}

function IronIcon({ dots, selected }) {
  const color = selected ? ACTIVE : IDLE;
  return (
    <Box component="svg" viewBox="0 0 32 32" width={size} height={size} sx={{ display: 'block' }}>
      <path
        {...common}
        stroke={color}
        d="M6 20.5 L25.5 20.5 L25.5 17 C25.5 13.5 22.5 11.5 18.5 11.5 L12 11.5 C9 11.5 6.8 13.8 6 17 Z"
      />
      <path {...common} stroke={color} d="M12.5 11.5 C13.5 9.2 16.9 9.2 18 11.5" />
      {dotPositions(dots).map((cx, i) => (
        <circle key={i} cx={cx} cy="17" r="1.6" fill={color} />
      ))}
    </Box>
  );
}

function BleachIcon({ allowed, selected }) {
  const color = selected ? ACTIVE : IDLE;
  return (
    <Box component="svg" viewBox="0 0 32 32" width={size} height={size} sx={{ display: 'block' }}>
      <path {...common} stroke={color} d="M16 5 L27 25 L5 25 Z" />
      {!allowed && (
        <path {...common} stroke={color} strokeWidth={stroke * 1.3} d="M9.5 12 L22.5 23 M22.5 12 L9.5 23" />
      )}
    </Box>
  );
}

function TumbleDryIcon({ dots, selected }) {
  const color = selected ? ACTIVE : IDLE;
  return (
    <Box component="svg" viewBox="0 0 32 32" width={size} height={size} sx={{ display: 'block' }}>
      <rect x="4" y="4" width="24" height="24" rx="3.5" {...common} stroke={color} />
      <circle cx="16" cy="16" r="6.5" {...common} stroke={color} />
      {dotPositions(Math.min(dots, 2)).map((cx, i) => (
        <circle key={i} cx={cx} cy="16" r="1.5" fill={color} />
      ))}
    </Box>
  );
}

// Wool, silk, knitwear and leather care (2026-11-23; same set as the app).
const svgBox = (color, children) => (
  <Box component="svg" viewBox="0 0 32 32" width={size} height={size} sx={{ display: 'block' }}>{children(color)}</Box>
);
const TUB = (c) => (
  <>
    <path {...common} stroke={c} d="M6 12.5 q2.5 -2.6 5 0 t5 0 t5 0 t5 0" />
    <path {...common} stroke={c} d="M6 12.5 L7.6 23.4 Q7.9 26 10.3 26 L21.7 26 Q24.1 26 24.4 23.4 L26 12.5" />
  </>
);
const SQUARE = (c) => <rect x="4" y="4" width="24" height="24" rx="3.5" {...common} stroke={c} />;
const IRON = (c) => (
  <>
    <path {...common} stroke={c} d="M6 20.5 L25.5 20.5 L25.5 17 C25.5 13.5 22.5 11.5 18.5 11.5 L12 11.5 C9 11.5 6.8 13.8 6 17 Z" />
    <path {...common} stroke={c} d="M12.5 11.5 C13.5 9.2 16.9 9.2 18 11.5" />
  </>
);
const X = (c, d) => <path {...common} stroke={c} strokeWidth={stroke * 1.2} d={d} />;
const HandWashIcon = ({ selected }) => svgBox(selected ? ACTIVE : IDLE, (c) => <>{TUB(c)}<path {...common} stroke={c} d="M12 9 L12 4.5 M14 9 L14 3.5 M16 9 L16 4 M18 9.5 L18 5.5 M11 9.5 Q15 11.5 19.5 9.5" /></>);
const NoWashIcon = ({ selected }) => svgBox(selected ? ACTIVE : IDLE, (c) => <>{TUB(c)}{X(c, 'M8 9 L24 27 M24 9 L8 27')}</>);
const NoTumbleIcon = ({ selected }) => svgBox(selected ? ACTIVE : IDLE, (c) => <>{SQUARE(c)}<circle cx="16" cy="16" r="6.5" {...common} stroke={c} />{X(c, 'M7 7 L25 25 M25 7 L7 25')}</>);
const DryFlatIcon = ({ selected }) => svgBox(selected ? ACTIVE : IDLE, (c) => <>{SQUARE(c)}<path {...common} stroke={c} d="M9 16 L23 16" /></>);
const LineDryIcon = ({ selected }) => svgBox(selected ? ACTIVE : IDLE, (c) => <>{SQUARE(c)}<path {...common} stroke={c} d="M5 9 Q16 17 27 9" /></>);
const NoIronIcon = ({ selected }) => svgBox(selected ? ACTIVE : IDLE, (c) => <>{IRON(c)}{X(c, 'M8 8 L24 24 M24 8 L8 24')}</>);
const NoDryCleanIcon = ({ selected }) => svgBox(selected ? ACTIVE : IDLE, (c) => <><circle cx="16" cy="16" r="11.5" {...common} stroke={c} />{X(c, 'M7.5 7.5 L24.5 24.5 M24.5 7.5 L7.5 24.5')}</>);

const MAINTENANCE_ICON_CONFIG = [
  { id: 'wash_hand', label: 'Hand wash', render: (selected) => <HandWashIcon selected={selected} /> },
  { id: 'wash_no', label: 'Do not wash', render: (selected) => <NoWashIcon selected={selected} /> },
  { id: 'tumble_dry_no', label: 'Do not tumble dry', render: (selected) => <NoTumbleIcon selected={selected} /> },
  { id: 'dry_flat', label: 'Dry flat', render: (selected) => <DryFlatIcon selected={selected} /> },
  { id: 'dry_line', label: 'Line dry', render: (selected) => <LineDryIcon selected={selected} /> },
  { id: 'iron_no', label: 'Do not iron', render: (selected) => <NoIronIcon selected={selected} /> },
  { id: 'dry_clean_no', label: 'Do not dry clean', render: (selected) => <NoDryCleanIcon selected={selected} /> },
  { id: 'wash_30', label: 'Wash 30', render: (selected) => <WashIcon temp={30} selected={selected} /> },
  { id: 'wash_40', label: 'Wash 40', render: (selected) => <WashIcon temp={40} selected={selected} /> },
  { id: 'wash_50', label: 'Wash 50', render: (selected) => <WashIcon temp={50} selected={selected} /> },
  { id: 'wash_60', label: 'Wash 60', render: (selected) => <WashIcon temp={60} selected={selected} /> },
  { id: 'wash_70', label: 'Wash 70', render: (selected) => <WashIcon temp={70} selected={selected} /> },
  { id: 'dry_clean_P', label: 'Dry clean P', render: (selected) => <DryCleanIcon letter="P" selected={selected} /> },
  { id: 'dry_clean_F', label: 'Dry clean F', render: (selected) => <DryCleanIcon letter="F" selected={selected} /> },
  { id: 'iron_low', label: 'Iron low', render: (selected) => <IronIcon dots={1} selected={selected} /> },
  { id: 'iron_med', label: 'Iron med', render: (selected) => <IronIcon dots={2} selected={selected} /> },
  { id: 'iron_high', label: 'Iron high', render: (selected) => <IronIcon dots={3} selected={selected} /> },
  { id: 'bleach_no', label: 'Bleach no', render: (selected) => <BleachIcon allowed={false} selected={selected} /> },
  { id: 'bleach_any', label: 'Bleach any', render: (selected) => <BleachIcon allowed selected={selected} /> },
  { id: 'tumble_dry_low', label: 'Tumble dry low', render: (selected) => <TumbleDryIcon dots={1} selected={selected} /> },
  { id: 'tumble_dry_high', label: 'Tumble dry high', render: (selected) => <TumbleDryIcon dots={2} selected={selected} /> },
];

export function getMaintenanceIconConfig() {
  return MAINTENANCE_ICON_CONFIG;
}

const GAP = 8;
const SIDE = 8; // room at each side of the name inside its tile
const MAX_FONT = 15;
const MIN_FONT = 11;

// Columns and one type size for every tile, so each name shows whole on one
// line on any laptop, browser zoom or browser minimum type size (client
// 2026-12-30). The names are measured as this browser really draws them.
function useOneLine(boxRef) {
  const [fit, setFit] = React.useState({ cols: 8, font: 13 });
  React.useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0;pointer-events:none';
    box.appendChild(probe);
    const widest = (font) => {
      probe.style.fontSize = `${font}px`;
      return Math.max(...MAINTENANCE_ICON_CONFIG.map(({ label }) => { probe.textContent = label; return probe.getBoundingClientRect().width; }));
    };
    const measure = () => {
      const room = box.clientWidth;
      if (!room) return;
      // The bigger the window, the bigger the type.
      let font = Math.max(MIN_FONT, Math.min(MAX_FONT, Math.round(room / 75)));
      const need = Math.ceil(widest(font)) + SIDE * 2 + 4;
      const cols = Math.max(1, Math.min(MAINTENANCE_ICON_CONFIG.length, Math.floor((room + GAP) / (need + GAP))));
      // Room left in the tiles: the largest type that still fits on one line.
      const inside = (room - GAP * (cols - 1)) / cols - SIDE * 2 - 4;
      while (font < MAX_FONT && widest(font + 0.5) <= inside) font += 0.5;
      probe.textContent = '';
      setFit((f) => (f.cols === cols && f.font === font ? f : { cols, font }));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(box);
    document.fonts?.ready?.then(measure).catch(() => {});
    return () => { ro?.disconnect(); probe.remove(); };
  }, [boxRef]);
  return fit;
}

// One symbol as a tile: the icon at its real size, its name under it.
export function CareSymbol({ iconId, selected = false, size: tileW = 78, font = 13 }) {
  const config = MAINTENANCE_ICON_CONFIG.find((c) => c.id === iconId);
  if (!config || typeof config.render !== 'function') return null;
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 0.75,
        width: '100%', minWidth: tileW,
        height: 78,
        boxSizing: 'border-box',
        borderRadius: '14px',
        border: '1.5px solid',
        borderColor: selected ? '#1b4f72' : '#e3e8ef',
        bgcolor: selected ? '#eef5fd' : '#fff',
      }}
    >
      <Box sx={{ width: size, height: size, flex: 'none' }}>{config.render(selected)}</Box>
      <Box component="span" sx={{ fontSize: font, lineHeight: 1.3, textAlign: 'center', whiteSpace: 'nowrap', color: selected ? '#1b4f72' : 'text.secondary' }}>
        {config.label}
      </Box>
    </Box>
  );
}

export default function CareSymbols({ selectedIds = [], onToggle }) {
  const boxRef = React.useRef(null);
  const { cols, font } = useOneLine(boxRef);
  return (
    <Box ref={boxRef} sx={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: `${GAP}px`, fontWeight: 300 }}>
      {MAINTENANCE_ICON_CONFIG.map(({ id }) => {
        const selected = selectedIds.includes(id);
        const content = <CareSymbol key={id} iconId={id} selected={selected} size={0} font={font} />;
        if (onToggle) {
          return (
            <Box
              key={id}
              component="button"
              type="button"
              aria-pressed={selected}
              onClick={() => onToggle(id)}
              sx={{
                border: 0,
                background: 'none',
                cursor: 'pointer',
                padding: 0,
                width: '100%',
                font: 'inherit',
                borderRadius: '14px',
                '&:focus': { outline: 'none' },
                '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' },
              }}
            >
              {content}
            </Box>
          );
        }
        return <Box key={id}>{content}</Box>;
      })}
    </Box>
  );
}
