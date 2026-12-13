import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Banking Simulation Control Center — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Simulate',
    title: 'Banking Simulation Control Center',
    description: 'Configure institutional scale, MFS limits, and inject 25 reproducible AML typologies.',
  });
}
