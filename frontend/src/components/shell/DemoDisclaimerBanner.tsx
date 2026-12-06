'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { IS_ONPREM_MODE } from '@/lib/config/env';

function isPrivateOrLocalHost(hostname: string): boolean {
  if (!hostname) return true;
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') return true;
  if (hostname.endsWith('.local') || hostname.endsWith('.internal')) return true;
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(hostname)) return true;
  return false;
}

export const DemoDisclaimerBanner: React.FC = () => {
  const [isPrivateHost, setIsPrivateHost] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsPrivateHost(isPrivateOrLocalHost(window.location.hostname));
    }
  }, []);

  if (IS_ONPREM_MODE || isPrivateHost) {
    return (
      <aside
        aria-label="Deployment Node Status"
        className="w-full bg-surface/80 border-b border-line px-3 py-0.5 text-center text-xs text-accent-2 flex items-center justify-center gap-1.5 select-none truncate"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="truncate">
          Synthetic Data · Demo Environment — Not affiliated with BFIU, FinCEN, or AMLA
        </span>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Deployment Notice"
      className="w-full bg-surface/80 border-b border-line px-3 py-0.5 text-center text-xs text-muted flex items-center justify-center gap-1.5 select-none truncate"
    >
      <AlertCircle className="w-3.5 h-3.5 text-tier-2 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span className="truncate">
        Synthetic Data · Demo Environment — Not affiliated with BFIU, FinCEN, or AMLA
      </span>
    </aside>
  );
};
