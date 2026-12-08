import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { DashboardAccountToolbar } from '../src/components/accountSwitcher/DashboardAccountToolbar';

console.log('🧪 Test de DashboardAccountToolbar...\n');

const html = ReactDOMServer.renderToStaticMarkup(
  React.createElement(DashboardAccountToolbar, {
    onAccountChanged: () => {},
  }),
);

console.log('Rendu du Toolbar :', html.length > 0 ? '✅ OK' : '❌ Vide');
console.log(
  'Présence du bouton Créer un sous-compte :',
  html.includes('+ Créer un sous-compte') ? '✅ Présent' : '❌ Absent',
);
console.log(
  'Présence de Organisation Principale :',
  html.includes('Organisation Principale') ? '✅ Présent' : '❌ Absent',
);

if (!html.includes('+ Créer un sous-compte') || !html.includes('Organisation Principale')) {
  throw new Error('Échec du test de rendu de DashboardAccountToolbar');
}

console.log('\n🎉 TOUS LES TESTS DE DashboardAccountToolbar SONT VALIDÉS !');
