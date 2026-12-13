import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/governance',
  title: 'Governance & WORM Audit',
  description:
    'System health observability, SR 11-7-aligned model controls, Bangladesh Bank BFIU mapping, research benchmarks, and verifiable audit history.',
});

export default function GovernanceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
