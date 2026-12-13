import { OG_IMAGE_SIZE, renderRouteOgImage } from '@/lib/seo/ogRenderer';

export const runtime = 'edge';
export const alt = 'AML Stress Testing & Research — Intelligent-AML Financial Crime Compliance Console';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return renderRouteOgImage({
    category: 'Simulate',
    title: 'AML Stress Testing & Research',
    description: 'Calibrate thresholds under extreme imbalance with 95% confidence intervals and PR baselines.',
  });
}
