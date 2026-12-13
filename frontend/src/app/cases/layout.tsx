import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/cases',
  title: 'Case Investigation Dockets',
  description: 'End-to-end AML case management, SLA milestone tracking, evidence chains, and 4-eyes supervisor sign-off.',
});

export default function CasesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
