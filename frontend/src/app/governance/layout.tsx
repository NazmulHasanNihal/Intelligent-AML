import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'System Health & Tamper-Checked Audit Log',
  description: 'Detection safety monitoring, channel speeds, and verifiable audit history.',
  robots: {
    index: true,
    follow: true,
  },
};

export default function GovernanceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
