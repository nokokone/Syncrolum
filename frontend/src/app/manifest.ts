// Web App Manifest for the Syncrolum PWA.
// Served by Next.js at /manifest.webmanifest. Browsers that support
// Add-to-Home-Screen (iOS Safari, Android Chrome, Desktop Chrome/Edge)
// read this to prompt an install.

import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Syncrolum',
    short_name: 'Syncrolum',
    description:
      'La plateforme tout-en-un pour piloter votre entreprise. CRM, pipeline, marketing, rendez-vous et paiements.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#0e7490',
    categories: ['business', 'productivity'],
    lang: 'fr',
    icons: [
      {
        src: '/images/logo-syncrolum.webp',
        sizes: '192x192',
        type: 'image/webp',
        purpose: 'any',
      },
      {
        src: '/images/logo-syncrolum.webp',
        sizes: '512x512',
        type: 'image/webp',
        purpose: 'any',
      },
    ],
  };
}
