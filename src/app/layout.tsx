import type { Metadata } from 'next';
import './globals.css';

/**
 * Root layout for ArchVerdict AI application.
 * Provides semantic HTML structure, accessibility landmarks, and global styling.
 */
export const metadata: Metadata = {
  title: 'ArchVerdict AI — Architecture Decision Co-Pilot',
  description:
    'Multi-stage, context-aware AI assistant for cloud and software architecture decisions. Features dynamic persona routing, structured reasoning, and actionable recommendations.',
  keywords: ['architecture', 'cloud', 'AI', 'decision', 'assistant', 'DevOps', 'SRE', 'FinOps'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
