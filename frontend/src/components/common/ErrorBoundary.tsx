'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  viewName?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error(`[ErrorBoundary] Client-side fault in ${this.props.viewName || 'component'}:`, error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          role="alert"
          aria-live="assertive"
          className="w-full p-6 my-4 rounded-xl border border-tier1-crimson-border bg-tier1-crimson-bg text-fg"
        >
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-lg bg-panel border border-tier1-crimson-border text-tier-1 shrink-0 flex items-center gap-2">
              <BrandLogo variant="symbol" size={20} animated={false} />
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h3 className="text-base font-semibold text-tier-1">
                View Rendering Interrupted
              </h3>
              <p className="text-xs text-muted mt-1">
                An isolated client-side fault occurred while rendering {this.props.viewName || 'this module'}. Other application services and regulatory functions remain operational.
              </p>

              {this.state.error && (
                <div className="mt-3 p-3 rounded-lg bg-panel border border-line text-xs font-mono text-tier-1 overflow-x-auto">
                  {this.state.error.message || String(this.state.error)}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-tier-1 hover:opacity-90 text-tier-1-fg transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry View
                </button>
                <button
                  type="button"
                  onClick={() => {
                    this.handleReset();
                    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
                      window.location.href = '/';
                    }
                  }}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-panel hover:bg-panel-raised text-fg border border-line transition-colors cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  Return to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
