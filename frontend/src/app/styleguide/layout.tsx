import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/styleguide',
  title: 'Institutional Design System',
  description: 'OKLCH single-hue design tokens, accessible UI primitives, typography scale, and contrast benchmarks.',
});

export default function StyleguideLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
