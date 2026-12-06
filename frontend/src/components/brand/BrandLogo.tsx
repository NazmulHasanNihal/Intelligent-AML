'use client';

import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export type BrandLogoVariant =
  | 'primary'
  | 'compact'
  | 'symbol'
  | 'sidebar'
  | 'mobile'
  | 'auth'
  | 'loading'
  | 'light'
  | 'dark'
  | 'monochrome';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  collapsed?: boolean;
  animated?: boolean;
  showDescriptor?: boolean;
  size?: number;
  className?: string;
}

const SIZE_BY_VARIANT: Record<BrandLogoVariant, number> = {
  primary: 34,
  compact: 24,
  symbol: 28,
  sidebar: 26,
  mobile: 24,
  auth: 44,
  loading: 56,
  light: 32,
  dark: 32,
  monochrome: 28,
};

export function BrandLogo({
  variant = 'primary',
  collapsed = false,
  animated = false,
  showDescriptor,
  size,
  className,
}: BrandLogoProps) {
  const iconSize = size ?? SIZE_BY_VARIANT[variant];
  const isMono = variant === 'monochrome';
  const isLightForced = variant === 'light';
  const isDarkForced = variant === 'dark';
  const shouldShowText =
    variant !== 'symbol' && !(variant === 'sidebar' && collapsed);
  const shouldShowDescriptor =
    showDescriptor ?? (variant === 'primary' || variant === 'auth' || variant === 'loading');

  const shieldStroke = isMono
    ? 'currentColor'
    : 'var(--theme-accent)';
  const shieldFill = isMono
    ? 'transparent'
    : isLightForced
      ? '#F1F5F9'
      : isDarkForced
        ? '#0B1220'
        : 'var(--theme-surface)';
  const networkStroke = isMono
    ? 'currentColor'
    : 'var(--theme-accent-2)';
  const apexFill = isMono
    ? 'currentColor'
    : 'var(--theme-accent)';
  const baseNodeFill = isMono
    ? 'currentColor'
    : 'var(--theme-accent-2)';

  const textPrimaryClass = isLightForced
    ? 'text-slate-900'
    : isDarkForced
      ? 'text-slate-100'
      : isMono
        ? 'text-current'
        : 'text-fg';

  const textSubClass = isLightForced
    ? 'text-slate-600'
    : isDarkForced
      ? 'text-slate-400'
      : isMono
        ? 'text-current opacity-75'
        : 'text-muted';

  const layoutVertical = variant === 'auth' || variant === 'loading';

  return (
    <span
      className={cn(
        'inline-flex select-none shrink-0',
        layoutVertical ? 'flex-col items-center gap-2.5 text-center' : 'items-center gap-2.5',
        className
      )}
    >
      <motion.svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
        initial={animated ? { opacity: 0, scale: 0.92 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Outer Sovereign Financial Shield */}
        <motion.path
          d="M18 3.5L30.5 8.5V17.5C30.5 24.85 25.15 30.35 18 32.65C10.85 30.35 5.5 24.85 5.5 17.5V8.5L18 3.5Z"
          fill={shieldFill}
          stroke={shieldStroke}
          strokeWidth={2}
          strokeLinejoin="round"
          initial={animated ? { pathLength: 0.25, opacity: 0 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* Connected Transaction Lattice */}
        <motion.path
          d="M11.2 23.2L18 11.2L24.8 23.2M13.7 19.3H22.3"
          stroke={networkStroke}
          strokeWidth={1.95}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={animated ? { pathLength: 0, opacity: 0 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.34, delay: animated ? 0.08 : 0, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* Precision Intelligence Nodes */}
        <motion.circle
          cx="18"
          cy="11.2"
          r="2.4"
          fill={apexFill}
          initial={animated ? { scale: 0.4, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.2, delay: animated ? 0.16 : 0 }}
        />
        <motion.circle
          cx="11.2"
          cy="23.2"
          r="2.05"
          fill={baseNodeFill}
          initial={animated ? { scale: 0.4, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.2, delay: animated ? 0.2 : 0 }}
        />
        <motion.circle
          cx="24.8"
          cy="23.2"
          r="2.05"
          fill={baseNodeFill}
          initial={animated ? { scale: 0.4, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.2, delay: animated ? 0.24 : 0 }}
        />
      </motion.svg>

      {shouldShowText && (
        <motion.span
          className={cn('flex flex-col leading-none', layoutVertical ? 'items-center' : 'items-start')}
          initial={animated ? { opacity: 0.92, x: layoutVertical ? 0 : -4 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, delay: animated ? 0.14 : 0, ease: [0.16, 1, 0.3, 1] }}
        >
          <span
            className={cn(
              'font-bold tracking-wider uppercase whitespace-nowrap',
              variant === 'compact' || variant === 'mobile' || variant === 'sidebar'
                ? 'text-xs'
                : variant === 'auth' || variant === 'loading'
                  ? 'text-base'
                  : 'text-sm',
              textPrimaryClass
            )}
          >
            Intelligent-AML
          </span>
          {shouldShowDescriptor && (
            <span
              className={cn(
                'text-xs font-medium tracking-wider uppercase mt-1 whitespace-nowrap',
                textSubClass
              )}
            >
              Financial Crime Intelligence
            </span>
          )}
        </motion.span>
      )}
    </span>
  );
}
