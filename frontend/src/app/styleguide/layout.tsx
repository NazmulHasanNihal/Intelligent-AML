import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'UI Design System & Institutional Styleguide',
  description: 'Internal component reference for Intelligent-AML Night Ledger and Federal Paper themes.',
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function StyleguideLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
