'use client';

import React, { Suspense, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/store/aml-store';
import { CommandHeader } from '@/components/shell/CommandHeader';
import { DemoDisclaimerBanner } from '@/components/shell/DemoDisclaimerBanner';
import { NavigationRail } from '@/components/shell/NavigationRail';
import { GlobalCommandPalette } from '@/components/shell/GlobalCommandPalette';
import { NotificationDrawer } from '@/components/shell/NotificationDrawer';
import { ConnectorsDrawer } from '@/components/shell/ConnectorsDrawer';
import { ShortcutsModal } from '@/components/shell/ShortcutsModal';
import { FirstRunTour } from '@/components/shell/FirstRunTour';
import { FourEyesApprovalModal } from '@/components/auth/FourEyesApprovalModal';
import { RoleSwitchModal } from '@/components/auth/RoleSwitchModal';
import { MotionPage } from '@/components/ui/motion-wrapper';

export function AppShellWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStreamRunning = useAppStore((s) => s.isStreamRunning);
  const streamSpeed = useAppStore((s) => s.streamSpeed);
  const processSimulatedTick = useAppStore((s) => s.processSimulatedTick);

  const isStandalone =
    pathname === '/' ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/styleguide');

  useEffect(() => {
    if (isStandalone || !isStreamRunning) return;
    // Top-tier commercial clearing cadence batched via requestAnimationFrame; paused when hidden (Rule 3)
    const intervalMs =
      streamSpeed >= 10 ? 60 : streamSpeed >= 5 ? 110 : streamSpeed >= 2 ? 210 : 400;
    let rafId = 0;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      rafId = requestAnimationFrame(() => {
        processSimulatedTick();
      });
    }, intervalMs);

    const onVisibility = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isStandalone, isStreamRunning, streamSpeed, processSimulatedTick]);

  if (isStandalone) {
    return <main className="min-h-screen-safe bg-canvas text-fg min-w-0">{children}</main>;
  }

  return (
    <div className="min-h-screen-safe flex flex-col bg-canvas text-fg min-w-0">
      <div className="sticky top-0 left-0 right-0 z-40 bg-panel/95 border-b border-line">
        <DemoDisclaimerBanner />
        <Suspense fallback={<div className="h-12 bg-panel" />}>
          <CommandHeader />
        </Suspense>
      </div>

      <div className="flex flex-1 min-h-0">
        <NavigationRail />

        <main className="flex-1 min-w-0 bg-canvas text-fg pb-16 md:pb-4">
          <FirstRunTour />
          <MotionPage key={pathname}>{children}</MotionPage>
        </main>
      </div>

      <GlobalCommandPalette />
      <NotificationDrawer />
      <ConnectorsDrawer />
      <ShortcutsModal />
      <FourEyesApprovalModal />
      <RoleSwitchModal />
    </div>
  );
}
