import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Trade Finance Checks & Price Divergence',
  description: 'UN Comtrade unit-price checks, customs bill verification, and maritime route screening.',
  alternates: { canonical: '/tbml' },
  openGraph: {
    title: 'Trade Finance Checks & Price Divergence | Intelligent-AML',
    description: 'UN Comtrade unit-price checks, customs bill verification, and maritime route screening.',
    url: 'https://intelligent-aml.vercel.app/tbml',
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function TbmlLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
