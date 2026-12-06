import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Core Banking & Double-Entry Ledger',
  description: 'Manage synthetic accounts, post idempotent transfers, enforce double-entry journals, and execute reversals.',
  alternates: { canonical: '/core-banking' },
  openGraph: {
    title: 'Core Banking & Double-Entry Ledger | Intelligent-AML',
    description: 'Manage synthetic accounts, post idempotent transfers, enforce double-entry journals, and execute reversals.',
    url: 'https://intelligent-aml.vercel.app/core-banking',
  },
  robots: { index: false, follow: false, noarchive: true },
};

export default function CoreBankingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
