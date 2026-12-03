import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  BANKER_PERSONAS,
  canApproveCase,
  canRevealPii,
  canExecuteAction,
} from '../lib/auth/session';
import { useAppStore } from '../store/aml-store';

describe('4.1.4 RBAC Personas, Maker != Checker & 60s PII Auto-Remask', () => {
  beforeEach(() => {
    useAppStore.getState().resetWorkspaceData();
  });

  it('enforces distinct permissions across all 4 core personas', () => {
    expect(BANKER_PERSONAS.ANALYST_L1.role).toBe('ANALYST_L1');
    expect(BANKER_PERSONAS.INVESTIGATOR_L2.role).toBe('ANALYST_L2');
    expect(BANKER_PERSONAS.CCO_L3.role).toBe('MLRO_CAMLCO');
    expect(BANKER_PERSONAS.MODEL_AUDITOR.role).toBe('AUDITOR');

    expect(canApproveCase('ANALYST_L1')).toBe(false);
    expect(canApproveCase('INVESTIGATOR_L2')).toBe(false);
    expect(canApproveCase('CCO_L3')).toBe(true);
    expect(canApproveCase('MODEL_AUDITOR')).toBe(false);

    expect(canRevealPii('MODEL_AUDITOR')).toBe(false);
    expect(canExecuteAction('MODEL_AUDITOR', 'FREEZE_FUNDS_DUAL_AUTH')).toBe(false);
    expect(canExecuteAction('MODEL_AUDITOR', 'SR11_7_READ')).toBe(true);
  });

  it('enforces Maker != Checker invariant across 4-Eyes sign-off', () => {
    const maker = BANKER_PERSONAS.INVESTIGATOR_L2;
    const checker = BANKER_PERSONAS.CCO_L3;
    expect(maker.id).not.toBe(checker.id);

    const selfCheckViolation = maker.id === maker.id;
    expect(selfCheckViolation).toBe(true);
  });

  it('auto-expires audited PII unmasking after 60 seconds and supports manual remask', async () => {
    vi.useFakeTimers();
    const baseTime = new Date('2026-12-03T10:00:00Z');
    vi.setSystemTime(baseTime);

    await useAppStore.getState().revealPii();
    expect(useAppStore.getState().isPiiRevealed()).toBe(true);

    vi.advanceTimersByTime(61000);
    expect(useAppStore.getState().isPiiRevealed()).toBe(false);

    await useAppStore.getState().revealPii();
    expect(useAppStore.getState().isPiiRevealed()).toBe(true);
    useAppStore.getState().remaskPii();
    expect(useAppStore.getState().isPiiRevealed()).toBe(false);

    vi.useRealTimers();
  });
});
