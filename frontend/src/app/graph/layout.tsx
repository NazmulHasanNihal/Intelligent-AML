import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Money Flow Map & Connected Accounts',
  description: 'Interactive map of connected accounts, transfer chains, and suspicious loops.',
  alternates: { canonical: '/graph' },
  openGraph: {
    title: 'Money Flow Map & Connected Accounts | Intelligent-AML',
    description: 'Interactive map of connected accounts, transfer chains, and suspicious loops.',
    url: 'https://intelligent-aml.vercel.app/graph',
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function GraphLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
