import type { Metadata } from 'next';
import { buildRouteMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildRouteMetadata({
  path: '/core-banking',
  title: 'Double-Entry Ledger',
  description: 'Atomic general ledger posting engine enforcing debit-credit parity, idempotency, and Bangladesh Bank rail rules.',
});

export default function CoreBankingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
