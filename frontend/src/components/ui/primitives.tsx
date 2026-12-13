'use client';

import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Inbox,
  Loader2,
  MoreHorizontal,
  ShieldAlert,
  X,
  type LucideIcon,
} from 'lucide-react';
import { MOTION_EASE, MOTION_TIMINGS } from '@/lib/motion';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Button & IconButton                                                        */
/* -------------------------------------------------------------------------- */

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'subtle';
  size?: 'sm' | 'md' | 'lg' | 'touch';
  loading?: boolean;
  icon?: LucideIcon;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'secondary',
      size = 'md',
      className,
      disabled = false,
      loading = false,
      type = 'button',
      icon: Icon,
      ...props
    },
    ref
  ) => {
    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-md',
      md: 'h-9 px-3.5 text-xs gap-2 rounded-lg',
      lg: 'h-10 px-4 text-sm gap-2 rounded-lg',
      touch: 'min-h-11 px-4 text-xs gap-2 rounded-lg',
    };

    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-accent text-accent-fg hover:opacity-90 border border-transparent font-semibold shadow-xs',
      secondary:
        'bg-surface hover:bg-panel-raised text-fg border border-line font-medium',
      outline:
        'bg-transparent hover:bg-surface text-fg border border-line font-medium',
      ghost: 'bg-transparent hover:bg-surface text-muted hover:text-fg font-medium',
      danger:
        'bg-tier-1 text-tier-1-fg hover:opacity-90 border border-transparent font-semibold shadow-xs',
      subtle:
        'bg-accent/15 text-accent hover:bg-accent/25 border border-accent/30 font-semibold',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
          'inline-flex items-center justify-center whitespace-nowrap shrink-0 select-none transition-[transform,colors,opacity] duration-150 active:scale-[0.985] cursor-pointer',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          'disabled:opacity-50 disabled:pointer-events-none',
          sizes[size],
          variants[variant],
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" strokeWidth={1.5} />
        ) : Icon ? (
          <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  variant?: 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'touch';
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ icon: Icon, label, variant = 'ghost', size = 'md', className, ...props }, ref) => {
    const sizes: Record<NonNullable<IconButtonProps['size']>, string> = {
      sm: 'h-8 w-8 rounded-md',
      md: 'h-9 w-9 rounded-lg',
      touch: 'min-h-11 min-w-11 rounded-lg',
    };
    const variants: Record<NonNullable<IconButtonProps['variant']>, string> = {
      secondary: 'bg-surface hover:bg-panel-raised text-fg border border-line',
      outline: 'bg-transparent hover:bg-surface text-fg border border-line',
      ghost: 'bg-transparent hover:bg-surface text-muted hover:text-fg',
      danger: 'bg-tier-1/15 hover:bg-tier-1/25 text-tier-1 border border-tier-1/30',
    };

    return (
      <button
        ref={ref}
        type="button"
        aria-label={label}
        title={props.title ?? label}
        className={cn(
          'inline-flex items-center justify-center transition-colors cursor-pointer shrink-0',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
          'disabled:opacity-50 disabled:pointer-events-none',
          sizes[size],
          variants[variant],
          className
        )}
        {...props}
      >
        <Icon className="w-4 h-4" strokeWidth={1.5} />
      </button>
    );
  }
);
IconButton.displayName = 'IconButton';

/* -------------------------------------------------------------------------- */
/* GlassPanel (Public Routes Only: / and /governance)                         */
/* -------------------------------------------------------------------------- */

