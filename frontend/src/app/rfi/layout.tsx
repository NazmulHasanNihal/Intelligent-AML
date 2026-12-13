import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/rfi',
  title: 'Request for Information Vault',
  description: 'Anti-tipping customer document request workspace with drag-and-drop SHA-256 verification and deadline tracking.',
});

export default function RfiLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
