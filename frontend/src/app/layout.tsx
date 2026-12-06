import type { Metadata } from 'next';
import { Inter, IBM_Plex_Mono, Noto_Sans_Bengali } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers/AppProviders';
import { AppShellWrapper } from '@/components/shell/AppShellWrapper';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-ibm-plex-mono',
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ['bengali', 'latin'],
  display: 'swap',
  variable: '--font-bengali',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://intelligent-aml.vercel.app'),
  title: {
    default: 'Intelligent-AML | Banking Fraud & Compliance Console',
    template: '%s | Intelligent-AML'
  },
  description: 'Simple, fast anti-money laundering monitoring and alert triage for banks and payment networks.',
  alternates: { canonical: '/' },
  keywords: ['AML', 'Anti-Money Laundering', 'Bank Compliance', 'Fraud Monitoring', 'KYC', 'Sanctions Screening'],
  authors: [{ name: 'Intelligent-AML Engineering & Research' }],
  creator: 'Intelligent-AML Platform',
  icons: {
    icon: [
      { url: '/brand/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico' },
    ],
    apple: '/brand/app-icon.svg',
  },
  openGraph: {
    title: 'Intelligent-AML | Banking Fraud & Compliance Console',
    description: 'Cut false AML alerts by 84% without missing real financial crime.',
    url: 'https://intelligent-aml.vercel.app',
    siteName: 'Intelligent-AML',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Intelligent-AML | Banking Fraud & Compliance Console',
    description: 'Cut false AML alerts by 84% without missing real financial crime.',
  },
  robots: {
    index: true,
    follow: true,
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Intelligent-AML',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, Linux (Air-Gapped Kubernetes)',
    description: 'Simple, fast anti-money laundering monitoring and alert triage for banks.',
    softwareVersion: 'v3.5',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Intelligent-AML Platform',
      url: 'https://intelligent-aml.vercel.app',
    },
  };

  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`dark ${inter.variable} ${ibmPlexMono.variable} ${notoSansBengali.variable} overflow-x-hidden w-full max-w-full`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-canvas text-fg font-sans antialiased selection:bg-accent/25 selection:text-fg overflow-x-hidden w-full max-w-full">
        <AppProviders>
          <AppShellWrapper>
            {children}
          </AppShellWrapper>
        </AppProviders>
      </body>
    </html>
  );
}
