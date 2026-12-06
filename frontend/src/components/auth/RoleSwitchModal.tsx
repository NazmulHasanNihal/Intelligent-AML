'use client';

import React from 'react';
import { RotateCcw, UserCheck, X } from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { BANKER_PERSONAS, BankingRole } from '@/lib/auth/session';
import { formatEnumLabel } from '@/lib/compliance/labels';
import { Button } from '@/components/ui';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { motion } from 'motion/react';
import { MOTION_PRESETS } from '@/lib/motion';

const PRIMARY_ROLES: BankingRole[] = [
  'ANALYST_L1',
  'INVESTIGATOR_L2',
  'SUPERVISOR',
  'CCO_L3',
  'MODEL_AUDITOR',
];

export const RoleSwitchModal: React.FC = () => {
  const {
    isRoleModalOpen,
    setRoleModalOpen,
    currentBanker,
    switchBankerRole,
    resetWorkspaceData,
  } = useAppStore();

  if (!isRoleModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-switch-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 select-none"
    >
      <motion.div
        {...MOTION_PRESETS.modal}
        className="w-full max-w-xl rounded-xl bg-panel border border-line shadow-2xl overflow-hidden text-fg"
      >
        <div className="p-4 bg-surface border-b border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo variant="symbol" size={32} animated={false} />
            <div>
              <h3 id="role-switch-title" className="font-semibold text-sm tracking-tight text-fg">
                Officer Persona &amp; RBAC Delegation
              </h3>
              <span className="text-xs font-mono text-muted">
                4-Eyes Role Matrix (Maker, Investigator, Checker, Read-Only Auditor)
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRoleModalOpen(false)}
            aria-label="Close persona switcher"
            className="p-1.5 rounded text-muted hover:text-fg hover:bg-panel-raised transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-4 space-y-2.5 font-mono text-xs max-h-[65vh] overflow-y-auto">
          {PRIMARY_ROLES.map((roleKey) => {
            const persona = BANKER_PERSONAS[roleKey];
            const isCurrent =
              currentBanker.id === persona.id || currentBanker.role === roleKey;

            return (
              <button
                key={roleKey}
                type="button"
                onClick={() => {
                  switchBankerRole(roleKey);
                  setRoleModalOpen(false);
                }}
                className={`w-full text-left p-3 rounded-lg border cursor-pointer transition-all ${
                  isCurrent
                    ? 'bg-accent/10 border-accent ring-1 ring-accent/40'
                    : 'bg-surface hover:bg-panel-raised border-line'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-accent/20 border border-accent/40 text-accent font-bold text-xs flex items-center justify-center shrink-0">
                      {persona.avatar}
                    </div>
                    <div>
                      <span className="font-semibold text-fg text-xs block">{persona.name}</span>
                      <span className="text-xs text-muted block">{persona.roleTitle}</span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-semibold shrink-0 ${
                      isCurrent
                        ? 'bg-accent text-accent-fg'
                        : 'bg-panel text-muted border border-line'
                    }`}
                  >
                    {isCurrent ? 'ACTIVE' : formatEnumLabel(roleKey)}
                  </span>
                </div>

                <div className="mt-2 pt-2 border-t border-line/60 flex flex-wrap gap-1">
                  {persona.permissions.map((p) => (
                    <span
                      key={p}
                      className="px-1.5 py-0.5 rounded text-xs bg-panel text-muted border border-line"
                    >
                      {formatEnumLabel(p)}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-4 py-3 border-t border-line bg-surface flex items-center justify-between gap-2">
          <span className="text-xs font-mono text-muted">
            Session: {currentBanker.authMethod}
          </span>
          <Button
            variant="outline"
            size="sm"
            icon={RotateCcw}
            disabled={currentBanker.role === 'AUDITOR' || currentBanker.role === 'MODEL_AUDITOR'}
            onClick={() => {
              resetWorkspaceData();
              setRoleModalOpen(false);
            }}
          >
            Reset Demo Data
          </Button>
        </div>
      </motion.div>
    </div>
  );
};
