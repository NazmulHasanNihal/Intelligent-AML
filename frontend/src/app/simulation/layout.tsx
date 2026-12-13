import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/simulation',
  title: 'Banking Simulation Control Center',
  description: 'Synthetic bank traffic control center with 25 reproducible AML typologies, BDT/FX clearing, and seed tuning.',
});

export default function SimulationLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
