import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Governance & WORM Audit — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Govern',
    title: 'Governance & WORM Audit',
    description: 'Model drift monitoring, SR 11-7-aligned checks, empirical benchmarks, and SHA-256 WORM log.',
  });
}
