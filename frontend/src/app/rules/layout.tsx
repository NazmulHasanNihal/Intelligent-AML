import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Detection Rules & Threshold Controls',
  description: 'Manage transaction detection thresholds, test alert impact, and configure reporting boundaries.',
  alternates: { canonical: '/rules' },
  openGraph: {
    title: 'Detection Rules & Threshold Controls | Intelligent-AML',
    description: 'Manage transaction detection thresholds, test alert impact, and configure reporting boundaries.',
    url: 'https://intelligent-aml.vercel.app/rules',
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function RulesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
