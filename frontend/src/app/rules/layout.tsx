import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Rules & Customer Requests',
  description: 'Manage detection limits, test changes before saving, and review clear next steps for customers.',
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default function RulesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
