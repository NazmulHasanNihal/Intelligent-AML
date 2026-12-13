import { ImageResponse } from 'next/og';

export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

export function renderRouteOgImage({
  category,
  title,
  description,
  badge = 'SYNTHETIC BANKING COMPLIANCE SANDBOX',
}: {
  category: string;
  title: string;
  description: string;
  badge?: string;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: '#090e1c',
          color: '#eff3fb',
          fontFamily: 'system-ui, sans-serif',
          border: '1px solid #243356',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: '#162447',
                border: '1.5px solid #4b83f2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '18px',
                fontWeight: 700,
                color: '#7da8fa',
              }}
            >
              IA
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '20px', fontWeight: 700, letterSpacing: '-0.02em', color: '#eff3fb' }}>
                INTELLIGENT-AML
              </span>
              <span style={{ fontSize: '13px', fontWeight: 600, letterSpacing: '0.1em', color: '#7da8fa' }}>
                FINANCIAL CRIME INTELLIGENCE PLATFORM
              </span>
            </div>
          </div>

          <div
            style={{
              padding: '8px 16px',
              borderRadius: '9999px',
              background: '#111b33',
              border: '1px solid #2e4270',
              fontSize: '13px',
              fontWeight: 600,
              color: '#9bb5ec',
            }}
          >
            {category.toUpperCase()}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '960px' }}>
          <div
            style={{
              fontSize: '52px',
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: '-0.025em',
              color: '#f4f7fd',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: '24px',
              lineHeight: 1.4,
              color: '#9db0d9',
            }}
          >
            {description}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #1e2d4f',
            paddingTop: '24px',
            fontSize: '16px',
            color: '#7d93c4',
          }}
        >
          <span>{badge}</span>
          <span>https://intelligent-aml.vercel.app</span>
        </div>
      </div>
    ),
    OG_IMAGE_SIZE
  );
}
