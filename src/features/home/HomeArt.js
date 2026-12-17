import React from 'react';

// The soft blue pictures at the top right of the Home "Quick actions" cards
// (client mockup 2026-12-16): a parcel with a barcode, stacked code tiles,
// a group of people, a cluster of buildings and a checklist. Drawn here so
// they stay sharp at every size; only pale blues, white and a navy accent.

const L = '#eef5fd'; // lightest face
const M = '#c3dbf4'; // middle face
const D = '#93bde9'; // shaded face
const A = '#3d7fc9'; // accent (codes, windows)

function Defs({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor={M} />
      </linearGradient>
      <linearGradient id={`${id}-left`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#b5d2f2" />
        <stop offset="1" stopColor={D} />
      </linearGradient>
      <linearGradient id={`${id}-right`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={L} />
        <stop offset="1" stopColor="#a9cbef" />
      </linearGradient>
      <linearGradient id={`${id}-soft`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d4e6f8" />
        <stop offset="1" stopColor="#8fbbe8" />
      </linearGradient>
      <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="4" />
      </filter>
    </defs>
  );
}

function Shadow({ id, cx = 82, cy = 118, rx = 46 }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry="7" fill="rgba(42,120,189,0.22)" filter={`url(#${id}-blur)`} />;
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
      <polygon points="102,56 112,52 112,64 102,68" fill="#e2eefa" opacity="0.9" />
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

function CodeTiles({ id }) {
  // An upright square seen from above at an angle: two tiles, one raised.
  const tile = (dx, dy, face, edge) => (
    <g transform={`translate(${dx} ${dy})`}>
      <polygon points="0,30 50,8 100,30 50,52" fill={edge} transform="translate(0 7)" />
      <polygon points="0,30 50,8 100,30 50,52" fill={face} />
    </g>
  );
  // Code dots on the front tile, in its own skewed grid.
  const cell = (i, j) => {
    const u = 0.1 + i * 0.1;
    const v = 0.1 + j * 0.1;
    // corners: top (50,8) right (100,30) bottom (50,52) left (0,30)
    const x = 0 + u * 50 + v * 50;
    const y = 30 - u * 22 + v * 22;
    return [x, y];
  };
  const on = new Set(['0,3', '1,5', '2,4', '3,6', '4,2', '4,4', '5,1', '5,5', '6,3', '6,6', '3,3', '2,6', '5,3']);
  const dots = [];
  for (let i = 0; i < 8; i += 1) {
    for (let j = 0; j < 8; j += 1) {
      const finder = (i < 2 && j < 2) || (i > 5 && j < 2) || (i < 2 && j > 5);
      if (finder || on.has(`${i},${j}`)) {
        const [x, y] = cell(i, j);
        dots.push(<polygon key={`${i}-${j}`} points={`${x},${y} ${x + 5},${y - 2.2} ${x + 10},${y} ${x + 5},${y + 2.2}`} fill={A} opacity={finder ? 0.95 : 0.8} />);
      }
    }
  }
  return (
    <g>
      <Shadow id={id} cy={116} />
      {tile(30, 58, '#b9d5f3', '#93bde9')}
      <g transform="translate(26 28)">
        {tile(0, 0, '#f4f9ff', '#a9cbef')}
        <g transform="translate(5 0)">{dots}</g>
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
      {person(46, 44, 1, '#c7ddf5')}
      {person(118, 44, 1, '#c7ddf5')}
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
      <polygon points="22,72 52,72 52,114 22,114" fill="#cfe2f6" />
      {windows(27, 80, 2, 4, 6, 5, 8, 6)}
      {/* the tower */}
      <polygon points="62,22 96,14 96,114 62,114" fill={`url(#${id}-left)`} />
      <polygon points="96,14 112,22 112,114 96,114" fill="#e1edfa" />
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
      <rect x="76" y={y + 3} width="36" height="6" rx="3" fill="#a9cbef" />
    </g>
  );
  return (
    <g>
      <Shadow id={id} cy={118} rx={44} />
      <rect x="46" y="22" width="78" height="94" rx="10" fill={`url(#${id}-left)`} transform="rotate(-6 85 70)" />
      <g transform="rotate(-6 85 70)">
        <rect x="50" y="26" width="70" height="86" rx="8" fill="#f4f9ff" />
        <rect x="70" y="18" width="30" height="12" rx="5" fill="#93bde9" />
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
