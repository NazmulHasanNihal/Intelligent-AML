import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Transaction Explorer & Lifecycle Inspector',
  description: 'Filter, sort, paginate, and inspect payment rail lifecycles, AML rule attributions, and linked journals.',
  alternates: { canonical: '/transactions' },
  openGraph: {
    title: 'Transaction Explorer & Lifecycle Inspector | Intelligent-AML',
    description: 'Filter, sort, paginate, and inspect payment rail lifecycles, AML rule attributions, and linked journals.',
    url: 'https://intelligent-aml.vercel.app/transactions',
  },
  robots: { index: false, follow: false, noarchive: true },
};

export default function TransactionsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