export function GlassPanel({
  children,
  className,
  beam = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { beam?: boolean }) {
  return (
    <div
      className={cn(
        'relative rounded-xl bg-glass backdrop-blur-md border border-line shadow-sm',
        beam &&
          'before:pointer-events-none before:absolute before:inset-0 before:rounded-xl before:border before:border-accent/25',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* BentoGrid, BentoTile & KpiTile                                             */
/* -------------------------------------------------------------------------- */

export function BentoGrid({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function BentoTile({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-xl bg-panel border border-line p-4 flex flex-col justify-between gap-2',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface KpiTileProps {
  title: string;
  value: React.ReactNode;
  helper?: string;
  icon?: LucideIcon;
  tone?: 'neutral' | 'accent' | 'tier-1' | 'tier-2' | 'tier-3';
  className?: string;
}

export function KpiTile({
  title,
  value,
  helper,
  icon: Icon,
  tone = 'neutral',
  className,
}: KpiTileProps) {
  const toneColors: Record<NonNullable<KpiTileProps['tone']>, string> = {
    neutral: 'text-fg',
    accent: 'text-accent',
    'tier-1': 'text-tier-1',
    'tier-2': 'text-tier-2',
    'tier-3': 'text-tier-3',
  };

  return (
    <BentoTile className={className}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted truncate">{title}</span>
        {Icon && <Icon className="w-4 h-4 text-muted shrink-0" strokeWidth={1.5} />}
      </div>
      <div className={cn('text-2xl font-semibold tracking-tight font-mono tabular-aml', toneColors[tone])}>
        {value}
      </div>
      {helper && <p className="text-xs text-muted truncate">{helper}</p>}
    </BentoTile>
  );
}

/* -------------------------------------------------------------------------- */
/* RiskPill (Icon + Label + Tonal Fill + 2px Left Border)                     */
/* -------------------------------------------------------------------------- */

export type RiskTier = 'tier-1' | 'tier-2' | 'tier-3';

export interface RiskPillProps {
  tier: RiskTier;
  label?: string;
  className?: string;
}

const RISK_META: Record<
  RiskTier,
  { defaultLabel: string; icon: LucideIcon; classes: string }
> = {
  'tier-1': {
    defaultLabel: 'Tier 1 Hold',
    icon: ShieldAlert,
    classes: 'bg-tier1-crimson-bg text-tier-1 border-tier1-crimson-border border-l-tier-1',
  },
  'tier-2': {
    defaultLabel: 'Tier 2 Review',
    icon: AlertTriangle,
    classes: 'bg-tier2-amber-bg text-tier-2 border-tier2-amber-border border-l-tier-2',
  },
  'tier-3': {
    defaultLabel: 'Tier 3 Clear',
    icon: CheckCircle2,
    classes: 'bg-tier3-emerald-bg text-tier-3 border-tier3-emerald-border border-l-tier-3',
  },
};

export function RiskPill({ tier, label, className }: RiskPillProps) {
  const meta = RISK_META[tier];
  const Icon = meta.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-r-md rounded-l-xs border border-l-2',
        'text-xs font-medium whitespace-nowrap select-none tabular-aml',
        meta.classes,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
      <span>{label ?? meta.defaultLabel}</span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Badge                                                                      */
/* -------------------------------------------------------------------------- */

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'neutral' | 'accent' | 'info' | 'critical' | 'review' | 'cleared';
  dot?: boolean;
}

export function Badge({
  children,
  variant = 'neutral',
  dot = false,
  className,
  ...props
}: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
    neutral: 'bg-surface text-muted border-line',
    accent: 'bg-accent/15 text-accent border-accent/30',
    info: 'bg-accent-2/15 text-accent-2 border-accent-2/30',
    critical: 'bg-tier1-crimson-bg text-tier-1 border-tier1-crimson-border',
    review: 'bg-tier2-amber-bg text-tier-2 border-tier2-amber-border',
    cleared: 'bg-tier3-emerald-bg text-tier-3 border-tier3-emerald-border',
  };

  const dots: Record<NonNullable<BadgeProps['variant']>, string> = {
    neutral: 'bg-muted',
    accent: 'bg-accent',
    info: 'bg-accent-2',
    critical: 'bg-tier-1',
    review: 'bg-tier-2',
    cleared: 'bg-tier-3',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-medium select-none whitespace-nowrap',
        variants[variant],
        className
      )}
      {...props}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full', dots[variant])} />}
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Tabs (Radix UI)                                                            */
/* -------------------------------------------------------------------------- */

export const Tabs = TabsPrimitive.Root;

export const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'inline-flex items-center gap-1 rounded-lg bg-surface p-1 border border-line max-w-full overflow-x-auto',
      className
    )}
    {...props}
  />
));
TabsList.displayName = 'TabsList';

export const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-muted',
      'transition-colors cursor-pointer select-none whitespace-nowrap',
      'hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
      'data-[state=active]:bg-panel data-[state=active]:text-fg data-[state=active]:shadow-xs data-[state=active]:border data-[state=active]:border-line',
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = 'TabsTrigger';

export const TabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn('mt-3 focus-visible:outline-none', className)}
    {...props}
  />
));
TabsContent.displayName = 'TabsContent';

