import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Syncrolum',
  description:
    'La plateforme tout-en-un pour piloter votre entreprise. CRM, pipeline, marketing, rendez-vous et paiements.',
  icons: {
    icon: '/favicon.ico',
    apple: '/images/logo-syncrolum.webp',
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
