import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/sar',
  title: 'SAR / STR / CTR Reporting',
  description: 'Structured suspicious transaction and cash threshold reporting workflow with dual approval and simulated XML export.',
});

export default function SarLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
