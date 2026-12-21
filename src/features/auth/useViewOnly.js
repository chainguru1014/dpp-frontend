import { useAuth } from './AuthContext';

// The super admin sees every company's rentals, repairs, resales and
// recycling but changes none of them: only the company's own Supervisor and
// staff do (user, 2026-12-21). The server refuses such changes too.
export default function useViewOnly() {
  return !!useAuth()?.isAdmin;
}
