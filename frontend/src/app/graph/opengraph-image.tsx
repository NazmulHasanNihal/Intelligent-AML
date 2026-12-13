import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Money Flow Map — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Investigate',
    title: 'Money Flow Map',
    description: 'Interactive financial transaction topology, cycle tracing, and multi-hop risk paths.',
  });
}
