import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Rules Studio & Thresholds — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Govern',
    title: 'Rules Studio & Thresholds',
    description: 'Safe-mode AML rule replay, BFIU CTR thresholds, and 4-eyes trusted list control.',
  });
}
