import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/graph',
  title: 'Money Flow Map',
  description: 'Interactive multi-hop transaction network explorer with cycle detection, risk filtering, and playback tracing.',
});

export default function GraphLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
