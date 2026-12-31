import React from 'react';
import createCache from '@emotion/cache';
import { prefixer } from 'stylis';

// The admin's colour themes (client 2026-12-30), the same four as the app's
// (app/src/themeRuntime.ts). Chosen at the bottom of Edit profile and kept on
// this computer.
//
// Pages keep writing the standard blues ('#1b4f72', '#2a78bd', rgba(27,79,114,…)).
// While the styles are written, `recolor` turns each of them into a CSS
// variable, and choosing a theme only changes the variables: every button,
// bar, tab and tint follows at once, nothing is drawn again.
//
// A colour that must stay as it is (a brand's own colour, a swatch): write it
// in CAPITALS, or put it inside a box with style={ORIGINAL_VARS}.
// Styles outside MUI (SVG attributes, Leaflet HTML): use tone('navy').

const BLUE = {
  navy: '#1b4f72', // headings, icons, outlines
  dark: '#123a56', // hover
  mid: '#2f80c8', // links, accents, chart lines
  light: '#4a96dd',
  ga: '#2f7ccb', // buttons and chosen tabs: gradient start
  gb: '#1d5688', // … and end
  'ga-hover': '#256aa8',
  'gb-hover': '#123a56',
  'bar-a': '#2467b4', // top bar and left menu
  'bar-b': '#357fd0',
  bg: '#eef1f5', // the page
  soft: '#f4f7fb', // table heads, quiet panels
  tint: '#e8f1fb', // icon rounds, chosen rows
  'tint-light': '#f1f6fd',
  track: '#d5e5f7', // behind the tabs
  line: '#c9dcef',
  'art-a': '#c3dbf4', // the soft pictures on Home
  'art-b': '#93bde9',
};

export const THEMES = {
  blue: BLUE,
  gray: {
    navy: '#4b5661', dark: '#363f48', mid: '#6d7a87', light: '#a3aeb9',
    ga: '#74818e', gb: '#48535e', 'ga-hover': '#626e7a', 'gb-hover': '#363f48',
    'bar-a': '#55616d', 'bar-b': '#76838f',
    bg: '#f1f2f4', soft: '#f6f7f8', tint: '#e9ecef', 'tint-light': '#f3f4f6', track: '#dce1e6', line: '#d0d6dc',
    'art-a': '#d8dde2', 'art-b': '#b0b9c2',
  },
  beige: {
    navy: '#6e5a3e', dark: '#4f402b', mid: '#9a7e55', light: '#b89c74',
    ga: '#97794d', gb: '#665234', 'ga-hover': '#826740', 'gb-hover': '#4f402b',
    'bar-a': '#735c3b', 'bar-b': '#957a53',
    bg: '#f5f1ea', soft: '#faf7f2', tint: '#f2e9db', 'tint-light': '#f9f4ec', track: '#eadcc6', line: '#dccbb0',
    'art-a': '#e8dac2', 'art-b': '#cdb48b',
  },
  sage: {
    navy: '#4b6a4f', dark: '#354c38', mid: '#6f8f6c', light: '#86a583',
    ga: '#64875f', gb: '#40593f', 'ga-hover': '#547350', 'gb-hover': '#354c38',
    'bar-a': '#476848', 'bar-b': '#678965',
    bg: '#eff3ee', soft: '#f6f9f5', tint: '#e4ede2', 'tint-light': '#f1f6f0', track: '#d3e2d0', line: '#c3d4c0',
    'art-a': '#cfdfcc', 'art-b': '#a3bea0',
  },
};
export const THEME_CHOICES = [
  { key: 'blue', label: 'Blue' }, { key: 'gray', label: 'Grey' }, { key: 'beige', label: 'Beige' }, { key: 'sage', label: 'Sage' },
];
export const swatchOf = (key) => `linear-gradient(135deg,${THEMES[key].light.toUpperCase()},${THEMES[key].gb.toUpperCase()})`;

const channels = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
};
const varsOf = (t) => {
  const out = {};
  Object.entries(t).forEach(([k, v]) => { out[`--y-${k}`] = v; out[`--y-${k}-rgb`] = channels(v); });
  return out;
};

