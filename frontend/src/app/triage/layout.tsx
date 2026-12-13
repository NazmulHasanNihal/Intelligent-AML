import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/triage',
  title: 'Alert Queue',
  description: 'Prioritized analyst triage workspace with conformal holds, burst timeline analysis, and 4-eyes escalation.',
});

export default function TriageLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
