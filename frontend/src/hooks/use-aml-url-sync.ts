'use client';

import { useEffect } from 'react';
import { parseAsString, parseAsStringLiteral, useQueryState, useQueryStates } from 'nuqs';
import { useAppStore } from '@/store/aml-store';
import type { JurisdictionCode } from '@/lib/compliance/jurisdictions';

const JURISDICTION_CODES = ['BD_BFIU', 'US_FINCEN', 'EU_AMLA'] as const;

/**
 * Syncs `?jurisdiction=BD_BFIU|US_FINCEN|EU_AMLA` URL parameter with Zustand store.
 */
export function useJurisdictionUrlSync() {
  const activeJurisdiction = useAppStore((s) => s.activeJurisdiction);
  const setJurisdiction = useAppStore((s) => s.setJurisdiction);

  const [urlJurisdiction, setUrlJurisdiction] = useQueryState(
    'jurisdiction',
    parseAsStringLiteral(JURISDICTION_CODES)
  );

  useEffect(() => {
    if (urlJurisdiction && urlJurisdiction !== activeJurisdiction) {
      setJurisdiction(urlJurisdiction as JurisdictionCode);
    }
  }, [urlJurisdiction, activeJurisdiction, setJurisdiction]);

  const updateJurisdiction = (next: JurisdictionCode) => {
    setJurisdiction(next);
    void setUrlJurisdiction(next);
  };

  return { activeJurisdiction, updateJurisdiction };
}

/**
 * Syncs `/triage` filters & selected alert ID (`?tier=T2&rail=SWIFT&q=...&alert=ALT-994821`).
 */
export function useTriageQueryState() {
  return useQueryStates({
    tier: parseAsString.withDefault('ALL'),
    rail: parseAsString.withDefault('ALL'),
    q: parseAsString.withDefault(''),
    alert: parseAsString.withDefault(''),
  });
}

/**
 * Syncs selected case ID (`?case=CASE-2026-0881`).
 */
export function useCaseQueryState() {
  return useQueryState('case', parseAsString.withDefault(''));
}

/**
 * Syncs `/governance` active tab (`?tab=model-card|calibration|audit|architecture`).
 */
export function useGovernanceTabQueryState() {
  return useQueryState('tab', parseAsString.withDefault('overview'));
}
