import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Case Investigation Dockets — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Investigate',
    title: 'Case Investigation Dockets',
    description: 'Structured case progression, evidence hashes, investigator notes, and dual ratification.',
  });
}
