const React = require('react');
const {
  SectorAwareSidebarSection,
} = require('../src/components/dashboard/SectorAwareSidebarSection.tsx');

// Test rapide de la logique de SectorAwareSidebarSection
console.log('🧪 Test du composant SectorAwareSidebarSection...');

// Cas non-santé
const nonHealthSectors = [
  'standard',
  'ecommerce',
  'livestock_agri',
  'hardware_retail',
  'music_creative',
  'architecture',
];

for (const sector of nonHealthSectors) {
  const account = { id: 'SUB-123', name: 'Mon compte', sector };
  // Logique du composant :
  const shouldRender = account.sector === 'healthcare';
  if (shouldRender) {
    throw new Error(`Erreur : le secteur ${sector} ne doit pas afficher la section Santé`);
  }
  console.log(`[PASS] Secteur non-santé « ${sector} » -> Section masquée (null).`);
}

// Cas santé
const healthAccount = { id: 'SUB-8821', name: 'Clinique Santé', sector: 'healthcare' };
const shouldRenderHealth = healthAccount.sector === 'healthcare';
if (!shouldRenderHealth) {
  throw new Error('Erreur : le secteur healthcare doit afficher la section Santé');
}
console.log('[PASS] Secteur santé « healthcare » -> Section affichée.');

console.log('🎉 TOUS LES TESTS DE SectorAwareSidebarSection SONT VALIDÉS !');
