/**
 * Institutional Recharts Visualization Theme Helpers
 * Consumes centralized CSS custom properties so dark and light themes stay synced.
 */

export const CHART_SERIES_COLORS = {
  emerald: 'var(--theme-accent)',
  cyan: 'var(--theme-accent-2)',
  amber: 'var(--theme-tier-2)',
  red: 'var(--theme-tier-1)',
  purple: 'var(--theme-purple)',
} as const;

export const CHART_AXIS_STYLE = {
  stroke: 'var(--theme-muted)',
  fontSize: 12,
  fontFamily: 'var(--font-mono)',
} as const;

export const CHART_GRID_STYLE = {
  stroke: 'var(--theme-line-subtle)',
  strokeDasharray: '3 3',
  vertical: false,
} as const;

export const CHART_TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: 'var(--theme-panel-raised)',
    border: '1px solid var(--theme-line)',
    borderRadius: '8px',
    color: 'var(--theme-fg)',
    fontSize: '12px',
    boxShadow: 'var(--shadow-elevated)',
  },
  labelStyle: {
    color: 'var(--theme-muted)',
    fontWeight: 600,
    marginBottom: '4px',
  },
} as const;
