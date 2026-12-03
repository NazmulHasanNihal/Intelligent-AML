'use client';

import React, { Suspense, useEffect } from 'react';
import { ThemeProvider as NextThemesProvider, useTheme } from 'next-themes';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { useAppStore } from '@/lib/store';

function ThemeAndLanguageSync() {
  const { resolvedTheme } = useTheme();
  const language = useAppStore((s) => s.language);

  useEffect(() => {
    const root = document.documentElement;
    const isLight = resolvedTheme === 'light';
    root.classList.toggle('light', isLight);
    root.classList.toggle('dark', !isLight);
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.lang = language === 'bn' ? 'bn' : 'en';
  }, [language]);

  return null;
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      richColors
      position="bottom-right"
      theme={resolvedTheme === 'light' ? 'light' : 'dark'}
      closeButton
    />
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="data-theme"
      defaultTheme="dark"
      themes={['dark', 'light']}
      enableSystem={false}
      disableTransitionOnChange
    >
      <ThemeAndLanguageSync />
      <MotionConfig reducedMotion="user">
        <Suspense fallback={null}>
          <NuqsAdapter>{children}</NuqsAdapter>
        </Suspense>
      </MotionConfig>
      <ThemedToaster />
    </NextThemesProvider>
  );
}
