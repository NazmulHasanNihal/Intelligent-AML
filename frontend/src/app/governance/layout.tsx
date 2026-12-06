import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'System Health & Tamper-Checked Audit Log',
  description: 'Detection safety monitoring, simulated channel latency, SR 11-7 controls, and verifiable audit history.',
  alternates: { canonical: '/governance' },
  openGraph: {
    title: 'System Health & Tamper-Checked Audit Log | Intelligent-AML',
    description: 'Detection safety monitoring, simulated channel latency, SR 11-7 controls, and verifiable audit history.',
    url: 'https://intelligent-aml.vercel.app/governance',
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function GovernanceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
