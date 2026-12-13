import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/customers',
  title: 'Customer 360 Intelligence',
  description: 'Beneficial ownership hierarchies, KYC review schedules, turnover deviation, and customer risk ratings.',
});

export default function CustomersLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
