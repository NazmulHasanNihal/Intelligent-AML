'use client';

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation';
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

export function AppShellWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandalone =
    pathname === '/' ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/styleguide');

  if (isStandalone) {
    return <main className="min-h-screen bg-canvas text-fg">{children}</main>;
  }

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-40 bg-panel/95 backdrop-blur-md">
        <DemoDisclaimerBanner />
        <Suspense fallback={<div className="h-14 border-b border-line bg-panel" />}>
          <CommandHeader />
        </Suspense>
      </div>

      <div className="flex pt-[5.25rem] min-h-[calc(100vh-5.25rem)]">
        <NavigationRail />

        <main className="flex-1 min-w-0 bg-canvas text-fg overflow-y-auto pb-16 md:pb-6">
          <FirstRunTour />
          {children}
        </main>
      </div>

      <GlobalCommandPalette />
      <NotificationDrawer />
      <ConnectorsDrawer />
      <ShortcutsModal />
      <FourEyesApprovalModal />
      <RoleSwitchModal />
    </>
  );
}
