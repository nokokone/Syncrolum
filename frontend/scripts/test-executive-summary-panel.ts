import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { ExecutiveSummaryPanel } from '../src/components/brand/ExecutiveSummaryPanel';

console.log('🧪 Test de ExecutiveSummaryPanel...\n');

const html = ReactDOMServer.renderToStaticMarkup(
  React.createElement(ExecutiveSummaryPanel, {
    title: 'Pilotez votre infrastructure avec souveraineté',
    subtitle: 'Tableau de bord unifié pour CRM, WhatsApp et pipelines sectoriels.',
    highlights: [
      'Temps de réponse < 120ms',
      'Isolation stricte multi-tenants',
      'Chiffrement AES-256 bit',
      'Certifié eIDAS & RGPD',
    ],
    primaryCtaLabel: 'Activer le cockpit 360°',
    onPrimaryAction: () => {},
  }),
);

console.log('Rendu du panneau :', html.length > 0 ? '✅ OK' : '❌ Vide');
console.log(
  'Badge ESPACE SYNTHÈSE :',
  html.includes('ESPACE SYNTHÈSE') ? '✅ Présent' : '❌ Absent',
);
console.log(
  'Titre présent :',
  html.includes('Pilotez votre infrastructure') ? '✅ Présent' : '❌ Absent',
);
console.log('Couleur sombre (#0E1512) :', html.includes('#0E1512') ? '✅ Présente' : '❌ Absente');
console.log('Vert signature (#1FD67A) :', html.includes('#1FD67A') ? '✅ Présent' : '❌ Absent');
console.log(
  'CTA principal :',
  html.includes('Activer le cockpit 360°') ? '✅ Présent' : '❌ Absent',
);

if (
  !html.includes('Activer le cockpit 360°') ||
  !html.includes('#0E1512') ||
  !html.includes('#1FD67A')
) {
  throw new Error('Échec du test de rendu de ExecutiveSummaryPanel');
}

console.log('\n🎉 TOUS LES TESTS DE ExecutiveSummaryPanel SONT VALIDÉS !');
