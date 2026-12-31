import React from 'react';
import { BarTabs } from '../../components/PageHeader';
import { useRequestCounts } from './requestStore';

// Requests (client 2026-12-31): everything consumers ask for in one page with
// four tabs. Repair, Buy back and Recycle are the page 'serviceRequests',
// Rent is the page 'rentals'; the tabs join them.
const KINDS = [['repair', 'Repair'], ['resell', 'Buy back'], ['recycle', 'Recycle'], ['rent', 'Rent']];

// The tab to show when 'serviceRequests' opens: the one last seen there, or
// Repair when it is opened from the menu.
let current = 'repair';
export const startRequestsAt = (kind) => { current = kind; };
export const requestsKind = () => current;

export function RequestTabs({ token, value, onChange }) {
  const counts = useRequestCounts(token);
  return <BarTabs dense value={value} onChange={onChange} label="Requests" tabs={KINDS.map(([k, label]) => [k, label, counts[k]])} />;
}
