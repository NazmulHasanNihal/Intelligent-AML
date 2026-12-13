import type { Metadata } from 'next';

export const SITE_URL = 'https://intelligent-aml.vercel.app';

export interface RouteMetadataInput {
  path: string;
  title: string;
  description: string;
  indexable?: boolean;
}

/**
 * Single metadata factory (Rule 2): guarantees identical title, og:title, and twitter:title,
 * explicit canonical URL, non-empty per-route 1200x630 openGraph/twitter image, and robots control.
 */
export function buildRouteMetadata({
  path,
  title,
  description,
  indexable = false,
}: RouteMetadataInput): Metadata {
  const normalizedPath = path === '/' ? '/' : path.startsWith('/') ? path : `/${path}`;
  const fullTitle = title.includes('Intelligent-AML') ? title : `${title} | Intelligent-AML`;
  const imagePath = normalizedPath === '/' ? '/opengraph-image' : `${normalizedPath}/opengraph-image`;
  const imageAlt = `${title} — Intelligent-AML Financial Crime Compliance Console`;

  return {
    title: normalizedPath === '/' ? fullTitle : title,
    description,
    alternates: {
      canonical: normalizedPath,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: `${SITE_URL}${normalizedPath}`,
      siteName: 'Intelligent-AML',
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: imagePath,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [
        {
          url: imagePath,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: false, noarchive: true },
  };
}
