// One table look for the whole admin site (client 2026-12-04): a white card
// with round corners and a soft shadow, a light gray band for the column
// names in gray, and thin lines between rows. The theme gives MUI tables and
// DataGrids the band and text; these are for wrappers and hand-built tables.
export const TABLE_HEAD_BG = '#f6f8fb';
export const TABLE_HEAD_COLOR = '#5f6b78';
export const TABLE_ROW_LINE = '#eef0f2';

export const TABLE_CARD_SX = {
  bgcolor: '#fff',
  borderRadius: '24px',
  overflow: 'hidden',
  boxShadow: '0 1px 2px rgba(18,58,86,0.06)',
  border: 0,
};

// A table inside another white card gets a thin outline instead of a shadow.
export const TABLE_CARD_NESTED_SX = { ...TABLE_CARD_SX, boxShadow: 'none', border: '1px solid #e6ebf1' };

// Column-name row of a hand-built (grid) table.
export const TABLE_HEAD_SX = { bgcolor: TABLE_HEAD_BG, color: TABLE_HEAD_COLOR, fontSize: 14, fontWeight: 400, px: 2, py: 1.25 };

// DataGrid row and column-name heights everywhere, so each page can work out
// how many rows fit its window (client 2026-12-09: no space under tables).
export const GRID_ROW_H = 52;
export const GRID_HEAD_H = 52;
