import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Sanctions & PEP Screening — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Investigate',
    title: 'Sanctions & PEP Screening',
    description: 'Side-by-side candidate corroboration across OFAC, UN, EU, UK, and BFIU feeds.',
  });
}
