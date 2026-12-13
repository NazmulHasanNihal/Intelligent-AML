import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/stress-lab',
  title: 'AML Stress Testing & Research',
  description: 'Benchmark class-imbalanced AML thresholds with bootstrap confidence intervals, PR curves, and saved runs.',
});

export default function StressLabLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
