import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'UI Design System & Styleguide',
  description: 'Internal component reference for Intelligent-AML Night Ledger and Federal Paper themes.',
  alternates: { canonical: '/styleguide' },
  openGraph: {
    title: 'UI Design System & Styleguide | Intelligent-AML',
    description: 'Internal component reference for Intelligent-AML Night Ledger and Federal Paper themes.',
    url: 'https://intelligent-aml.vercel.app/styleguide',
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function StyleguideLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
