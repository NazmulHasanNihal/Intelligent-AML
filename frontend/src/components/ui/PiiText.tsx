'use client';

import React, { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAppStore } from '@/store/aml-store';

interface PiiTextProps {
  value: string;
  type?: 'account' | 'name' | 'id';
  className?: string;
}

export const PiiText: React.FC<PiiTextProps> = ({ value, type = 'account', className = '' }) => {
  const [localRevealUntil, setLocalRevealUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const logAuditAction = useAppStore((state) => state.logAuditAction);
  const addToast = useAppStore((state) => state.addToast);
  const piiRevealedUntil = useAppStore((state) => state.piiRevealedUntil);
  const remaskPii = useAppStore((state) => state.remaskPii);

  const activeUntil = Math.max(localRevealUntil, piiRevealedUntil);
  const remainingSec = activeUntil > now ? Math.ceil((activeUntil - now) / 1000) : 0;
  const isRevealed = remainingSec > 0;

  useEffect(() => {
    if (activeUntil <= Date.now()) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= activeUntil) {
        setLocalRevealUntil(0);
        if (piiRevealedUntil > 0 && current >= piiRevealedUntil) {
          remaskPii();
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [activeUntil, piiRevealedUntil, remaskPii]);

  const maskValue = (val: string): string => {
    if (!val) return '••••';
    if (type === 'account') {
      const parts = val.split('-');
      if (parts.length >= 3) {
        return `${parts[0]}-****-****-${parts[parts.length - 1]}`;
      }
      return val.length > 8
        ? `${val.substring(0, 4)}-****-****-${val.substring(val.length - 4)}`
        : '••••••••';
    }
    if (type === 'id') {
      return val.length > 6 ? `***-**-${val.substring(val.length - 4)}` : '••••••';
    }
    const names = val.split(' ');
    return names.map((n, i) => (i === 0 ? n : '***')).join(' ');
  };

  const toggleReveal = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isRevealed) {
      const expires = Date.now() + 60000;
      setNow(Date.now());
      setLocalRevealUntil(expires);
      void logAuditAction(
        'UNMASK_PII_REQUESTED',
        `Officer unmasked sensitive customer PII (${value.substring(0, 4)}***) for 60s under audited custody.`,
        value
      );
      addToast(
        'PII Access Logged (60s)',
        'Customer unmasking event appended to WORM audit ledger.',
        'info'
      );
    } else {
      setLocalRevealUntil(0);
      remaskPii();
    }
  };

  return (
    <span className={`inline-flex items-center gap-1 font-mono tabular-aml group/pii ${className}`}>
      <span className={isRevealed ? 'text-tier-2 font-semibold' : 'text-fg'}>
        {isRevealed ? value : maskValue(value)}
      </span>
      {isRevealed && (
        <span className="text-xs font-mono text-tier-2 tabular-aml">({remainingSec}s)</span>
      )}
      <button
        type="button"
        onClick={toggleReveal}
        aria-label={isRevealed ? 'Re-mask customer PII' : 'Reveal PII for 60 seconds (Audited)'}
        className="opacity-75 hover:opacity-100 min-w-[24px] min-h-[24px] inline-flex items-center justify-center p-1 rounded hover:bg-surface text-muted hover:text-fg transition-opacity cursor-pointer"
        title={isRevealed ? 'Click to re-mask customer PII' : 'Reveal PII (Audited 60s Access)'}
      >
        {isRevealed ? (
          <EyeOff className="w-3.5 h-3.5 text-tier-2" strokeWidth={1.5} />
        ) : (
          <Eye className="w-3.5 h-3.5 text-muted group-hover/pii:text-fg" strokeWidth={1.5} />
        )}
      </button>
    </span>
  );
};
