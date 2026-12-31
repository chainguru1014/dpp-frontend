import React from 'react';

// The soft blue pictures at the top right of the Home "Quick actions" cards
// (client mockup 2026-12-16): a parcel with a barcode, stacked code tiles,
// a group of people, a cluster of buildings and a checklist. Drawn here so
// they stay sharp at every size; only pale blues, white and a navy accent.

const L = 'var(--y-tint-light, #eef5fd)'; // lightest face
const M = 'var(--y-art-a, #c3dbf4)'; // middle face
const D = 'var(--y-art-b, #93bde9)'; // shaded face
const A = 'var(--y-mid, #3d7fc9)'; // accent (codes, windows)

function Defs({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor={M} />
      </linearGradient>
      <linearGradient id={`${id}-left`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--y-art-a, #b5d2f2)" />
        <stop offset="1" stopColor={D} />
      </linearGradient>
      <linearGradient id={`${id}-right`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={L} />
        <stop offset="1" stopColor="var(--y-art-b, #a9cbef)" />
      </linearGradient>
      <linearGradient id={`${id}-soft`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--y-tint, #d4e6f8)" />
        <stop offset="1" stopColor="var(--y-art-b, #8fbbe8)" />
      </linearGradient>
      <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="4" />
      </filter>
    </defs>
  );
}

function Shadow({ id, cx = 82, cy = 118, rx = 46 }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry="7" fill="rgba(var(--y-mid-rgb, 42,120,189),0.22)" filter={`url(#${id}-blur)`} />;
}

function Parcel({ id }) {
  // Left face runs x 34..80, its top edge from y 46 to 66.
  const bars = [0, 3, 5, 9, 11, 14, 18, 20, 23, 27, 29, 32];
  return (
    <g>
      <Shadow id={id} />
      <polygon points="34,46 80,66 80,112 34,92" fill={`url(#${id}-left)`} />
      <polygon points="80,66 132,44 132,90 80,112" fill={`url(#${id}-right)`} />
      <polygon points="34,46 86,24 132,44 80,66" fill={`url(#${id}-top)`} />
      {/* the tape over the lid */}
      <polygon points="56,36 66,32 112,52 102,56" fill="#ffffff" opacity="0.75" />
      <polygon points="102,56 112,52 112,64 102,68" fill="var(--y-tint, #e2eefa)" opacity="0.9" />
      {/* the barcode label */}
      <polygon points="42,66 74,80 74,102 42,88" fill="#ffffff" opacity="0.92" />
      {bars.map((b) => {
        const x = 46 + b * 0.75;
        const y0 = 70 + (x - 42) * 0.44;
        return <line key={b} x1={x} y1={y0} x2={x} y2={y0 + 14} stroke={A} strokeWidth={b % 3 === 0 ? 1.6 : 0.9} />;
      })}
    </g>
  );
}

// A real-looking 21 x 21 QR code: the three corner squares, the timing
// lines and a fixed scatter of modules (the same picture every time).
const QR = (() => {
  const n = 21;
  const g = Array.from({ length: n }, () => Array(n).fill(0));
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) g[y][x] = rnd() < 0.48 ? 1 : 0;
  const finder = (ox, oy) => {
    for (let y = -1; y <= 7; y += 1) {
      for (let x = -1; x <= 7; x += 1) {
        const X = ox + x;
        const Y = oy + y;
        if (X < 0 || Y < 0 || X >= n || Y >= n) continue;
        const ring = Math.max(Math.abs(x - 3), Math.abs(y - 3));
        g[Y][X] = (x < 0 || y < 0 || x > 6 || y > 6) ? 0 : (ring === 3 || ring <= 1 ? 1 : 0);
      }
    }
  };
  finder(0, 0); finder(14, 0); finder(0, 14);
  for (let i = 8; i < 13; i += 1) { g[6][i] = i % 2 === 0 ? 1 : 0; g[i][6] = i % 2 === 0 ? 1 : 0; }
  return g;
})();

function CodeTiles({ id }) {
  const size = 66;
  const m = size / 25; // a quiet border of 2 modules each side
  const cells = [];
  QR.forEach((row, y) => row.forEach((on, x) => {
    if (on) cells.push(<rect key={`${x}-${y}`} x={(x + 2) * m} y={(y + 2) * m} width={m + 0.15} height={m + 0.15} fill="var(--y-mid, #2f6fb3)" />);
  }));
  return (
    <g>
      <Shadow id={id} cy={116} rx={50} />
      {/* the card behind */}
      <g transform="translate(58 30) rotate(10 33 33)">
        <rect width={size} height={size} rx="9" fill="var(--y-art-a, #b9d5f3)" />
      </g>
      {/* the code card in front, slightly turned */}
      <g transform="translate(40 26) rotate(-8 33 33)">
        <rect x="0" y="4" width={size} height={size} rx="9" fill="var(--y-art-b, #93bde9)" />
        <rect width={size} height={size} rx="9" fill="#ffffff" />
        <rect width={size} height={size} rx="9" fill={`url(#${id}-right)`} opacity="0.35" />
        {cells}
      </g>
    </g>
  );
}

function People({ id }) {
  const person = (cx, top, s, fill) => (
    <g>
      <circle cx={cx} cy={top + 12 * s} r={11 * s} fill={fill} />
      <path d={`M${cx - 22 * s} ${top + 58 * s} C${cx - 22 * s} ${top + 34 * s} ${cx - 12 * s} ${top + 27 * s} ${cx} ${top + 27 * s} C${cx + 12 * s} ${top + 27 * s} ${cx + 22 * s} ${top + 34 * s} ${cx + 22 * s} ${top + 58 * s} Z`} fill={fill} />
    </g>
  );
  return (
    <g>
      <Shadow id={id} cy={114} rx={56} />
      {person(46, 44, 1, 'var(--y-art-a, #c7ddf5)')}
      {person(118, 44, 1, 'var(--y-art-a, #c7ddf5)')}
      {person(82, 30, 1.3, `url(#${id}-soft)`)}
    </g>
  );
}

function Buildings({ id }) {
  const windows = (x0, y0, cols, rows, w = 6, h = 6, gx = 5, gy = 7) => {
    const out = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        out.push(<rect key={`${x0}-${r}-${c}`} x={x0 + c * (w + gx)} y={y0 + r * (h + gy)} width={w} height={h} rx="1" fill="#ffffff" opacity="0.85" />);
      }
    }
    return out;
  };
  return (
    <g>
      <Shadow id={id} cy={116} rx={60} />
      {/* low block, left */}
      <polygon points="22,72 52,72 52,114 22,114" fill="var(--y-tint, #cfe2f6)" />
      {windows(27, 80, 2, 4, 6, 5, 8, 6)}
      {/* the tower */}
      <polygon points="62,22 96,14 96,114 62,114" fill={`url(#${id}-left)`} />
      <polygon points="96,14 112,22 112,114 96,114" fill="var(--y-tint, #e1edfa)" />
      {windows(68, 30, 2, 10, 7, 5, 8, 3.2)}
      {/* block, right */}
      <polygon points="108,56 140,52 140,114 108,114" fill={`url(#${id}-right)`} />
      {windows(114, 62, 2, 6, 7, 5, 6, 3.5).map((w) => w)}
      <rect x="114" y="96" width="20" height="3" rx="1.5" fill={A} opacity="0.55" />
      <rect x="114" y="102" width="20" height="3" rx="1.5" fill={A} opacity="0.55" />
    </g>
  );
}

