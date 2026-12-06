import type { Metadata } from 'next';

const BASE_URL = 'https://intelligent-aml.vercel.app';

export const metadata: Metadata = {
  title: 'Internal Sensitivity Controls',
  description: 'Internal-only threshold tuning and customer notice guardrails (never shared with customers).',
  alternates: { canonical: '/recourse' },
  openGraph: {
    title: 'Internal Sensitivity Controls | Intelligent-AML',
    description: 'Internal-only threshold tuning and customer notice guardrails (never shared with customers).',
    url: `${BASE_URL}/recourse`,
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function RecourseLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
