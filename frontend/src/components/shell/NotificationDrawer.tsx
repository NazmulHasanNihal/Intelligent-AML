'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store/aml-store';

export const NotificationDrawer: React.FC = () => {
  const {
    isNotificationDrawerOpen,
    setNotificationDrawerOpen,
    notifications,
    markNotificationRead,
    clearAllNotifications,
  } = useAppStore();

  if (!isNotificationDrawerOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Operational Notification Center"
      className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end"
      onClick={() => setNotificationDrawerOpen(false)}
    >
      <div
        className="w-full max-w-md bg-panel border-l border-line shadow-2xl h-full flex flex-col justify-between select-none text-fg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-accent" strokeWidth={1.5} />
            <h2 className="text-sm font-semibold text-fg">Operational Notifications</h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-mono font-semibold bg-tier1-crimson-bg text-tier-1 border border-tier1-crimson-border tabular-aml">
              {notifications.filter((n) => !n.read).length} Unread
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearAllNotifications}
              className="text-xs text-muted hover:text-fg transition-colors cursor-pointer"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={() => setNotificationDrawerOpen(false)}
              aria-label="Close notifications"
              className="p-1.5 rounded-md hover:bg-surface text-muted hover:text-fg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
          {notifications.length === 0 ? (
            <div className="py-12 text-center text-muted">
              <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-muted" strokeWidth={1.5} />
              <span>No pending SLA breach notices or approval requests.</span>
            </div>
          ) : (
            notifications.map((notif) => {
              const isSla = notif.type === 'SLA_WARNING';
              const isFourEyes = notif.type === 'FOUR_EYES_REQUEST';
              const isSanctions = notif.type === 'SANCTIONS_INTERDICTION';

              return (
                <div
                  key={notif.id}
                  onClick={() => markNotificationRead(notif.id)}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                    notif.read
                      ? 'bg-surface/60 border-line opacity-75'
                      : isSla
                        ? 'bg-tier1-crimson-bg border-tier1-crimson-border'
                        : isFourEyes
                          ? 'bg-tier2-amber-bg border-tier2-amber-border'
                          : 'bg-tier3-emerald-bg border-tier3-emerald-border'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-1.5 rounded-lg shrink-0 mt-0.5">
                      {isSla ? (
                        <AlertTriangle className="w-4 h-4 text-tier-1" strokeWidth={1.5} />
                      ) : isFourEyes ? (
                        <Lock className="w-4 h-4 text-tier-2" strokeWidth={1.5} />
                      ) : isSanctions ? (
                        <ShieldAlert className="w-4 h-4 text-tier-1" strokeWidth={1.5} />
                      ) : (
                        <FileCheck2 className="w-4 h-4 text-tier-3" strokeWidth={1.5} />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-fg truncate">{notif.title}</span>
                        <span className="text-xs font-mono text-muted flex items-center gap-1 shrink-0 tabular-aml">
                          <Clock className="w-3 h-3" strokeWidth={1.5} />
                          {notif.timestamp}
                        </span>
                      </div>

                      <p className="text-muted text-xs mt-1 leading-relaxed">
                        {notif.description}
                      </p>

                      {notif.linkedHref && (
                        <Link
                          href={notif.linkedHref}
                          onClick={() => setNotificationDrawerOpen(false)}
                          className="inline-flex items-center gap-1 mt-2 text-xs font-mono font-semibold text-accent hover:underline"
                        >
                          <span>Open Investigation</span>
                          <ArrowRight className="w-3 h-3" strokeWidth={1.5} />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-3 border-t border-line bg-surface flex items-center justify-between text-xs text-muted font-mono tabular-aml">
          <span>Event Broker: Simulated</span>
          <span className="text-accent font-semibold">P99 0.85ms / Peak 0.94ms</span>
        </div>
      </div>
    </div>
  );
};
