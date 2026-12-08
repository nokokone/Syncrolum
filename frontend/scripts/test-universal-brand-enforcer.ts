import fs from 'fs';
import path from 'path';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { UniversalBrandEnforcer } from '../src/components/brand/UniversalBrandEnforcer';

function runTests() {
  console.log('🧪 Test: UniversalBrandEnforcer SSR Rendering & Global Integration...');

  // 1. Rendu SSR du composant
  const html = ReactDOMServer.renderToStaticMarkup(React.createElement(UniversalBrandEnforcer));
  if (html !== '') {
    throw new Error('❌ Test failed: UniversalBrandEnforcer doit retourner null au rendu initial.');
  }
  console.log('  ✓ Rendu SSR (null) validé.');

  // 2. Vérification de l intégration dans src/app/layout.tsx
  const layoutPath = path.resolve(__dirname, '../src/app/layout.tsx');
  const layoutContent = fs.readFileSync(layoutPath, 'utf-8');

  if (!layoutContent.includes('UniversalBrandEnforcer')) {
    throw new Error('❌ Test failed: UniversalBrandEnforcer n est pas importé dans layout.tsx.');
  }
  if (
    !layoutContent.includes('<UniversalBrandEnforcer />') &&
    !layoutContent.includes('<UniversalBrandEnforcer/>')
  ) {
    throw new Error(
      '❌ Test failed: <UniversalBrandEnforcer /> n est pas inséré dans le body de layout.tsx.',
    );
  }
  console.log('  ✓ Intégration dans src/app/layout.tsx validée.');

  // 3. Vérification de l export dans src/components/brand/index.ts
  const brandIndexPath = path.resolve(__dirname, '../src/components/brand/index.ts');
  const brandIndexContent = fs.readFileSync(brandIndexPath, 'utf-8');

  if (!brandIndexContent.includes('UniversalBrandEnforcer')) {
    throw new Error(
      '❌ Test failed: UniversalBrandEnforcer n est pas exporté dans brand/index.ts.',
    );
  }
  console.log('  ✓ Export depuis src/components/brand/index.ts validé.');

  console.log('✅ UniversalBrandEnforcer passed all validations!\n');
}

runTests();
