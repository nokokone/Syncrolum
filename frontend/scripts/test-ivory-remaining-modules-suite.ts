import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { IvoryRemainingModulesSuite } from '../src/components/brand/IvoryRemainingModulesSuite';

function runTests() {
  console.log('🧪 Test: IvoryRemainingModulesSuite SSR Rendering & Design System Tokens...');

  const html = ReactDOMServer.renderToStaticMarkup(React.createElement(IvoryRemainingModulesSuite));

  // 1. En-tête et navigation d'onglets du module frame
  if (!html.includes('CRM, Automatisations, Formations &amp; Paramètres')) {
    throw new Error('❌ Test failed: Titre de la suite absent.');
  }
  if (!html.includes('Charte Unifiée Active')) {
    throw new Error('❌ Test failed: Badge espace absent.');
  }
  if (!html.includes('CRM &amp; Contacts')) {
    throw new Error('❌ Test failed: Onglet CRM & Contacts absent.');
  }
  if (!html.includes('Automatisations &amp; Séquences')) {
    throw new Error('❌ Test failed: Onglet Automatisations absent.');
  }
  if (!html.includes('Formations')) {
    throw new Error('❌ Test failed: Onglet Formations absent.');
  }
  if (!html.includes('Paramètres')) {
    throw new Error('❌ Test failed: Onglet Paramètres absent.');
  }
  if (!html.includes('Nouvelle action')) {
    throw new Error('❌ Test failed: Bouton primaire d action absent.');
  }

  // 2. Vérification du contenu CRM rendu par défaut (activeModule = 'crm')
  if (!html.includes('Contacts &amp; Opportunités')) {
    throw new Error('❌ Test failed: En-tête Contacts & Opportunités absent.');
  }
  if (!html.includes('Ajouter un contact')) {
    throw new Error('❌ Test failed: Bouton Ajouter un contact absent.');
  }
  if (!html.includes('Client Entreprise #104')) {
    throw new Error('❌ Test failed: Ligne client entreprise absente.');
  }
  if (!html.includes('2 400 000 XOF')) {
    throw new Error('❌ Test failed: Valeur monétaire XOF absente.');
  }
  if (!html.includes('Qualification')) {
    throw new Error('❌ Test failed: Badge étape qualification absent.');
  }

  // 3. Vérification des Tokens du Design System
  if (!html.includes('#F4F1EA')) {
    throw new Error('❌ Test failed: Fond ivoire #F4F1EA absent.');
  }
  if (!html.includes('#0E1512')) {
    throw new Error('❌ Test failed: Surface sombre #0E1512 absente.');
  }
  if (!html.includes('#1FD67A')) {
    throw new Error('❌ Test failed: Vert signature #1FD67A absent.');
  }
  if (!html.includes('#E3DDD2')) {
    throw new Error('❌ Test failed: Bordure ivoire #E3DDD2 absente.');
  }

  console.log('  ✓ En-tête IvoryModuleFrame et les 4 onglets rendus.');
  console.log('  ✓ Vue CRM par défaut (Contacts, Opportunités, Chiffres XOF) validée.');
  console.log('  ✓ Tokens Design System (#F4F1EA, #0E1512, #1FD67A, #E3DDD2) vérifiés.');
  console.log('✅ IvoryRemainingModulesSuite passed all validations!\n');
}

runTests();
