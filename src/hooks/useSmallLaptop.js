import useMediaQuery from '@mui/material/useMediaQuery';

// Small laptops: the CEO's 1280 x 720, up to 1366 wide (client 2026-12-05).
// Pages show fewer rows per page and tighter layouts so they fit with no
// scrolling. Plain width (no pointer test), as the dashboard.
export const SMALL_LAPTOP_QUERY = '(max-width:1366px)';
export const SMALL_LAPTOP_MEDIA = `@media ${SMALL_LAPTOP_QUERY}`;

export default function useSmallLaptop() {
  return useMediaQuery(SMALL_LAPTOP_QUERY);
}
