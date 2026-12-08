import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { BrandButton } from '../src/components/brand/BrandButton';

function runTests() {
  console.log('🧪 Test: BrandButton SSR Rendering & All Variants Validation...');

  // 1. Variante Primary
  const primaryHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(BrandButton, { variant: 'primary', size: 'md' }, 'Action Principale'),
  );
  if (!primaryHtml.includes('bg-[#1FD67A]') || !primaryHtml.includes('text-[#0E1512]')) {
    throw new Error(
      '❌ Test failed: BrandButton primary ne contient pas bg-[#1FD67A] ou text-[#0E1512].',
    );
  }
  if (!primaryHtml.includes('Action Principale')) {
    throw new Error('❌ Test failed: Texte du bouton primary absent.');
  }
  console.log('  ✓ Variante Primary validée (#1FD67A / #0E1512).');

  // 2. Variante Secondary
  const secondaryHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(BrandButton, { variant: 'secondary', size: 'sm' }, 'Action Secondaire'),
  );
  if (!secondaryHtml.includes('bg-white') || !secondaryHtml.includes('border-[#E3DDD2]')) {
    throw new Error(
      '❌ Test failed: BrandButton secondary ne contient pas bg-white ou border-[#E3DDD2].',
    );
  }
  console.log('  ✓ Variante Secondary validée (bg-white / border-[#E3DDD2]).');

  // 3. Variante Dark
  const darkHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(BrandButton, { variant: 'dark', size: 'lg' }, 'Action Sombre'),
  );
  if (!darkHtml.includes('bg-[#0E1512]') || !darkHtml.includes('text-[#1FD67A]')) {
    throw new Error(
      '❌ Test failed: BrandButton dark ne contient pas bg-[#0E1512] ou text-[#1FD67A].',
    );
  }
  console.log('  ✓ Variante Dark validée (#0E1512 / #1FD67A).');

  // 4. Variante Ghost & Danger
  const ghostHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(BrandButton, { variant: 'ghost' }, 'Ghost'),
  );
  if (!ghostHtml.includes('bg-transparent')) {
    throw new Error('❌ Test failed: BrandButton ghost ne contient pas bg-transparent.');
  }

  const dangerHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(BrandButton, { variant: 'danger' }, 'Supprimer'),
  );
  if (!dangerHtml.includes('text-red-700')) {
    throw new Error('❌ Test failed: BrandButton danger ne contient pas text-red-700.');
  }
  console.log('  ✓ Variantes Ghost et Danger validées.');

  // 5. Tailles sm, md, lg
  if (!secondaryHtml.includes('h-8 px-3 text-xs rounded-[9px]')) {
    throw new Error('❌ Test failed: Taille sm incorrecte.');
  }
  if (!primaryHtml.includes('h-9 px-4 text-xs rounded-[10px]')) {
    throw new Error('❌ Test failed: Taille md incorrecte.');
  }
  if (!darkHtml.includes('h-10 px-5 text-sm rounded-[10px]')) {
    throw new Error('❌ Test failed: Taille lg incorrecte.');
  }
  console.log('  ✓ Tailles sm (h-8), md (h-9) et lg (h-10) validées.');

  console.log('✅ BrandButton passed all validations!\n');
}

runTests();
