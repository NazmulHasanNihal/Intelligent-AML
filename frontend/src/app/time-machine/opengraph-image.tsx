import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Transaction Time Machine — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Simulate',
    title: 'Transaction Time Machine',
    description: 'Scrub virtual ledger time to inspect net cashflows, ticket shifts, and triggered alerts.',
  });
}
