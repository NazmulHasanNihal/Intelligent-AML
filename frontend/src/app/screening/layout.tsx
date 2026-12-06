import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sanctions, PEP & Entity Screening',
  description: 'Multi-algorithm entity screening across OFAC SDN, UN Consolidated, EU, UK, and domestic watchlists.',
  alternates: { canonical: '/screening' },
  openGraph: {
    title: 'Sanctions, PEP & Entity Screening | Intelligent-AML',
    description: 'Multi-algorithm entity screening across OFAC SDN, UN Consolidated, EU, UK, and domestic watchlists.',
    url: 'https://intelligent-aml.vercel.app/screening',
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function ScreeningLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
