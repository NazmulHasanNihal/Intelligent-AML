import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AML Stress Testing & Threshold Lab',
  description: 'Evaluate rule & risk thresholds across synthetic typology mixes measuring Precision, Recall, F1, PR-AUC, and ROC-AUC.',
  alternates: { canonical: '/stress-lab' },
  openGraph: {
    title: 'AML Stress Testing Lab | Intelligent-AML',
    description: 'Evaluate rule & risk thresholds across synthetic typology mixes measuring Precision, Recall, F1, PR-AUC, and ROC-AUC.',
    url: 'https://intelligent-aml.vercel.app/stress-lab',
  },
  robots: { index: false, follow: false, noarchive: true },
};

export default function StressLabLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
