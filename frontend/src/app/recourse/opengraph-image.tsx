import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Recourse & Sensitivity Lab — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Govern',
    title: 'Recourse & Sensitivity Lab',
    description: 'Internal feature sensitivity exploration and conformal boundary verification.',
  });
}
