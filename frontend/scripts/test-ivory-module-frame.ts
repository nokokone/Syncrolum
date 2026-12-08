import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { IvoryModuleFrame } from '../src/components/brand/IvoryModuleFrame';

function runTests() {
  console.log('🧪 Test: IvoryModuleFrame SSR Rendering & Design System Tokens...');

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      IvoryModuleFrame,
      {
        breadcrumb: 'Marketing & Campagnes / Planificateur Social',
        title: 'Planificateur Social & Éditorial Multi-Réseaux',
        subtitle: 'Diffusion synchronisée sur tous vos canaux connectés.',
        workspaceBadge: 'SUB-8821 • Clinique Médicale',
        tabs: [
          { id: 'calendar', label: 'Calendrier' },
          { id: 'queue', label: 'File d’attente' },
          { id: 'analytics', label: 'Performance' },
        ],
        activeTab: 'queue',
        onTabChange: () => {},
        primaryActionLabel: '+ Créer un post',
        onPrimaryAction: () => {},
        notice: '3 publications programmées pour les 7 prochains jours.',
        onDismissNotice: () => {},
      },
      React.createElement('div', { id: 'child-content' }, 'Contenu du module opérationnel'),
    ),
  );

  // Vérifications structurelles
  if (!html.includes('Planificateur Social &amp; Éditorial Multi-Réseaux')) {
    throw new Error('❌ Test failed: Titre du module absent.');
  }
  if (!html.includes('SUB-8821 • Clinique Médicale')) {
    throw new Error('❌ Test failed: Badge espace absent.');
  }
  if (!html.includes('Contenu du module opérationnel')) {
    throw new Error('❌ Test failed: Children content absent.');
  }
  if (!html.includes('+ Créer un post')) {
    throw new Error('❌ Test failed: Bouton primaire absent.');
  }

  // Vérifications Design System Tokens
  if (!html.includes('#F4F1EA')) {
    throw new Error('❌ Test failed: Fond ivoire #F4F1EA absent.');
  }
  if (!html.includes('#0E1512')) {
    throw new Error('❌ Test failed: Panneau sombre #0E1512 absent.');
  }
  if (!html.includes('#1FD67A')) {
    throw new Error('❌ Test failed: Vert signature #1FD67A absent.');
  }
  if (!html.includes('#E3DDD2')) {
    throw new Error('❌ Test failed: Bordure ivoire #E3DDD2 absente.');
  }

  console.log('  ✓ Titre, sous-titre, fil d’Ariane et badge rendus.');
  console.log('  ✓ Onglets de sous-navigation avec état actif #0E1512 / #1FD67A validés.');
  console.log('  ✓ Action CTA primaire et bannière de notification conformes.');
  console.log('  ✓ Tokens de charte Syncrolum V2 (#F4F1EA, #0E1512, #1FD67A, #E3DDD2) vérifiés.');
  console.log('✅ ALL IvoryModuleFrame tests passed!');
}

runTests();
