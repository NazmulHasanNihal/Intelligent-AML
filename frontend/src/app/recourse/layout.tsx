import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/recourse',
  title: 'Recourse & Sensitivity Lab',
  description: 'Internal conformal tier boundary explorer, feature sensitivity sliders, and anti-tipping webhook testing.',
});

export default function RecourseLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
