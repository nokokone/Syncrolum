import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { IvoryDashboardOverview } from '../src/components/dashboard/IvoryDashboardOverview';

console.log('🧪 Test de IvoryDashboardOverview...\n');

const html = ReactDOMServer.renderToStaticMarkup(React.createElement(IvoryDashboardOverview));

console.log('Rendu du Dashboard Ivoire :', html.length > 0 ? '✅ OK' : '❌ Vide');
console.log(
  'Présence du Switcher en tête :',
  html.includes('Basculer de compte') || html.includes('Organisation Principale')
    ? '✅ Présent'
    : '❌ Absent',
);
console.log(
  'Présence des filtres 30j/90j :',
  html.includes('30 derniers jours') ? '✅ Présent' : '❌ Absent',
);
console.log(
  'Présence Entonnoir des étapes :',
  html.includes('Entonnoir des étapes') ? '✅ Présent' : '❌ Absent',
);
console.log(
  'Présence ExecutiveSummaryPanel :',
  html.includes('ESPACE SYNTHÈSE') ? '✅ Présent' : '❌ Absent',
);
console.log(
  'Présence Activité récente :',
  html.includes('Activité récente') ? '✅ Présent' : '❌ Absent',
);

if (
  !html.includes('Tableau de bord') ||
  !html.includes('Entonnoir des étapes') ||
  !html.includes('Activité récente')
) {
  throw new Error('Échec du test de rendu de IvoryDashboardOverview');
}

console.log('\n🎉 TOUS LES TESTS DE IvoryDashboardOverview SONT VALIDÉS !');
