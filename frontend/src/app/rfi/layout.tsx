import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Bank Requests (RFI) & Document Vault',
  description: 'Audited requests for information, document verification, and correspondent bank escalation.',
  alternates: { canonical: '/rfi' },
  openGraph: {
    title: 'Bank Requests (RFI) & Document Vault | Intelligent-AML',
    description: 'Audited requests for information, document verification, and correspondent bank escalation.',
    url: 'https://intelligent-aml.vercel.app/rfi',
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function RfiLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
