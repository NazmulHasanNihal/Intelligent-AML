import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Investigation Cases & Dual Sign-Off',
  description: 'Complete case files with preserved evidence and dual-approval sign-off for regulatory reporting.',
  alternates: { canonical: '/cases' },
  openGraph: {
    title: 'Investigation Cases & Dual Sign-Off | Intelligent-AML',
    description: 'Complete case files with preserved evidence and dual-approval sign-off for regulatory reporting.',
    url: 'https://intelligent-aml.vercel.app/cases',
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function CasesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
