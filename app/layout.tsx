import './globals.css';
import type { ReactNode } from 'react';

export const metadata = { title: 'NEXUS', description: 'Voice-first AI assistant' };
export const viewport = { width: 'device-width', initialScale: 1 };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
