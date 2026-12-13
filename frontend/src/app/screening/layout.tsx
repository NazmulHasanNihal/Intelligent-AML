import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/screening',
  title: 'Sanctions & PEP Screening',
  description: 'Multi-list sanctions, PEP, and adverse media entity resolution with attribute conflict comparison.',
});

export default function ScreeningLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
