import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/tbml',
  title: 'Trade Finance Intelligence',
  description: 'SWIFT MT700 documentary credit analysis, HS-code unit price benchmarking, and shipping route discrepancy checks.',
});

export default function TbmlLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
