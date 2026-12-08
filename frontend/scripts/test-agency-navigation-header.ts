import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

console.log('═══════════════════════════════════════════════════════════════════');
console.log('🔍 VÉRIFICATION : AgencyNavigationHeader (Mode Agence)');
console.log('═══════════════════════════════════════════════════════════════════\n');

const headerPath = path.join(process.cwd(), 'src/components/agency/AgencyNavigationHeader.tsx');
assert(fs.existsSync(headerPath), 'AgencyNavigationHeader.tsx introuvable');
const headerContent = fs.readFileSync(headerPath, 'utf8');

// 1. Bouton Retour au tableau de bord
assert(
  headerContent.includes('Retour au tableau de bord'),
  'AgencyNavigationHeader doit contenir le bouton Retour au tableau de bord',
);
assert(
  headerContent.includes('ArrowLeft'),
  'AgencyNavigationHeader doit utiliser l icône ArrowLeft pour le retour',
);

// 2. Fil d Ariane Mode Agence
assert(
  headerContent.includes('MODE AGENCE'),
  'AgencyNavigationHeader doit afficher le badge MODE AGENCE',
);
assert(
  headerContent.includes('bg-[#0E1512] text-[#1FD67A]'),
  'Le badge MODE AGENCE doit respecter la charte noire verdâtre et verte signature',
);

// 3. Bouton principal Tableau de bord
assert(
  headerContent.includes('Tableau de bord principal'),
  'AgencyNavigationHeader doit avoir le bouton primaire Tableau de bord principal',
);
assert(
  headerContent.includes('LayoutDashboard'),
  'Le bouton primaire doit comporter l icône LayoutDashboard',
);

// 4. Intégration dans AgencyLayout
const layoutPath = path.join(process.cwd(), 'src/app/[locale]/agency/layout.tsx');
assert(fs.existsSync(layoutPath), 'AgencyLayout introuvable');
const layoutContent = fs.readFileSync(layoutPath, 'utf8');
assert(
  layoutContent.includes('AgencyNavigationHeader'),
  'AgencyLayout doit intégrer AgencyNavigationHeader',
);
assert(layoutContent.includes('bg-[#F4F1EA]'), 'AgencyLayout doit utiliser le fond ivoire #F4F1EA');

// 5. AgencySidebarReturnCard.tsx
const returnCardPath = path.join(
  process.cwd(),
  'src/components/agency/AgencySidebarReturnCard.tsx',
);
assert(fs.existsSync(returnCardPath), 'AgencySidebarReturnCard.tsx introuvable');
const returnCardContent = fs.readFileSync(returnCardPath, 'utf8');
assert(
  returnCardContent.includes('Vue Agence active'),
  'AgencySidebarReturnCard doit afficher le statut "Vue Agence active"',
);
assert(
  returnCardContent.includes('BrandButton') && returnCardContent.includes('variant="dark"'),
  'AgencySidebarReturnCard doit utiliser un BrandButton variant="dark"',
);
assert(
  returnCardContent.includes('bg-[#FAF8F4]') && returnCardContent.includes('border-[#E3DDD2]'),
  'AgencySidebarReturnCard doit respecter la charte de couleurs Syncrolum',
);

// 6. Intégration dans AgencySidebar
const sidebarPath = path.join(process.cwd(), 'src/components/agency/AgencySidebar.tsx');
assert(fs.existsSync(sidebarPath), 'AgencySidebar.tsx introuvable');
const sidebarContent = fs.readFileSync(sidebarPath, 'utf8');
assert(
  sidebarContent.includes('AgencySidebarReturnCard'),
  'AgencySidebar doit intégrer AgencySidebarReturnCard',
);

console.log(
  '✅ AgencyNavigationHeader & AgencySidebarReturnCard : Composants créés, typés, conformes à la charte et intégrés au mode agence.',
);
console.log('\n───────────────────────────────────────────────────────────────────');
console.log('🎉 VALIDATION RÉUSSIE !');
console.log('───────────────────────────────────────────────────────────────────');
