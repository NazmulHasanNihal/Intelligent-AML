import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'Intelligent-AML | Banking Fraud & Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Institutional AML Platform',
    title: 'Intelligent-AML | Banking Fraud & Compliance Console',
    description:
      'Conformal AML alert triage, double-entry banking digital twin, and regulator-ready BFIU workflows.',
  });
}
