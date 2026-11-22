import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0d9488',
};

export const metadata: Metadata = {
  title: 'Syncrolum',
  description:
    'La plateforme tout-en-un pour piloter votre entreprise. CRM, pipeline, marketing, rendez-vous et paiements.',
  icons: {
    icon: '/favicon.ico',
    apple: '/images/logo-syncrolum.webp',
  },
  // Next.js serves this from app/manifest.ts (public web app manifest for PWA
  // install prompts on iOS/Android/Desktop).
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Syncrolum',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The [locale] layout provides <html>/<body>; this root layout just
  // forwards children. Next.js still requires this file for App Router.
  return (
    <html lang="fr" className={inter.variable} suppressHydrationWarning>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
