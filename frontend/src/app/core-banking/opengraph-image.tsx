import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Double-Entry Ledger — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Core Ledger',
    title: 'Double-Entry Ledger',
    description: 'Idempotent posting, pending hold isolation, GL balancing, and BDT/FX rail enforcement.',
  });
}
