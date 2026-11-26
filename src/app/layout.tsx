import React from 'react';
import type { Metadata } from 'next';
import './globals.css';

/**
 * Root metadata for ArchVerdict AI.
 */
export const metadata: Metadata = {
  title: 'ArchVerdict AI — Architecture Decision Co-Pilot',
  description:
    'Multi-stage, context-aware AI assistant for cloud and software architecture decisions. Features dynamic persona routing, structured reasoning, and actionable recommendations.',
  keywords: ['architecture', 'cloud', 'AI', 'decision', 'assistant', 'DevOps', 'SRE', 'FinOps'],
};

/**
 * Root layout for ArchVerdict AI application.
 * Provides semantic HTML structure, accessible skip-to-content link, and global styling.
 *
 * @param props - Layout children
 * @returns Root HTML document shell
 */
export default function RootLayout({
  children,
}: {
  readonly children: React.ReactNode;
}): React.ReactElement {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <a
          href="#main-content"
          className="skip-link"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
