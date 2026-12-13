/**
 * Build/runtime OKLab-interpolated eased multi-stop linear gradient helpers (Polish Rule 6).
 * Replaces abrupt 2-stop gradients with 10-stop cubic ease-in-out OKLab curves to eliminate
 * visible banding on dark OLED/IPS surfaces.
 */

export interface OklabStop {
  l: number;
  a: number;
  b: number;
  alpha?: number;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Generates an N-stop CSS `linear-gradient(...)` string interpolated in OKLab along
 * an ease-in-out curve. Uses 10 stops by default (range 8–12).
 */
export function buildEasedOklabGradient(
  direction: string,
  start: OklabStop,
  end: OklabStop,
  steps = 10
): string {
  const clampedSteps = Math.max(8, Math.min(12, Math.round(steps)));
  const stops: string[] = [];

  for (let i = 0; i <= clampedSteps; i++) {
    const linearT = i / clampedSteps;
    const easedT = easeInOutCubic(linearT);

    const l = start.l + (end.l - start.l) * easedT;
    const a = start.a + (end.a - start.a) * easedT;
    const b = start.b + (end.b - start.b) * easedT;
    const startAlpha = start.alpha ?? 1;
    const endAlpha = end.alpha ?? 1;
    const alpha = startAlpha + (endAlpha - startAlpha) * easedT;

    const pct = (linearT * 100).toFixed(1);
    const alphaPart = alpha < 0.999 ? ` / ${alpha.toFixed(3)}` : '';
    stops.push(`oklab(${l.toFixed(4)} ${a.toFixed(4)} ${b.toFixed(4)}${alphaPart}) ${pct}%`);
  }

  return `linear-gradient(${direction}, ${stops.join(', ')})`;
}

/**
 * Precomputed multi-stop OKLab gradient washes tied to brand hue 245 (sapphire-navy).
 * Note: For angle 245 deg in OKLCH, cos(245) ~ -0.4226, sin(245) ~ -0.9063.
 */
export const EASED_SURFACE_GRADIENTS = {
  darkHeroWash: buildEasedOklabGradient(
    '180deg',
    { l: 0.24, a: -0.022, b: -0.052, alpha: 0.28 },
    { l: 0.145, a: -0.010, b: -0.022, alpha: 0.0 },
    10
  ),
  lightHeroWash: buildEasedOklabGradient(
    '180deg',
    { l: 0.92, a: -0.008, b: -0.022, alpha: 0.55 },
    { l: 0.968, a: -0.004, b: -0.008, alpha: 0.0 },
    10
  ),
  darkCanvasScrim: buildEasedOklabGradient(
    '90deg',
    { l: 0.145, a: -0.010, b: -0.022, alpha: 0.96 },
    { l: 0.145, a: -0.010, b: -0.022, alpha: 0.0 },
    10
  ),
  darkChartAreaFill: buildEasedOklabGradient(
    '180deg',
    { l: 0.68, a: -0.065, b: -0.140, alpha: 0.32 },
    { l: 0.21, a: -0.013, b: -0.027, alpha: 0.02 },
    10
  ),
} as const;
