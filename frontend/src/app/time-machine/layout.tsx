import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/time-machine',
  title: 'Transaction Time Machine',
  description: 'Deterministic forensic ledger replay reconstructing historical balance trajectories, pre/post shifts, and alerts.',
});

export default function TimeMachineLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
