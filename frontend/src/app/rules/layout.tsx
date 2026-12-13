import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/rules',
  title: 'Rules Studio & Thresholds',
  description: 'Test alert thresholds, BFIU cash limits, and trusted allowlists safely before publishing with dual approval.',
});

export default function RulesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
