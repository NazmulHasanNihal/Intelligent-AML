import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'STR / SAR & Cash Reporting Filings',
  description: 'goAML v4.2 XML filing workbench with mandatory supporting attachments and anti-tipping-off controls.',
  alternates: { canonical: '/sar' },
  openGraph: {
    title: 'STR / SAR & Cash Reporting Filings | Intelligent-AML',
    description: 'goAML v4.2 XML filing workbench with mandatory supporting attachments and anti-tipping-off controls.',
    url: 'https://intelligent-aml.vercel.app/sar',
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function SarLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
