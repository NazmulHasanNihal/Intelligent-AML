import type { Metadata } from 'next';

const allowAudit = process.env.ALLOW_PUBLIC_AUDIT !== 'false';

export const metadata: Metadata = {
  title: 'Overview & Live Payment Monitoring',
  description: 'Real-time payment monitoring, risk decisions, and team response tracking.',
  robots: allowAudit
    ? {
        index: true,
        follow: true,
      }
    : {
        index: false,
        follow: false,
        noarchive: true,
      },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
