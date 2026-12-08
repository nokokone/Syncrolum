/* eslint-disable no-unused-labels */
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { SettingsSidebar } from '../src/components/settings/SettingsSidebar';
import { TagsSettingsClient } from '../src/components/settings/TagsSettingsClient';
import { ApiKeysSettingsClient } from '../src/components/settings/ApiKeysSettingsClient';
import { LabsSettingsClient } from '../src/components/settings/LabsSettingsClient';

// Mock useToast context
viMock: {
  // SSR static rendering doesn't require toast execution, but components use ToastContext
}

function runTests() {
  console.log('🧪 Test: Sub-Account Settings Architecture & Components Validation...');

  // 1. Validation de la navigation latérale dédiée (SettingsSidebar)
  const sidebarHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(SettingsSidebar, { locale: 'fr' }),
  );

  // Bouton retour vers le sous-compte
  if (!sidebarHtml.includes('Retour vers le sous-compte')) {
    throw new Error('❌ Test failed: Bouton « Retour vers le sous-compte » absent de la sidebar.');
  }

  // Groupe 1 : MON ENTREPRISE
  if (!sidebarHtml.includes('MON ENTREPRISE (MY BUSINESS)')) {
    throw new Error('❌ Test failed: Groupe « MON ENTREPRISE (MY BUSINESS) » absent.');
  }
  if (
    !sidebarHtml.includes('Profil d&#x27;entreprise') &&
    !sidebarHtml.includes("Profil d'entreprise")
  ) {
    throw new Error('❌ Test failed: Entrée Profil d entreprise absente.');
  }
  if (!sidebarHtml.includes('Mon Profil')) {
    throw new Error('❌ Test failed: Entrée Mon Profil absente.');
  }
  if (!sidebarHtml.includes('Mon Équipe (My Staff)')) {
    throw new Error('❌ Test failed: Entrée Mon Équipe absente.');
  }
  if (!sidebarHtml.includes('Facturation &amp; Portefeuille (Billing)')) {
    throw new Error('❌ Test failed: Entrée Facturation absente.');
  }

  // Groupe 2 : PARAMÈTRES SYSTÈME & CRM
  if (!sidebarHtml.includes('PARAMÈTRES SYSTÈME &amp; CRM (SYSTEM &amp; CRM)')) {
    throw new Error('❌ Test failed: Groupe « PARAMÈTRES SYSTÈME & CRM » absent.');
  }
  if (!sidebarHtml.includes('Pipelines &amp; Étapes')) {
    throw new Error('❌ Test failed: Entrée Pipelines & Étapes absente.');
  }
  if (!sidebarHtml.includes('Champs personnalisés (Custom Fields)')) {
    throw new Error('❌ Test failed: Entrée Champs personnalisés absente.');
  }
  if (!sidebarHtml.includes('Valeurs personnalisées (Custom Values)')) {
    throw new Error('❌ Test failed: Entrée Valeurs personnalisées absente.');
  }
  if (!sidebarHtml.includes('Calendriers (Calendars)')) {
    throw new Error('❌ Test failed: Entrée Calendriers absente.');
  }
  if (!sidebarHtml.includes('Domaines &amp; Redirections URL')) {
    throw new Error('❌ Test failed: Entrée Domaines & Redirections URL absente.');
  }
  if (!sidebarHtml.includes('Tags &amp; Labels')) {
    throw new Error('❌ Test failed: Entrée Tags & Labels absente.');
  }

  // Groupe 3 : INTÉGRATIONS & CANAUX
  if (!sidebarHtml.includes('INTÉGRATIONS &amp; CANAUX (INTEGRATIONS &amp; CHANNELS)')) {
    throw new Error('❌ Test failed: Groupe « INTÉGRATIONS & CANAUX » absent.');
  }
  if (!sidebarHtml.includes('Intégrations')) {
    throw new Error('❌ Test failed: Entrée Intégrations absente.');
  }
  if (!sidebarHtml.includes('Services Email')) {
    throw new Error('❌ Test failed: Entrée Services Email absente.');
  }
  if (!sidebarHtml.includes('SMS &amp; WhatsApp')) {
    throw new Error('❌ Test failed: Entrée SMS & WhatsApp absente.');
  }
  if (!sidebarHtml.includes('Numéros de téléphone &amp; Appels')) {
    throw new Error('❌ Test failed: Entrée Numéros de téléphone absente.');
  }
  if (!sidebarHtml.includes('Clés API &amp; Webhooks')) {
    throw new Error('❌ Test failed: Entrée Clés API & Webhooks absente.');
  }
  if (!sidebarHtml.includes('Labs (Fonctionnalités Expérimentales)')) {
    throw new Error('❌ Test failed: Entrée Labs absente.');
  }

  console.log('  ✓ Sidebar des paramètres : 3 groupes GoHighLevel & 17 entrées validés.');

  // 2. Validation du composant Tags & Labels (TagsSettingsClient)
  const tagsHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(TagsSettingsClient));
  if (!tagsHtml.includes('Tags &amp; Labels') || !tagsHtml.includes('TOTAL DES TAGS')) {
    throw new Error('❌ Test failed: TagsSettingsClient ne s est pas rendu correctement.');
  }
  if (!tagsHtml.includes('VIP Client') || !tagsHtml.includes('Prospect Chaud')) {
    throw new Error('❌ Test failed: Données initiales des tags absentes.');
  }
  console.log('  ✓ Composant TagsSettingsClient validé.');

  // 3. Validation du composant Clés API & Webhooks (ApiKeysSettingsClient)
  const apiKeysHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(ApiKeysSettingsClient),
  );
  if (
    !apiKeysHtml.includes('Clés API &amp; Webhooks') ||
    !apiKeysHtml.includes('sk_live_sync_8921')
  ) {
    throw new Error('❌ Test failed: ApiKeysSettingsClient ne s est pas rendu correctement.');
  }
  if (!apiKeysHtml.includes('Endpoints Webhooks') || !apiKeysHtml.includes('Tester le ping')) {
    throw new Error('❌ Test failed: Section Webhooks de ApiKeysSettingsClient absente.');
  }
  console.log('  ✓ Composant ApiKeysSettingsClient validé.');

  // 4. Validation du composant Labs (LabsSettingsClient)
  const labsHtml = ReactDOMServer.renderToStaticMarkup(React.createElement(LabsSettingsClient));
  if (
    !labsHtml.includes('Labs — Fonctionnalités Expérimentales') ||
    !labsHtml.includes('Studio IA Multimodal v2')
  ) {
    throw new Error('❌ Test failed: LabsSettingsClient ne s est pas rendu correctement.');
  }
  if (
    !labsHtml.includes('Recherche Vectorielle Sémantique CRM') ||
    !labsHtml.includes('Donner un avis')
  ) {
    throw new Error('❌ Test failed: Éléments fonctionnels de LabsSettingsClient absents.');
  }
  console.log('  ✓ Composant LabsSettingsClient validé.');

  console.log('✅ Sub-Account Settings Architecture passed all validations!\n');
}

runTests();
