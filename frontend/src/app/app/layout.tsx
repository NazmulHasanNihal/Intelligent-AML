import type { Metadata } from 'next';

const BASE_URL = 'https://intelligent-aml.vercel.app';

export const metadata: Metadata = {
  title: 'Overview & Live Payment Monitoring',
  description: 'Real-time payment monitoring, risk decisions, and team response tracking (synthetic demo environment).',
  alternates: { canonical: '/app' },
  openGraph: {
    title: 'Overview & Live Payment Monitoring | Intelligent-AML',
    description: 'Real-time payment monitoring, risk decisions, and team response tracking.',
    url: `${BASE_URL}/app`,
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