export const tone = (key) => `var(--y-${key}, ${BLUE[key]})`;

// Inside a box with these, every colour is the standard one whatever theme is on.
export const ORIGINAL_VARS = varsOf({ ...BLUE, ga: '#2a78bd', gb: '#1b4f72' });

// The blues written in the pages, and which variable each one is.
const NAMES = {
  '#1b4f72': 'navy', '#1b4f7a': 'navy', '#1d4f91': 'navy', '#123a56': 'dark', '#163f5c': 'dark', '#173f74': 'dark', '#0d2a40': 'dark',
  '#2f80c8': 'mid', '#2a78bd': 'mid', '#256aa8': 'mid', '#2f6fb0': 'mid', '#1b5b91': 'mid', '#428acb': 'mid', '#3d7fc9': 'mid', '#356fa6': 'mid',
  '#4a96dd': 'light',
  '#eef1f5': 'bg', '#eef1f6': 'bg', '#eef2f7': 'bg',
  '#f6f8fb': 'soft', '#f4f6f9': 'soft', '#f4f7fc': 'soft', '#f5f8fc': 'soft', '#f4f7fb': 'soft', '#f2f5f9': 'soft', '#f8fafc': 'soft', '#eef2f8': 'soft',
  '#e8f1fb': 'tint', '#eaf2fc': 'tint', '#eaf2fb': 'tint', '#e3eefa': 'tint', '#e6eef8': 'tint', '#e8eff8': 'tint', '#d9e8f8': 'tint', '#e2eefa': 'tint',
  '#eef5fd': 'tint-light', '#f3f7fc': 'tint-light', '#f6f9fd': 'tint-light', '#e9f2fb': 'tint-light',
  '#c9dcef': 'line',
};
const IN_GRADIENT = { '#2a78bd': 'ga', '#1b4f72': 'gb', '#256aa8': 'ga-hover', '#123a56': 'gb-hover' };
const RGB = { '27,79,114': 'navy', '18,58,86': 'dark', '42,120,189': 'mid', '47,128,200': 'mid', '74,150,221': 'light' };

export const recolor = (text) => {
  if (!/#[0-9a-f]{6}|rgba?\(/.test(text)) return text;
  const gradient = text.includes('gradient(');
  return text
    .replace(/#([0-9a-f]{6})([0-9a-f]{2})?(?![0-9a-zA-Z_-])/g, (all, six, alpha) => {
      const name = (gradient && IN_GRADIENT[`#${six}`]) || NAMES[`#${six}`];
      if (!name) return all;
      return alpha ? `rgba(var(--y-${name}-rgb),${(parseInt(alpha, 16) / 255).toFixed(3)})` : `var(--y-${name})`;
    })
    .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,\s*[\d.]+\s*)?\)/g, (all, r, g, b, a) => {
      const name = RGB[`${r},${g},${b}`];
      return name ? `rgba(var(--y-${name}-rgb)${a || ',1'})` : all;
    });
};

const recolorPlugin = (element) => {
  if (element.type === 'decl' && !element.return) element.value = recolor(element.value);
};

export const themeCache = createCache({ key: 'css', prepend: true, stylisPlugins: [recolorPlugin, prefixer] });

const KEY = 'dpp_colorTheme';
export const storedTheme = () => {
  try { const k = window.localStorage.getItem(KEY); return THEMES[k] ? k : 'blue'; } catch (e) { return 'blue'; }
};
export const applyTheme = (key) => {
  const name = THEMES[key] ? key : 'blue';
  const root = document.documentElement;
  Object.entries(varsOf(THEMES[name])).forEach(([k, v]) => root.style.setProperty(k, v));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEMES[name]['bar-a']);
};
const listeners = new Set();
export const chooseTheme = (key) => {
  applyTheme(key);
  try { window.localStorage.setItem(KEY, key); } catch (e) { /* this visit only */ }
  listeners.forEach((fn) => fn(key));
};
export const useColorTheme = () => {
  const [key, setKey] = React.useState(storedTheme);
  React.useEffect(() => { listeners.add(setKey); return () => listeners.delete(setKey); }, []);
  return [key, chooseTheme];
};
