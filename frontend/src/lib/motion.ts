/**
 * Centralized Motion Presets & Timing Constants
 * All UI motion derives from these restrained enterprise transitions.
 */

export const MOTION_TIMINGS = {
  press: 0.12,
  hover: 0.15,
  dropdown: 0.17,
  page: 0.2,
  card: 0.24,
  modal: 0.22,
  drawer: 0.24,
  viz: 0.36,
} as const;

export const MOTION_EASE = {
  standard: [0.16, 1, 0.3, 1] as const,
  tactile: [0.2, 0, 0, 1] as const,
  viz: [0.22, 1, 0.36, 1] as const,
};

export const MOTION_PRESETS = {
  pageEnter: {
    initial: { opacity: 0.96, y: 4 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: MOTION_TIMINGS.page, ease: MOTION_EASE.standard },
  },
  staggerContainer: {
    initial: {},
    animate: {
      transition: {
        staggerChildren: 0.03,
      },
    },
  },
  staggerItem: {
    initial: { opacity: 0.94, y: 5 },
    animate: {
      opacity: 1,
      y: 0,
      transition: { duration: MOTION_TIMINGS.card, ease: MOTION_EASE.standard },
    },
  },
  modal: {
    initial: { opacity: 0, scale: 0.98 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.985 },
    transition: { duration: MOTION_TIMINGS.modal, ease: MOTION_EASE.standard },
  },
  drawerRight: {
    initial: { opacity: 0, x: 18 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 14 },
    transition: { duration: MOTION_TIMINGS.drawer, ease: MOTION_EASE.standard },
  },
  popover: {
    initial: { opacity: 0, y: -4 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -4 },
    transition: { duration: MOTION_TIMINGS.dropdown, ease: MOTION_EASE.standard },
  },
} as const;
