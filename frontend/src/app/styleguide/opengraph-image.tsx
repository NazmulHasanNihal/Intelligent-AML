import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Institutional Design System — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Design System',
    title: 'Institutional Design System',
    description: 'OKLCH single-hue surfaces, eased OKLab gradients, slashed-zero monospace, and accessible UI primitives.',
  });
}
