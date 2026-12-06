import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Alert Queue & Decision Reasons',
  description: 'Prioritized alert queue showing clear risk reasons and supervisor approval controls.',
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function TriageLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
