import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Executive Overview — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Monitor',
    title: 'Executive Overview',
    description: 'Unified AML surveillance KPIs, SLA posture, and synchronized payment stream monitoring.',
  });
}
