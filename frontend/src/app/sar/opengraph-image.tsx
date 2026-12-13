import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'SAR / STR / CTR Reporting — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Report',
    title: 'SAR / STR / CTR Reporting',
    description: 'Guided BFIU STR-1 / FinCEN narrative builder with dual control approval tracking.',
  });
}