function Checklist({ id }) {
  const row = (y, done) => (
    <g key={y}>
      <rect x="58" y={y} width="12" height="12" rx="3" fill={done ? A : '#ffffff'} stroke={A} strokeWidth="1.5" opacity={done ? 0.85 : 0.9} />
      {done && <path d={`M60.5 ${y + 6} l3 3 l5 -6`} stroke="#ffffff" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      <rect x="76" y={y + 3} width="36" height="6" rx="3" fill="var(--y-art-b, #a9cbef)" />
    </g>
  );
  return (
    <g>
      <Shadow id={id} cy={118} rx={44} />
      <rect x="46" y="22" width="78" height="94" rx="10" fill={`url(#${id}-left)`} transform="rotate(-6 85 70)" />
      <g transform="rotate(-6 85 70)">
        <rect x="50" y="26" width="70" height="86" rx="8" fill="var(--y-tint-light, #f4f9ff)" />
        <rect x="70" y="18" width="30" height="12" rx="5" fill="var(--y-art-b, #93bde9)" />
        {row(44, true)}
        {row(64, true)}
        {row(84, false)}
      </g>
    </g>
  );
}

const PICTURES = { parcel: Parcel, codes: CodeTiles, people: People, buildings: Buildings, checklist: Checklist };

export default function HomeArt({ kind, ...rest }) {
  const Picture = PICTURES[kind] || Parcel;
  const id = `home-art-${kind}`;
  return (
    <svg viewBox="0 0 160 130" aria-hidden focusable="false" {...rest}>
      <Defs id={id} />
      <Picture id={id} />
    </svg>
  );
}
