/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useEffect } from 'react';

/**
 * Harmonise les icônes décoratives d'étoiles/étincelles dans l'interface
 * afin de maintenir une sobriété professionnelle sur toutes les pages.
 */
export function UniversalBrandEnforcer() {
  useEffect(() => {
    const cleanDecorativeSparkles = () => {
      const svgs = document.querySelectorAll('svg');
      svgs.forEach((svg) => {
        const isLucideSparkles =
          svg.classList.contains('lucide-sparkles') ||
          svg.classList.contains('lucide-wand-sparkles');
        const ariaLabel = (svg.getAttribute('aria-label') ?? '').toLowerCase();
        const titleText = (svg.querySelector('title')?.textContent ?? '').toLowerCase();

        if (isLucideSparkles || ariaLabel.includes('sparkle') || titleText.includes('sparkle')) {
          svg.setAttribute('data-brand-cleaned', 'true');
          svg.style.opacity = '0.35';
        }
      });
    };

    cleanDecorativeSparkles();
    const observer = new MutationObserver(cleanDecorativeSparkles);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);

  return null;
}
