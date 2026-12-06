import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Transaction Time Machine & Deterministic Replay',
  description: 'Replay stored banking transactions chronologically to reconstruct pre-event vs post-event behavior and alert triggers.',
  alternates: { canonical: '/time-machine' },
  openGraph: {
    title: 'Transaction Time Machine | Intelligent-AML',
    description: 'Replay stored banking transactions chronologically to reconstruct pre-event vs post-event behavior and alert triggers.',
    url: 'https://intelligent-aml.vercel.app/time-machine',
  },
  robots: { index: false, follow: false, noarchive: true },
};

export default function TimeMachineLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