/* -------------------------------------------------------------------------- */
/* SegmentedControl                                                           */
/* -------------------------------------------------------------------------- */

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center p-0.5 rounded-lg bg-surface border border-line gap-0.5',
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
              active
                ? 'bg-panel text-accent font-semibold border border-accent/30 shadow-xs'
                : 'text-muted hover:text-fg'
            )}
          >
            {Icon && <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Switch                                                                     */
/* -------------------------------------------------------------------------- */

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  id,
  disabled = false,
  className,
}: SwitchProps) {
  const autoId = React.useId();
  const controlId = id ?? autoId;

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <button
        id={controlId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
          'disabled:opacity-50 disabled:pointer-events-none',
          checked ? 'bg-accent border-accent' : 'bg-surface border-line'
        )}
      >
        <span
          className={cn(
            'pointer-events-none block h-4 w-4 rounded-full shadow-xs transition-transform',
            checked ? 'translate-x-5 bg-white' : 'translate-x-1 bg-muted'
          )}
        />
      </button>
      {label && (
        <label htmlFor={controlId} className="text-xs text-fg cursor-pointer select-none">
          {label}
        </label>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Input                                                                      */
/* -------------------------------------------------------------------------- */

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, id, className, ...props }, ref) => {
    const autoId = React.useId();
    const inputId = id ?? autoId;

    return (
      <div className="flex flex-col gap-1 w-full">
        {label && (
          <label htmlFor={inputId} className="text-xs font-medium text-muted">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          className={cn(
            'h-10 w-full rounded-lg bg-panel border border-line px-3 text-base text-fg placeholder:text-muted',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus-visible:border-accent',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error && 'border-tier-1 focus-visible:outline-tier-1',
            className
          )}
          {...props}
        />
        {error && (
          <span role="alert" className="text-xs text-tier-1">
            {error}
          </span>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

/* -------------------------------------------------------------------------- */
/* Select (Radix UI)                                                          */
/* -------------------------------------------------------------------------- */

export interface SelectOption {
  value: string;
  label: string;
}

export function Select({
  value,
  onValueChange,
  options,
  placeholder = 'Select option...',
  ariaLabel,
  className,
}: {
  value: string;
  onValueChange: (val: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={cn(
          'inline-flex h-9 w-full items-center justify-between gap-2 rounded-lg bg-panel border border-line px-3 text-xs text-fg',
          'hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer',
          className
        )}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon>
          <ChevronDown className="w-3.5 h-3.5 text-muted" strokeWidth={1.5} />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg bg-panel border border-line shadow-xl p-1"
        >
          <SelectPrimitive.Viewport>
            {options.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                className="relative flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs text-fg cursor-pointer select-none outline-none data-[highlighted]:bg-surface data-[state=checked]:text-accent data-[state=checked]:font-semibold"
              >
                <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Slider                                                                     */
/* -------------------------------------------------------------------------- */

export interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  unit?: string;
  className?: string;
}

export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  unit = '',
  className,
}: SliderProps) {
  const id = React.useId();
  return (
    <div className={cn('flex flex-col gap-1.5 w-full', className)}>
      {label && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <label htmlFor={id} className="font-medium text-muted">
            {label}
          </label>
          <span className="font-mono font-semibold text-fg tabular-aml">
            {value}
            {unit}
          </span>
        </div>
      )}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-accent cursor-pointer h-1.5 rounded-lg bg-surface"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dialog (Radix UI)                                                          */
/* -------------------------------------------------------------------------- */

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  children,
  title,
  description,
  className,
}: {
  children: React.ReactNode;
  title: string;
  description?: string;
  className?: string;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-canvas/75 backdrop-blur-xs" />
      <DialogPrimitive.Content
        className={cn(
          'isolate fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2',
          'rounded-xl bg-panel border border-line p-5 text-fg shadow-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          className
        )}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-line">
          <div className="min-w-0">
            <DialogPrimitive.Title className="text-sm font-semibold text-fg">
              {title}
            </DialogPrimitive.Title>
            {description && (
              <DialogPrimitive.Description className="text-xs text-muted mt-0.5">
                {description}
              </DialogPrimitive.Description>
            )}
          </div>
          <DialogPrimitive.Close
            aria-label="Close dialog"
            className="p-1.5 rounded-md text-muted hover:text-fg hover:bg-surface cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </DialogPrimitive.Close>
        </div>
        <div className="pt-4">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/* -------------------------------------------------------------------------- */
/* Drawer (Right-hand Desktop Inspector Drawer)                               */
/* -------------------------------------------------------------------------- */

export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-canvas/75 backdrop-blur-xs" />
        <DialogPrimitive.Content
          className={cn(
            'isolate fixed right-0 top-0 bottom-0 z-50 w-full max-w-lg bg-panel border-l border-line text-fg shadow-elevated',
            'flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
          )}
        >
          <div className="px-5 py-4 border-b border-line bg-surface flex items-start justify-between gap-3">
            <div className="min-w-0">
              <DialogPrimitive.Title className="text-sm font-semibold text-fg truncate">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="text-xs text-muted mt-0.5 truncate">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Close drawer"
              className="p-1.5 rounded-md text-muted hover:text-fg hover:bg-panel-raised cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto p-5">{children}</div>
          {footer && <div className="px-5 py-3 border-t border-line bg-surface">{footer}</div>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/* -------------------------------------------------------------------------- */
/* Popover (Radix UI)                                                         */
/* -------------------------------------------------------------------------- */

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;

export const PopoverContent = React.forwardRef<
  React.ComponentRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = 'start', sideOffset = 6, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        'isolate z-50 w-72 rounded-xl bg-panel border border-line p-3 text-fg shadow-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        className
      )}
      {...props}
    />
  </PopoverPrimitive.Portal>
));
PopoverContent.displayName = 'PopoverContent';

/* -------------------------------------------------------------------------- */
/* Tooltip (Radix UI)                                                         */
/* -------------------------------------------------------------------------- */

export function Tooltip({
  content,
  children,
  side = 'top',
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
}) {
  return (
    <TooltipPrimitive.Provider delayDuration={180}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            sideOffset={6}
            className="z-50 rounded-md bg-panel border border-line px-2.5 py-1.5 text-xs text-fg shadow-lg"
          >
            {content}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/* EmptyState, Skeleton, PageHeader, Stepper                                  */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'No active compliance items match your current filter criteria.',
  actionLabel,
  onAction,
  className,
}: {
  icon?: LucideIcon;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'p-8 rounded-xl border border-dashed border-line bg-surface/50 flex flex-col items-center justify-center text-center',
        className
      )}
    >
      <div className="w-11 h-11 rounded-xl bg-panel border border-line flex items-center justify-center text-muted mb-3">
        <Icon className="w-5 h-5 text-accent" strokeWidth={1.5} />
      </div>
      <h3 className="text-sm font-semibold text-fg">{title}</h3>
      <p className="text-xs text-muted max-w-md mt-1">{description}</p>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-surface border border-line/40', className)}
    />
  );
}

export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
  className,
}: {
  title: string;
  subtitle: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-line',
        className
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-fg leading-snug">
            {title}
          </h1>
          {badge}
        </div>
        <p className="text-xs text-muted mt-0.5 leading-relaxed">{subtitle}</p>
      </div>
      {actions && (
        <div className="flex items-center gap-2 min-w-0 max-w-full flex-wrap shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}

export interface StepperStep {
  id: string;
  label: string;
  detail?: string;
  status: 'complete' | 'current' | 'upcoming';
}

export function Stepper({
  steps,
  className,
}: {
  steps: StepperStep[];
  className?: string;
}) {
  return (
    <ol
      aria-label="Workflow progress"
      className={cn('grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-2', className)}
    >
      {steps.map((step, idx) => {
        const isComplete = step.status === 'complete';
        const isCurrent = step.status === 'current';
        return (
          <li
            key={step.id}
            aria-current={isCurrent ? 'step' : undefined}
            className={cn(
              'rounded-lg border p-3 flex items-start gap-2.5 transition-colors',
              isComplete && 'bg-tier3-emerald-bg border-tier3-emerald-border',
              isCurrent && 'bg-panel border-accent',
              step.status === 'upcoming' && 'bg-surface border-line'
            )}
          >
            <span
              className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-semibold shrink-0 tabular-aml',
                isComplete && 'bg-tier-3 text-accent-fg',
                isCurrent && 'bg-accent text-accent-fg',
                step.status === 'upcoming' && 'bg-panel-raised text-muted border border-line'
              )}
            >
              {isComplete ? <Check className="w-3.5 h-3.5" strokeWidth={1.5} /> : idx + 1}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-fg truncate">{step.label}</div>
              {step.detail && <div className="text-xs text-muted truncate mt-0.5">{step.detail}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* -------------------------------------------------------------------------- */
/* Rule 8: OverlayGroup (Single Composite Isolation Layer)                    */
/* -------------------------------------------------------------------------- */

export function OverlayGroup({
  open = true,
  children,
  className,
}: {
  open?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: reduced ? 0.01 : MOTION_TIMINGS.modal, ease: MOTION_EASE.standard }}
          className={cn('overlay-group isolate', className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/* Rule 5: ButtonRow (No-Wrap Actions + Mobile Overflow Menu < 480px)         */
/* -------------------------------------------------------------------------- */

export interface ButtonRowAction {
  id: string;
  label: string;
  onClick: () => void;
  variant?: ButtonProps['variant'];
  icon?: LucideIcon;
  disabled?: boolean;
  title?: string;
}

export function ButtonRow({
  primary,
  secondary = [],
  className,
}: {
  primary: ButtonRowAction[];
  secondary?: ButtonRowAction[];
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-2 flex-nowrap shrink-0', className)}>
      {primary.map((action) => (
        <Button
          key={action.id}
          variant={action.variant ?? 'primary'}
          size="sm"
          icon={action.icon}
          disabled={action.disabled}
          title={action.title ?? action.label}
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      ))}
      {secondary.length > 0 && (
        <>
          <div className="hidden min-[480px]:flex items-center gap-2 flex-nowrap">
            {secondary.map((action) => (
              <Button
                key={action.id}
                variant={action.variant ?? 'secondary'}
                size="sm"
                icon={action.icon}
                disabled={action.disabled}
                title={action.title ?? action.label}
                onClick={action.onClick}
              >
                {action.label}
              </Button>
            ))}
          </div>
          <div className="min-[480px]:hidden">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="secondary" size="sm" icon={MoreHorizontal} aria-label="More actions">
                  More
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-48 p-1.5">
                <div className="flex flex-col gap-1">
                  {secondary.map((action) => {
                    const Icon = action.icon;
                    return (
                      <button
                        key={action.id}
                        type="button"
                        disabled={action.disabled}
                        onClick={action.onClick}
                        className="w-full flex items-center gap-2 px-2.5 py-2 text-xs text-fg hover:bg-surface rounded-md text-left cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        {Icon && <Icon className="w-3.5 h-3.5 text-muted shrink-0" strokeWidth={1.5} />}
                        <span>{action.label}</span>
                      </button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Rule 17: QuotedText (Hanging Curly Quotes)                                 */
/* -------------------------------------------------------------------------- */

export function QuotedText({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <q className={cn('hang-quote block text-sm text-fg-secondary leading-relaxed', className)}>
      {children}
    </q>
  );
}

/* -------------------------------------------------------------------------- */
/* Numeric Currency AmountInput (Keypad + Currency-Aware Decimals)            */
/* -------------------------------------------------------------------------- */

export function validateAmountInput(raw: string, currency: 'BDT' | 'USD' | 'EUR' | 'GBP' | 'SGD' | 'AED'): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Amount is required.';
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return 'Enter a valid positive number.';
  const decimals = trimmed.split('.')[1];
  if (currency === 'BDT' && decimals && decimals.length > 2) {
    return 'BDT supports up to 2 decimal places (poisha).';
  }
  if (currency !== 'BDT' && decimals && decimals.length > 2) {
    return `${currency} supports up to 2 decimal places (cents).`;
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) return 'Amount must be greater than zero.';
  return null;
}

export function AmountInput({
  value,
  onValueChange,
  currency = 'BDT',
  label,
  error: externalError,
  id,
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string;
  onValueChange: (val: string) => void;
  currency?: 'BDT' | 'USD' | 'EUR' | 'GBP' | 'SGD' | 'AED';
  label?: string;
  error?: string;
}) {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  const [touched, setTouched] = React.useState(false);
  const inlineError = externalError ?? (touched ? validateAmountInput(value, currency) ?? undefined : undefined);

  return (
    <div className="flex flex-col gap-1 w-full">
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium text-muted">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3 text-xs font-mono text-muted select-none">
          {currency}
        </span>
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onBlur={(e) => {
            setTouched(true);
            props.onBlur?.(e);
          }}
          onChange={(e) => {
            const sanitized = e.target.value.replace(/[^0-9.]/g, '');
            const parts = sanitized.split('.');
            const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : sanitized;
            onValueChange(normalized);
          }}
          aria-invalid={Boolean(inlineError) || undefined}
          className={cn(
            'h-10 w-full rounded-lg bg-panel border border-line pl-12 pr-3 text-base font-mono tabular-aml text-fg placeholder:text-muted',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus-visible:border-accent',
            inlineError && 'border-tier-1 focus-visible:outline-tier-1',
            className
          )}
          {...props}
        />
      </div>
      {inlineError && (
        <span role="alert" className="text-xs text-tier-1">
          {inlineError}
        </span>
      )}
    </div>
  );
}
