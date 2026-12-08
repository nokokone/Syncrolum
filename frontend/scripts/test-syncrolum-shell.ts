import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { SyncrolumShell, NavEntry } from '../src/components/brand/SyncrolumShell';

console.log('🧪 Test de SyncrolumShell...\n');

const navItems: NavEntry[] = [
  { id: 'dash', label: 'Tableau de bord', href: '/app/dashboard', icon: 'dashboard' },
  { id: 'crm', label: 'CRM & Contacts', href: '/app/contacts', icon: 'crm' },
  { id: 'mkt', label: 'Marketing', href: '/app/marketing', icon: 'marketing' },
  { id: 'auto', label: 'Automatisations', href: '/app/automations', icon: 'automations' },
  { id: 'ai', label: 'Agents IA', href: '/app/ai-agents', icon: 'ai' },
  { id: 'pay', label: 'Paiements', href: '/app/payments', icon: 'payments' },
  { id: 'set', label: 'Paramètres', href: '/app/settings', icon: 'settings' },
];

const html = ReactDOMServer.renderToStaticMarkup(
  React.createElement(SyncrolumShell, {
    activeNavId: 'dash',
    workspaceName: 'Espace Principal',
    workspaceCode: 'ORG-MAIN-01',
    navItems,
    onNavigate: () => {},
    children: React.createElement('div', { id: 'test-content' }, 'Contenu Shell'),
  }),
);

console.log('Rendu du Shell :', html.length > 0 ? '✅ OK' : '❌ Vide');
console.log('Fond ivoire (#F4F1EA) :', html.includes('#F4F1EA') ? '✅ Présent' : '❌ Absent');
console.log('Panneau sombre (#0E1512) :', html.includes('#0E1512') ? '✅ Présent' : '❌ Absent');
console.log('Bordure ivoire (#E3DDD2) :', html.includes('#E3DDD2') ? '✅ Présente' : '❌ Absente');
console.log('Vert signature (#1FD67A) :', html.includes('#1FD67A') ? '✅ Présent' : '❌ Absent');
console.log('Contenu enfant :', html.includes('Contenu Shell') ? '✅ Rendu' : '❌ Non rendu');

if (!html.includes('Contenu Shell') || !html.includes('#F4F1EA') || !html.includes('#0E1512')) {
  throw new Error('Échec du test de rendu de SyncrolumShell');
}

console.log('\n🎉 TOUS LES TESTS DE SyncrolumShell SONT VALIDÉS !');
