import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import HomePage from '@/app/page';
import RootLayout from '@/app/layout';
import ErrorBoundary from '@/components/ErrorBoundary';

function ThrowingWidget(): React.ReactElement {
  throw new Error('Simulated UI failure');
}

describe('Accessibility: ArchVerdict AI UI (WCAG 2.1 AA+)', () => {
  it('renders a Skip to main content link in RootLayout', () => {
    render(
      <RootLayout>
        <div id="main-content">Content</div>
      </RootLayout>
    );
    const skipLink = screen.getByRole('link', { name: /Skip to main content/i });
    expect(skipLink).toHaveAttribute('href', '#main-content');
  });

  it('renders semantic HTML5 landmarks (header, nav, main, aside, footer)', () => {
    const { container } = render(<HomePage />);

    expect(container.querySelector('header')).toBeInTheDocument();
    expect(container.querySelector('nav')).toBeInTheDocument();
    expect(container.querySelector('main#main-content')).toBeInTheDocument();
    expect(container.querySelector('aside')).toBeInTheDocument();
    expect(container.querySelector('footer')).toBeInTheDocument();
  });

  it('associates every form control with an explicit label and aria-describedby', () => {
    render(<HomePage />);

    const roleInput = screen.getByLabelText(/Your Role \/ Persona/i);
    expect(roleInput).toHaveAttribute('aria-describedby', 'ctx-role-help');

    const urgencyInput = screen.getByLabelText(/Urgency Level/i);
    expect(urgencyInput).toHaveAttribute('aria-describedby', 'ctx-urgency-help');

    const budgetInput = screen.getByLabelText(/Budget Constraint/i);
    expect(budgetInput).toHaveAttribute('aria-describedby', 'ctx-budget-help');

    const riskSelect = screen.getByLabelText(/Risk Tolerance/i);
    expect(riskSelect).toHaveAttribute('aria-describedby', 'ctx-risk-help');

    const timeInput = screen.getByLabelText(/Time Constraint/i);
    expect(timeInput).toHaveAttribute('aria-describedby', 'ctx-time-help');

    const queryInput = screen.getByLabelText(/Architecture Question \/ Goal/i);
    expect(queryInput).toHaveAttribute('aria-describedby', 'ctx-query-help');
  });

  it('supports high-contrast mode and text-size toggles via accessible buttons', () => {
    render(<HomePage />);

    const contrastBtn = screen.getByRole('button', { name: /High contrast mode/i });
    expect(contrastBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(contrastBtn);
    expect(contrastBtn).toHaveAttribute('aria-pressed', 'true');

    const textSizeBtn = screen.getByRole('button', { name: /Text size/i });
    expect(textSizeBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(textSizeBtn);
    expect(textSizeBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders all 3 one-click preset scenarios as accessible buttons', () => {
    render(<HomePage />);

    expect(screen.getByRole('button', { name: /Load preset: MVP SaaS Launch/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Load preset: Fintech Payment API/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Load preset: Viral AI App Traffic Spike/i })).toBeInTheDocument();
  });

  it('opens and closes the Session History drawer with Escape key', () => {
    render(<HomePage />);

    const historyBtn = screen.getByRole('button', { name: /Session history/i });
    fireEvent.click(historyBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders an accessible ErrorBoundary alert when a child component throws', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <ThrowingWidget />
      </ErrorBoundary>
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(screen.getByText(/Simulated UI failure/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reset Workspace/i })).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
