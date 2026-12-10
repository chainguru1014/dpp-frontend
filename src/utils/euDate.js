// Dates and times as EU readers expect them (client 2026-12-10): day before
// month, the month as a word, a 24-hour clock — "8 Dec 2026, 07:18".
// Not the browser's own format (US browsers showed "12/8/2026, 7:18 AM").
const asDate = (value) => {
  if (value == null || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};
/** "8 Dec 2026, 07:18" ('' for no or a bad date). */
export const fmtDateTime = (value) => {
  const d = asDate(value);
  return d ? `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : '';
};
/** "8 Dec 2026" ('' for no or a bad date). */
export const fmtDate = (value) => {
  const d = asDate(value);
  return d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
};
/** "8 Dec" ('' for no or a bad date). */
export const fmtDayMonth = (value) => {
  const d = asDate(value);
  return d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '';
};
