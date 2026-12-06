'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MOTION_PRESETS, MOTION_TIMINGS, MOTION_EASE } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface MotionPageProps {
  children: React.ReactNode;
  className?: string;
}

export function MotionPage({ children, className }: MotionPageProps) {
  return (
    <motion.div
      initial={MOTION_PRESETS.pageEnter.initial}
      animate={MOTION_PRESETS.pageEnter.animate}
      transition={MOTION_PRESETS.pageEnter.transition}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MotionStagger({ children, className }: MotionPageProps) {
  return (
    <motion.div
      variants={MOTION_PRESETS.staggerContainer}
      initial="initial"
      animate="animate"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MotionItem({ children, className }: MotionPageProps) {
  return (
    <motion.div variants={MOTION_PRESETS.staggerItem} className={className}>
      {children}
    </motion.div>
  );
}

interface MotionCardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
}

export function MotionCard({ children, className, interactive = false, onClick }: MotionCardProps) {
  return (
    <motion.div
      onClick={onClick}
      whileHover={interactive ? { y: -1 } : undefined}
      whileTap={interactive ? { scale: 0.992 } : undefined}
      transition={{ duration: MOTION_TIMINGS.hover, ease: MOTION_EASE.tactile }}
      className={cn(
        'rounded-xl bg-panel border border-line transition-colors',
        interactive && 'cursor-pointer hover:border-accent/40',
        className
      )}
    >
      {children}
    </motion.div>
  );
}

export function MotionPresence({
  show,
  children,
}: {
  show: boolean;
  children: React.ReactNode;
}) {
  return <AnimatePresence mode="wait">{show ? children : null}</AnimatePresence>;
}
