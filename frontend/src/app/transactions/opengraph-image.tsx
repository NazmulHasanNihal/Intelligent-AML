import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Transaction Explorer — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Monitor',
    title: 'Transaction Explorer',
    description: 'Trace cross-rail clearing lifecycles across BD-RTGS, BEFTN, NPSB, MFS, and SWIFT.',
  });
}
