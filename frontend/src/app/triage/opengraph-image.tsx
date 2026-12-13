import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Alert Queue — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Monitor',
    title: 'Alert Queue',
    description: 'Conformal Tier 1 holds and Tier 2 analyst reviews with burst timeline and subgraph evidence.',
  });
}
