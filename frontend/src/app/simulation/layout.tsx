import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Banking Simulation Control Center',
  description: 'Configure synthetic bank scale, payment channels, 25 AML typologies, and streaming telemetry.',
  alternates: { canonical: '/simulation' },
  openGraph: {
    title: 'Banking Simulation Control Center | Intelligent-AML',
    description: 'Configure synthetic bank scale, payment channels, 25 AML typologies, and streaming telemetry.',
    url: 'https://intelligent-aml.vercel.app/simulation',
  },
  robots: { index: false, follow: false, noarchive: true },
};

export default function SimulationLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
