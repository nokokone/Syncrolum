// src/app/layout.tsx
import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { UniversalBrandEnforcer } from '@/components/brand/UniversalBrandEnforcer';
import '@/styles/syncrolum-brand.css';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Syncrolum OS V2 — Plateforme Multi-Métiers',
  description:
    'Espace opérationnel unifié : CRM, marketing, campagnes email, planification sociale, automatisations et formations.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#F4F1EA] text-[#0E1512] font-sans antialiased selection:bg-[#1FD67A]/25 selection:text-[#0E1512]">
        <UniversalBrandEnforcer />
        {children}
      </body>
    </html>
  );
}
