export interface RouteMeta {
  group: 'Monitor' | 'Investigate' | 'Report' | 'Govern' | 'Simulate';
  label: string;
  href: string;
}

export const ROUTE_BREADCRUMB_MAP: Record<string, RouteMeta> = {
  '/app': { group: 'Monitor', label: 'Overview', href: '/app' },
  '/triage': { group: 'Monitor', label: 'Alert Queue', href: '/triage' },
  '/transactions': { group: 'Monitor', label: 'Transaction Explorer', href: '/transactions' },
  '/core-banking': { group: 'Investigate', label: 'Accounts & Ledger', href: '/core-banking' },
  '/customers': { group: 'Investigate', label: 'Customer Profiles', href: '/customers' },
  '/cases': { group: 'Investigate', label: 'Cases', href: '/cases' },
  '/graph': { group: 'Investigate', label: 'Money Flow Map', href: '/graph' },
  '/screening': { group: 'Investigate', label: 'Sanctions & Watchlists', href: '/screening' },
  '/tbml': { group: 'Investigate', label: 'Trade Finance', href: '/tbml' },
  '/sar': { group: 'Report', label: 'SAR & Cash Reports', href: '/sar' },
  '/rfi': { group: 'Report', label: 'Customer Requests', href: '/rfi' },
  '/rules': { group: 'Govern', label: 'Rules & Trusted List', href: '/rules' },
  '/governance': { group: 'Govern', label: 'System Health & Log', href: '/governance' },
  '/recourse': { group: 'Govern', label: 'Sensitivity Controls', href: '/recourse' },
  '/simulation': { group: 'Simulate', label: 'Banking Simulation', href: '/simulation' },
  '/time-machine': { group: 'Simulate', label: 'Transaction Time Machine', href: '/time-machine' },
  '/stress-lab': { group: 'Simulate', label: 'AML Stress Testing', href: '/stress-lab' },
};

export function resolveRouteBreadcrumb(pathname: string): RouteMeta {
  if (ROUTE_BREADCRUMB_MAP[pathname]) {
    return ROUTE_BREADCRUMB_MAP[pathname];
  }
  const matched = Object.entries(ROUTE_BREADCRUMB_MAP).find(
    ([route]) => route !== '/app' && pathname.startsWith(`${route}/`)
  );
  return matched ? matched[1] : { group: 'Monitor', label: 'Command Center', href: '/app' };
}
