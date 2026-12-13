import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/transactions',
  title: 'Transaction Explorer',
  description: 'Inspect multi-rail clearing states, FX rates, double-entry references, and typology flags.',
});

export default function TransactionsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
