import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Customer Profiles, KYC & Ownership',
  description: 'Account ownership records, KYC renewal deadlines, risk ratings, and audited PII reveal.',
  alternates: { canonical: '/customers' },
  openGraph: {
    title: 'Customer Profiles, KYC & Ownership | Intelligent-AML',
    description: 'Account ownership records, KYC renewal deadlines, risk ratings, and audited PII reveal.',
    url: 'https://intelligent-aml.vercel.app/customers',
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function CustomersLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
