import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Customer 360 Intelligence — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Investigate',
    title: 'Customer 360 Intelligence',
    description: 'UBO shareholding graphs, expected vs actual turnover, and KYC status dossiers.',
  });
}
