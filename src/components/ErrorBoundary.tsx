/**
 * @fileoverview Accessible React ErrorBoundary component for ArchVerdict AI.
 * Catches unexpected client runtime errors and renders a recoverable alert UI.
 * @module components/ErrorBoundary
 */

'use client';

import React, { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/** Props accepted by the ErrorBoundary component */
export interface ErrorBoundaryProps {
  /** Child React tree protected by this boundary */
  readonly children: React.ReactNode;
  /** Optional custom callback invoked when the user clicks Reset */
  readonly onReset?: () => void;
}

/** Internal state tracked by ErrorBoundary */
interface ErrorBoundaryState {
  readonly hasError: boolean;
  readonly errorMessage: string;
}

/**
 * Class-based React Error Boundary providing an accessible `role="alert"` fallback
 * and a one-click reset action to recover gracefully without crashing the application.
 */
export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  /**
   * Initializes ErrorBoundary in a non-error state.
   * @param props - ErrorBoundary component props
   */
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  /**
   * Updates boundary state when a descendant throws during rendering.
   * @param error - Caught runtime error
   * @returns Next error state
   */
  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected UI error occurred.',
    };
  }

  /**
   * Lifecycle hook invoked after an error is caught by a descendant.
   * @param _error - Caught error instance
   */
  public componentDidCatch(_error: Error): void {
    // Intentionally suppressed from exposing sensitive internals in production UI
  }

  private readonly handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  /**
   * Renders children normally, or an accessible error recovery card if an error occurred.
   * @returns Rendered React element
   */
  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="max-w-xl mx-auto my-12 p-6 rounded-xl border space-y-4 text-center"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--danger)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="flex justify-center">
            <AlertTriangle size={32} style={{ color: 'var(--danger)' }} aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold">Something went wrong in the workspace</h2>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)' }}
          >
            <RotateCcw size={16} aria-hidden="true" />
            Reset Workspace
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
