import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { ConditionalModulesSidebar } from '../src/components/dashboard/ConditionalModulesSidebar';
import { ActiveSubAccount } from '../src/types/workspace';

console.log('🧪 Test du composant ConditionalModulesSidebar...\n');

// 1. Compte Standard sans MLM : Doit retourner null (chaîne vide en SSR)
const standardNoMlm: ActiveSubAccount = {
  id: 'SUB-1001',
  name: 'Standard Entreprise',
  sector: 'standard',
  mlmEnabled: false,
};
const htmlStandard = ReactDOMServer.renderToStaticMarkup(
  React.createElement(ConditionalModulesSidebar, {
    subAccount: standardNoMlm,
    onNavigate: () => {},
  }),
);
console.log(
  '1. Standard sans MLM :',
  htmlStandard === '' ? '✅ Null (rien affiché)' : '❌ Affiché à tort',
);
if (htmlStandard !== '') {
  throw new Error('Échec : un sous-compte standard sans MLM ne doit rien afficher.');
}

// 2. Compte Standard avec MLM : Doit afficher uniquement "Marketing de Réseau"
const standardWithMlm: ActiveSubAccount = {
  id: 'SUB-1002',
  name: 'Entreprise MLM Direct',
  sector: 'standard',
  mlmEnabled: true,
};
const htmlStandardMlm = ReactDOMServer.renderToStaticMarkup(
  React.createElement(ConditionalModulesSidebar, {
    subAccount: standardWithMlm,
    onNavigate: () => {},
  }),
);
console.log(
  '2. Standard avec MLM :',
  htmlStandardMlm.includes('Marketing de Réseau') &&
    htmlStandardMlm.includes('Arbre &amp; Commissions') &&
    htmlStandardMlm.includes('Closing IA &amp; Sprints') &&
    !htmlStandardMlm.includes('Santé &amp; Clinique')
    ? '✅ Section MLM présente, section Santé absente'
    : '❌ Échec rendu MLM',
);
if (
  !htmlStandardMlm.includes('Marketing de Réseau') ||
  htmlStandardMlm.includes('Santé &amp; Clinique')
) {
  throw new Error(
    'Échec : un sous-compte standard avec MLM doit afficher uniquement la section Réseau.',
  );
}

// 3. Compte Santé sans MLM : Doit afficher uniquement "Santé & Clinique"
const healthNoMlm: ActiveSubAccount = {
  id: 'SUB-8821',
  name: 'Clinique Santé',
  sector: 'healthcare',
  mlmEnabled: false,
};
const htmlHealth = ReactDOMServer.renderToStaticMarkup(
  React.createElement(ConditionalModulesSidebar, {
    subAccount: healthNoMlm,
    onNavigate: () => {},
  }),
);
console.log(
  '3. Santé sans MLM :',
  htmlHealth.includes('Santé &amp; Clinique') &&
    htmlHealth.includes('Pipeline Soins') &&
    htmlHealth.includes('Cockpit Consultation') &&
    htmlHealth.includes('Arrêté de Caisse') &&
    !htmlHealth.includes('Marketing de Réseau')
    ? '✅ Section Santé présente, section MLM absente'
    : '❌ Échec rendu Santé',
);
if (!htmlHealth.includes('Santé &amp; Clinique') || htmlHealth.includes('Marketing de Réseau')) {
  throw new Error(
    'Échec : un sous-compte santé sans MLM doit afficher uniquement la section Santé.',
  );
}

// 4. Compte Santé avec MLM : Doit afficher les deux sections
const healthWithMlm: ActiveSubAccount = {
  id: 'SUB-8822',
  name: 'Clinique & Réseau',
  sector: 'healthcare',
  mlmEnabled: true,
};
const htmlBoth = ReactDOMServer.renderToStaticMarkup(
  React.createElement(ConditionalModulesSidebar, {
    subAccount: healthWithMlm,
    onNavigate: () => {},
  }),
);
console.log(
  '4. Santé avec MLM :',
  htmlBoth.includes('Santé &amp; Clinique') && htmlBoth.includes('Marketing de Réseau')
    ? '✅ Les deux sections sont affichées simultanément'
    : '❌ Échec affichage simultané',
);
if (!htmlBoth.includes('Santé &amp; Clinique') || !htmlBoth.includes('Marketing de Réseau')) {
  throw new Error('Échec : un sous-compte santé avec MLM doit afficher les deux sections.');
}

// 5. Test des secteurs non-santé (quincaillerie, musique, architecture, agriculture, e-commerce)
const otherSectors: Array<ActiveSubAccount['sector']> = [
  'ecommerce',
  'livestock_agri',
  'hardware_retail',
  'music_creative',
  'architecture',
];

for (const sector of otherSectors) {
  const account: ActiveSubAccount = {
    id: `SUB-${sector}`,
    name: `Test ${sector}`,
    sector,
    mlmEnabled: false,
  };
  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(ConditionalModulesSidebar, {
      subAccount: account,
      onNavigate: () => {},
    }),
  );
  if (html !== '') {
    throw new Error(`Échec : le secteur ${sector} sans MLM ne doit rien afficher.`);
  }
}
console.log(
  '5. Autres secteurs métier (e-commerce, élevage, quincaillerie, musique, architecture) :',
  '✅ Tous masqués',
);

console.log('\n🎉 TOUS LES TESTS DE ConditionalModulesSidebar SONT VALIDÉS AVEC SUCCÈS !');
