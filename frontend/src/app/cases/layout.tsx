import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Investigation Cases',
  description: 'Complete case files with preserved evidence and dual-approval sign-off for regulatory reporting.',
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function CasesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
