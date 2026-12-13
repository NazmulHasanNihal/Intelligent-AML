import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Trade Finance Intelligence — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Investigate',
    title: 'Trade Finance Intelligence',
    description: 'MT700 documentary credits, ASYCUDA customs comparison, and commodity price discrepancy triage.',
  });
}
