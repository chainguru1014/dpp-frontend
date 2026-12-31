import { useCallback, useEffect, useState } from 'react';
import useLive from '../../utils/useLive';
import { BarTabs } from '../../components/PageHeader';
import { secondLifeApi, DONE } from './secondLifeApi';
import { rentalApi } from '../rental/rentalApi';

// Requests (client 2026-12-31): everything consumers ask for in one page with
// four tabs. Repair, Buy back and Recycle are the page 'serviceRequests',
// Rent is the page 'rentals'; the tabs join them.
const KINDS = [['repair', 'Repair'], ['resell', 'Buy back'], ['recycle', 'Recycle'], ['rent', 'Rent']];

// The tab to show when 'serviceRequests' opens: the one last seen there, or
// Repair when it is opened from the menu.
let current = 'repair';
export const startRequestsAt = (kind) => { current = kind; };
export const requestsKind = () => current;

/** How many requests are still open on each tab. */
export function useRequestCounts(token) {
  const [counts, setCounts] = useState({});
  const load = useCallback(async () => {
    const [service, rental] = await Promise.all([secondLifeApi.requests(token, { kind: 'repair', open: true, limit: 1 }), rentalApi.summary(token)]);
    const open = (stages) => Object.entries(stages || {}).reduce((n, [stage, x]) => (DONE.includes(stage) ? n : n + x), 0);
    setCounts({
      ...(service.ok ? Object.fromEntries(['repair', 'resell', 'recycle'].map((k) => [k, open(service.data.counts?.[k])])) : {}),
      ...(rental.ok ? { rent: rental.data.rentals.requests + rental.data.rentals.extensionAsked } : {}),
    });
  }, [token]);
  useEffect(() => { load(); }, [load]);
  useLive(load);
  return counts;
}

export function RequestTabs({ token, value, onChange }) {
  const counts = useRequestCounts(token);
  return <BarTabs dense value={value} onChange={onChange} label="Requests" tabs={KINDS.map(([k, label]) => [k, label, counts[k]])} />;
}
