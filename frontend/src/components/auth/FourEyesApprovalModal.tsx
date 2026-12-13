'use client';

import React, { useState } from 'react';
import { AlertTriangle, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { BANKER_PERSONAS, canApproveCase } from '@/lib/auth/session';
import { JURISDICTIONS } from '@/lib/compliance/jurisdictions';
import { Button } from '@/components/ui';

export const FourEyesApprovalModal: React.FC = () => {
  const {
    isFourEyesModalOpen,
    fourEyesTargetAction,
    fourEyesTargetAccount,
    fourEyesOnApproved,
    closeFourEyesModal,
    currentBanker,
    activeJurisdiction,
    logAuditAction,
    addToast,
  } = useAppStore();

  const [checkerRole, setCheckerRole] = useState<'CCO_L3' | 'SUPERVISOR'>('CCO_L3');
  const [justificationCode, setJustificationCode] = useState('BFIU-SEC-15_FREEZE');
  const [statutoryJustification, setStatutoryJustification] = useState(
    'Independent 4-Eyes counter-verification completed against evidentiary hash chain.'
  );
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isFourEyesModalOpen) return null;

  const jur = JURISDICTIONS[activeJurisdiction];
  const checkerProfile = BANKER_PERSONAS[checkerRole];
  const isSelfApprovalViolation =
    currentBanker.id === checkerProfile.id || !canApproveCase(checkerProfile.role);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSelfApprovalViolation) {
      setError(
        '4-Eyes Violation: Initiator (Maker) cannot ratify as Checker. Switch role or select a distinct Checker.'
      );
      return;
    }

    if (!/^\d{6}$/.test(mfaCode.trim())) {
      setError('A valid 6-digit hardware/TOTP MFA verification code is required.');
      return;
    }

    if (statutoryJustification.trim().length < 12) {
      setError('Statutory rationale must contain at least 12 characters.');
      return;
    }

    await logAuditAction(
      `4EYES_APPROVED_${fourEyesTargetAction || 'HIGH_CONSEQUENCE_ACTION'}`,
      `Dual-authorized (${jur.shortCode}): ${statutoryJustification} [Reason: ${justificationCode}]`,
      fourEyesTargetAccount || 'GLOBAL_LEDGER',
      currentBanker.name,
      checkerProfile.name
    );

    addToast(
      '4-Eyes Dual Sign-Off Certified',
      `Ratified by ${currentBanker.name} (Maker) & ${checkerProfile.name} (Checker).`,
      'success'
    );

    if (fourEyesOnApproved) {
      useAppStore.setState({ fourEyesApprovedChecker: checkerProfile });
      fourEyesOnApproved();
    }
    setMfaCode('');
    closeFourEyesModal();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="four-eyes-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/75 backdrop-blur-xs p-4 select-none"
    >
      <div className="isolate w-full max-w-lg rounded-xl bg-panel border border-line shadow-elevated overflow-hidden text-fg">
        <div className="p-4 bg-tier1-crimson-bg border-b border-tier1-crimson-border flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-tier-1">
            <Lock className="w-5 h-5 shrink-0" strokeWidth={1.5} />
            <div>
              <h3 id="four-eyes-modal-title" className="font-semibold text-sm tracking-tight text-fg">
                4-Eyes Maker-Checker Cryptographic Gate
              </h3>
              <span className="text-xs font-mono text-muted">
                {jur.statutoryAct} · {jur.evidenceRule}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={closeFourEyesModal}
            aria-label="Close 4-Eyes modal"
            className="p-1.5 rounded text-muted hover:text-fg hover:bg-surface transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="p-3 rounded-lg bg-surface border border-line space-y-1">
            <span className="text-xs font-mono text-muted uppercase block">
              Target High-Consequence Action
            </span>
            <div className="flex items-center justify-between gap-2 font-mono font-semibold text-fg">
              <span>{fourEyesTargetAction?.replace(/_/g, ' ') || 'Statutory Action'}</span>
              <span className="text-tier-2 tabular-aml">
                {fourEyesTargetAccount || 'BD22-****-****-8823'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-surface border border-line">
              <span className="text-xs font-mono text-muted block mb-1">MAKER (INITIATOR)</span>
              <span className="font-semibold text-fg block truncate">{currentBanker.name}</span>
              <span className="text-xs text-muted block truncate">{currentBanker.roleTitle}</span>
            </div>

            <div className="p-3 rounded-lg bg-surface border border-line">
              <label htmlFor="checker-select" className="text-xs font-mono text-muted block mb-1">
                CHECKER (COUNTER-SIGNER)
              </label>
              <select
                id="checker-select"
                value={checkerRole}
                onChange={(e) => setCheckerRole(e.target.value as 'CCO_L3' | 'SUPERVISOR')}
                className="w-full h-10 rounded bg-panel border border-line px-2 py-1 text-base font-mono font-semibold text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <option value="CCO_L3">{BANKER_PERSONAS.CCO_L3.name}</option>
                <option value="SUPERVISOR">{BANKER_PERSONAS.SUPERVISOR.name}</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="statutory-reason-code" className="text-xs font-mono text-muted block">
              STATUTORY REASON CODE ({jur.shortCode})
            </label>
            <select
              id="statutory-reason-code"
              value={justificationCode}
              onChange={(e) => setJustificationCode(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-surface border border-line text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent text-base font-mono cursor-pointer"
            >
              {activeJurisdiction === 'BD_BFIU' && (
                <>
                  <option value="BFIU-SEC-15_FREEZE">MLPA 2012 § 15 — Emergency Account Freeze</option>
                  <option value="BFIU-SEC-25_STR">MLPA 2012 § 25 — BFIU STR-1 / goAML Filing</option>
                  <option value="BFIU-CIR-26_TBML">BFIU Circular 26 — ASYCUDA TBML Divergence</option>
                </>
              )}
              {activeJurisdiction === 'US_FINCEN' && (
                <>
                  <option value="FINCEN-31CFR-1020_SAR">31 CFR § 1020.320 — FinCEN Form 111 SAR</option>
                  <option value="OFAC-SDN-INTERDICT">OFAC SDN Administrative Freeze</option>
                </>
              )}
              {activeJurisdiction === 'EU_AMLA' && (
                <>
                  <option value="EU-6AMLD-STR">6AMLD / EU AMLR — FIU STR Submission</option>
                  <option value="EU-AI-ART14-OVERRIDE">EU AI Act Art. 14 — Human Oversight Override</option>
                </>
              )}
              <option value="FATF-REC-20_TYPOLOGY">FATF Recommendation 20 — Circular Wash Loop</option>
              <option value="RULE_WHITELIST_4EYES">Rule Studio — Verified Allowlist Publication</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="four-eyes-memo" className="text-xs font-mono text-muted block">
              SUPERVISORY RATIONALE
            </label>
            <textarea
              id="four-eyes-memo"
              rows={2}
              value={statutoryJustification}
              onChange={(e) => setStatutoryJustification(e.target.value)}
              className="w-full p-2.5 rounded-lg bg-surface border border-line text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent text-base font-mono resize-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="four-eyes-mfa" className="text-xs font-mono text-muted block">
              CHECKER 6-DIGIT MFA TOKEN
            </label>
            <div className="relative">
              <KeyRound
                className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2"
                strokeWidth={1.5}
              />
              <input
                id="four-eyes-mfa"
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit MFA (e.g. 482910)"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-surface border border-line text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent text-base font-mono tabular-aml"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-2.5 rounded-lg bg-tier1-crimson-bg border border-tier1-crimson-border text-tier-1 text-xs flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
            <Button variant="secondary" size="sm" onClick={closeFourEyesModal}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="sm" icon={ShieldCheck}>
              Sign &amp; Enforce 4-Eyes Action
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const MakerCheckerModal = FourEyesApprovalModal;
