# /design-sync notes — Yometel DPP admin site

Target (since 2026-12-16): the Design System artifact "Yometel DPP Admin (2026-12)"
in Claude, recorded in `.design-sync/artifact.json`. The old claude.ai/design
project (projectId in config.json) closed with standalone Claude Design on
2026-12-14 and is no longer reachable from Claude Code.

## How this repo syncs
- CRA app, no Storybook, no package build: `.design-sync/build-ds.mjs` (the
  `buildCmd`) bundles `.design-sync/kit/index.js` with esbuild (JSX in .js,
  images inlined, `process.env` defined empty so REACT_APP_* fall back to the
  hosted defaults) into `.design-sync/.cache/pkg`, plus tsc declarations
  (allowJs, loosely typed). Then the converter runs on that package:
  `bash .design-sync/sync.sh` with `DS_NODE` set to a Node 20 binary (on this
  PC `$APPDATA/nvm/v20.18.1/node.exe`).
- Final/driver run: `node .design-sync/build-ds.mjs` then
  `node .ds-sync/resync.mjs --config .design-sync/config.json --node-modules ./node_modules --entry ./.design-sync/.cache/pkg/dist/index.js --out ./ds-bundle [--remote .design-sync/.cache/remote-sync.json]`.
- `.ds-sync` needs `typescript` installed next to esbuild/ts-morph/playwright
  (the build script runs tsc from there).
- React stays external via the `react-external` wrapper plugin (CommonJS deps
  require('react')).
- `kit/icons.js` re-exports every MUI icon the site imports (collected by a
  one-off scan of src/); refresh it when pages start using new icons.
  Exported as the `Icons` namespace, excluded from cards with the MUI parts
  via `componentSrcMap: null`.
- `cssEntry` is `.design-sync/theme.css` (copied into the package by build-ds;
  cssEntry must live inside the package). It holds the MUI theme's values as
  CSS custom properties (copied by hand from src/theme.js - the theme is JS,
  so without this the artifact's Colors/Type pages are empty) plus the
  Poppins import index.html still loads. The theme itself uses the system
  font stack (SF Pro / Segoe UI), not Poppins.
- QR components take `identifer` as `{ type, serial }[]` (not a string);
  hand-written contracts in `config.dtsPropsFor`.
- Groups come from `docsMap` stubs in `.design-sync/groups/*.md`.

- Run everything with Node 20: `$APPDATA/nvm/v20.18.1/node.exe` (system node
  on this PC is 18).
- PageHeader no longer draws a title, icon or description: the shell's top
  bar shows the title (reportBarTitle) and, at >=1024px, its buttons and tabs
  portal into #toolbar-actions / #toolbar-tabs. Outside the shell (previews)
  they render inline. Same for BarTabs and BrandPickerGrid's search.
- Wide components use single cards with a viewport (FilterBar, ProductBar
  1100x240; BrandPickerGrid 1280x720); thin ones use column cards.
- Demo data in previews: brand logos `brand-<key>-logo.png` and product photos
  `bg-camel-overcoat-1.jpg` from api.innosynch.com/files.

## Left out on purpose
- PrintModal / PrintDialog: `@react-pdf/renderer` resolves Node builds (fs,
  zlib, stream) and won't bundle for the browser. Stat (its figure tile) ships.
- RegisterIdentifierPanel: needs AuthProvider + live API.
- The admin page shell (AppBar + Drawer) lives inside pages/index.js, not a
  reusable component; designs compose it from the exported MUI AppBar/Drawer.

## Floor cards (not authored)
- GlobalLoadingBar: only shows while axios requests are in flight.

## Known render warns
- MessageDialog: the primary button is captured with its autofocus ring (looks
  lighter); that is the real component's focus state.

## Re-sync risks
- `.design-sync/theme.css` duplicates src/theme.js values: after a theme
  change, update it (colours, radii, sizes) or the tokens page goes stale.
- conventions.md (the README header) describes the look of 2026-12-16
  (navy/gray only, 300 weight, 24px cards, 44px buttons, title in top bar).
- Previews load product photos from the live API (api.innosynch.com/files/...,
  demo "Shirt Jacket"); deleting those files empties the photo cells.
- The admin theme (src/theme.js) is the whole look; theme edits change every
  card but don't invalidate grades — eyeball the contact sheets after one.
- `process.env` is defined as `{}` in the bundle: anything reading a
  REACT_APP_* variable gets its hard-coded default (hosted URLs).
