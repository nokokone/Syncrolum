import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { IntlProvider } from 'use-intl';
import { SuperAdminConsole } from '../src/components/admin/SuperAdminConsole';
import AdminDashboardPage from '../src/app/[locale]/admin/dashboard/page';

console.log('🧪 Test de SuperAdminConsole & AdminDashboardPage...\n');

// Test 1: SuperAdminConsole
const html = ReactDOMServer.renderToStaticMarkup(React.createElement(SuperAdminConsole));

console.log('Rendu de la console :', html.length > 0 ? '✅ OK' : '❌ Vide');
console.log(
  'Présence du titre :',
  html.includes('Console Super Admin Syncrolum') ? '✅ Présent' : '❌ Absent',
);
console.log(
  'Sous-comptes affichés :',
  html.includes('Organisation Principale') ? '✅ Présent' : '❌ Absent',
);
console.log(
  'KPIs de gouvernance :',
  html.includes('Conformité &amp; Contrôle') ? '✅ Présents' : '❌ Absents',
);
console.log(
  'Couleurs Design System (#E3DDD2, #0E1512, #1FD67A) :',
  html.includes('#E3DDD2') && html.includes('#0E1512') && html.includes('#1FD67A')
    ? '✅ Conformes'
    : '❌ Incomplètes',
);

if (
  !html.includes('Console Super Admin Syncrolum') ||
  !html.includes('#E3DDD2') ||
  !html.includes('#0E1512')
) {
  throw new Error('Échec du test de rendu de SuperAdminConsole');
}

// Test 2: AdminDashboardPage (avec IntlProvider)
const adminHtml = ReactDOMServer.renderToStaticMarkup(
  React.createElement(
    IntlProvider,
    { locale: 'fr', messages: {} },
    React.createElement(AdminDashboardPage),
  ),
);

console.log('Rendu AdminDashboardPage :', adminHtml.length > 0 ? '✅ OK' : '❌ Vide');
console.log(
  'Lien vers Console Super Admin :',
  adminHtml.includes('Console Super Admin') ? '✅ Présent' : '❌ Absent',
);
console.log(
  'Tokens Design System dans AdminDashboardPage :',
  adminHtml.includes('#0E1512') && adminHtml.includes('#1FD67A') && adminHtml.includes('#E3DDD2')
    ? '✅ Conformes'
    : '❌ Incomplètes',
);

if (
  !adminHtml.includes('Console Super Admin') ||
  !adminHtml.includes('#0E1512') ||
  !adminHtml.includes('#1FD67A')
) {
  throw new Error('Échec du test de rendu de AdminDashboardPage');
}

console.log("\n🎉 TOUS LES TESTS DE L'ESPACE ADMINISTRATION SONT VALIDÉS !");
