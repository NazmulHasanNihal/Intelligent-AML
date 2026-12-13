import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Request for Information Vault — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Report',
    title: 'Request for Information Vault',
    description: 'Customer document requests, anti-tipping scanner, and SHA-256 file verification.',
  });
}
