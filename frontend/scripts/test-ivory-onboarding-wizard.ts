import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { IvoryOnboardingWizard } from '../src/components/onboarding/IvoryOnboardingWizard';

function runTests() {
  console.log('🧪 Test: IvoryOnboardingWizard SSR Rendering & Tokens Validation...');

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(IvoryOnboardingWizard, {
      onComplete: () => {},
    }),
  );

  // 1. Vérification des étapes et de la barre de progression
  if (!html.includes('Mise en route • Étape 1 sur 3')) {
    throw new Error('❌ Test failed: Barre de progression absente.');
  }
  if (!html.includes('Identité &amp; Métier')) {
    throw new Error('❌ Test failed: Étape 1 (Identité & Métier) absente.');
  }
  if (!html.includes('Modules &amp; Canaux')) {
    throw new Error('❌ Test failed: Étape 2 (Modules & Canaux) absente.');
  }
  if (!html.includes('Réglages &amp; Validation')) {
    throw new Error('❌ Test failed: Étape 3 (Réglages & Validation) absente.');
  }

  // 2. Vérification des champs de l'étape 1
  if (!html.includes('Nom du compte ou sous-compte')) {
    throw new Error('❌ Test failed: Champ de nom sous-compte absent.');
  }
  if (!html.includes('Nouvel Espace Opérationnel')) {
    throw new Error('❌ Test failed: Valeur par défaut du nom absente.');
  }
  if (!html.includes('Métier / Secteur')) {
    throw new Error('❌ Test failed: Sélecteur de secteur absent.');
  }
  if (!html.includes('Fuseau horaire')) {
    throw new Error('❌ Test failed: Sélecteur de fuseau horaire absent.');
  }

  // 3. Vérification du volet récapitulatif sombre verdâtre (Executive Summary Style)
  if (!html.includes('APERÇU DE CONFIGURATION')) {
    throw new Error('❌ Test failed: En-tête aperçu de configuration absent.');
  }
  if (!html.includes('Module Réseau :') || !html.includes('Désactivé')) {
    throw new Error('❌ Test failed: Statut réseau par défaut (Désactivé) absent.');
  }

  // 4. Vérification de la conformité stricte aux Design Tokens Ivoire & Vert Signature
  if (!html.includes('#0E1512')) {
    throw new Error('❌ Test failed: Token fond sombre verdâtre #0E1512 absent.');
  }
  if (!html.includes('#1FD67A')) {
    throw new Error('❌ Test failed: Token vert signature #1FD67A absent.');
  }
  if (!html.includes('#E3DDD2')) {
    throw new Error('❌ Test failed: Token bordure ivoire #E3DDD2 absent.');
  }
  if (!html.includes('#FAF8F4')) {
    throw new Error('❌ Test failed: Token surface ivoire velouté #FAF8F4 absent.');
  }

  // 5. Bouton d'action primaire conforme
  if (!html.includes('Continuer')) {
    throw new Error('❌ Test failed: Bouton d action Continuer absent.');
  }

  console.log('  ✓ En-tête 3 étapes et barre de navigation validés.');
  console.log('  ✓ Champs d identité, secteur et fuseau horaire validés.');
  console.log('  ✓ Panneau récapitulatif sombre verdâtre (#0E1512 / #1FD67A) validé.');
  console.log('  ✓ Préservation des tokens Ivoire & Vert Signature validée.');
  console.log('✅ IvoryOnboardingWizard passed all validations!\n');
}

runTests();
