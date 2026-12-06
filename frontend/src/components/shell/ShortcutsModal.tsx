'use client';

import React from 'react';
import { Keyboard } from 'lucide-react';
import { useAppStore } from '@/store/aml-store';
import { Dialog, DialogContent } from '@/components/ui';

const SHORTCUTS = [
  { keys: 'Cmd / Ctrl + K', action: 'Open Global Command Palette' },
  { keys: '?', action: 'Toggle Keyboard Shortcuts Sheet' },
  { keys: '1 – 9, 0', action: 'Jump across Compliance Pages' },
  { keys: 'G', action: 'Open System Health & Audit Log' },
  { keys: 'Esc', action: 'Clear selected table rows or close modal' },
];

export function ShortcutsModal() {
  const { isShortcutsOpen, setShortcutsOpen, hotkeysEnabled, setHotkeysEnabled } = useAppStore();

  return (
    <Dialog open={isShortcutsOpen} onOpenChange={setShortcutsOpen}>
      <DialogContent
        title="Keyboard Navigation & Analyst Hotkeys"
        description="Institutional workstation shortcuts (disabled automatically while typing in inputs)."
      >
        <div className="space-y-2">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-xs"
            >
              <span className="flex items-center gap-2 text-fg">
                <Keyboard className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={1.5} />
                {item.action}
              </span>
              <kbd className="rounded border border-line bg-panel px-2 py-0.5 font-mono text-xs text-muted shrink-0">
                {item.keys}
              </kbd>
            </div>
          ))}
          <div className="pt-2 border-t border-line flex items-center justify-between text-xs">
            <span className="text-muted">Enable single-key shortcuts (1-9, 0, G)</span>
            <button
              type="button"
              onClick={() => setHotkeysEnabled(!hotkeysEnabled)}
              className={`px-2.5 py-1 rounded border text-xs font-medium cursor-pointer ${
                hotkeysEnabled
                  ? 'bg-accent/15 text-accent border-accent/40'
                  : 'bg-surface text-muted border-line'
              }`}
            >
              {hotkeysEnabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
