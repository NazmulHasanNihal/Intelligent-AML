import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/app',
  title: 'Executive Overview',
  description: 'Unified AML surveillance overview, conformal risk tier telemetry, and live payment simulation metrics.',
});

export default function AppOverviewLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
