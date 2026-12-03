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
        className="w-full bg-surface border-b border-line px-3 sm:px-4 py-1 text-center text-xs font-mono text-accent-2 flex items-center justify-center gap-2 select-none z-50"
      >
        <ShieldCheck className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={1.5} aria-hidden="true" />
        <span>
          DEPLOYMENT: AIR-GAP INTRANET NODE · Zero External Egress
        </span>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Deployment Notice"
      className="w-full bg-surface border-b border-line px-3 sm:px-4 py-1 text-center text-xs font-mono text-muted flex items-center justify-center gap-2 select-none z-50"
    >
      <AlertCircle className="w-3.5 h-3.5 text-tier-2 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span>
        DEPLOYMENT: CLOUD SANDBOX (AIR-GAP READY) · Synthetic institutional telemetry
      </span>
    </aside>
  );
};
