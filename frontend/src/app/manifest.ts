import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Intelligent-AML | Enterprise AML Compliance OS',
    short_name: 'Intelligent-AML',
    description:
      'Air-gap-ready AML compliance, conformal risk triage, TBML forensics, and tamper-evident WORM audit OS.',
    start_url: '/',
    display: 'standalone',
    background_color: '#070A12',
    theme_color: '#10B981',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/favicon.ico',
        sizes: '32x32',
        type: 'image/x-icon',
      },
    ],
  };
}
