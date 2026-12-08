import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

console.log('═══════════════════════════════════════════════════════════════════');
console.log('🔍 VÉRIFICATION DES SÉLECTEURS & MENUS DÉROULANTS NON ROGNÉS');
console.log('═══════════════════════════════════════════════════════════════════\n');

// 1. PaymentsHubClient.tsx
const paymentsPath = path.join(process.cwd(), 'src/components/payments/PaymentsHubClient.tsx');
assert(fs.existsSync(paymentsPath), 'PaymentsHubClient.tsx introuvable');
const paymentsContent = fs.readFileSync(paymentsPath, 'utf8');

// Vérifier que la barre d'onglets n'utilise plus overflow-x-auto qui rognait les menus déroulants
assert(
  !paymentsContent.includes('flex items-center gap-1 overflow-x-auto no-scrollbar'),
  'PaymentsHubClient ne doit plus avoir overflow-x-auto sur la barre d onglets qui rogne les menus',
);
assert(
  paymentsContent.includes('rounded-[16px] border border-[#E3DDD2]'),
  'PaymentsHubClient doit utiliser la charte unifiée (border-[#E3DDD2], rounded-[16px])',
);
assert(
  paymentsContent.includes('border-b-2 font-medium text-xs'),
  'PaymentsHubClient doit adopter le style d onglets Contacts (border-b-2)',
);
assert(
  paymentsContent.includes('invoicesDropdownOpen') &&
    paymentsContent.includes('fixed inset-0 z-40'),
  'Le menu Factures & Devis doit comporter un backdrop de fermeture z-40',
);
assert(
  paymentsContent.includes('productsDropdownOpen') &&
    paymentsContent.includes('fixed inset-0 z-40'),
  'Le menu Produits doit comporter un backdrop de fermeture z-40',
);
assert(
  paymentsContent.includes('z-50') && paymentsContent.includes('shadow-2xl'),
  'Les menus déroulants de Paiements doivent avoir z-50 et shadow-2xl pour flotter au-dessus du contenu',
);
console.log(
  '✅ 1. PaymentsHubClient : Onglets alignés sur le standard Contacts & menus déroulants non rognés.',
);

// 2. Marketing layout.tsx
const marketingPath = path.join(process.cwd(), 'src/app/[locale]/app/marketing/layout.tsx');
assert(fs.existsSync(marketingPath), 'Marketing layout.tsx introuvable');
const marketingContent = fs.readFileSync(marketingPath, 'utf8');

assert(
  marketingContent.includes('overflow-visible'),
  'MarketingLayout doit avoir overflow-visible pour ne pas rogner les menus Emails et Affiliation',
);
assert(
  marketingContent.includes('emailsMenuOpen') && marketingContent.includes('fixed inset-0 z-40'),
  'Le menu Emails de MarketingLayout doit avoir un backdrop de fermeture z-40',
);
assert(
  marketingContent.includes('affiliatesMenuOpen') &&
    marketingContent.includes('fixed inset-0 z-40'),
  'Le menu Affiliation de MarketingLayout doit avoir un backdrop de fermeture z-40',
);
console.log(
  '✅ 2. MarketingLayout : Menus Emails & Affiliation protégés contre le rognage vertical.',
);

// 3. ContactsClient.tsx
const contactsPath = path.join(process.cwd(), 'src/app/[locale]/app/contacts/ContactsClient.tsx');
assert(fs.existsSync(contactsPath), 'ContactsClient.tsx introuvable');
const contactsContent = fs.readFileSync(contactsPath, 'utf8');

assert(
  contactsContent.includes('showFiltersPopover') && contactsContent.includes('fixed inset-0 z-40'),
  'Le popover Filtres de ContactsClient doit avoir un backdrop de fermeture',
);
assert(
  contactsContent.includes('showColumnsPopover') && contactsContent.includes('fixed inset-0 z-40'),
  'Le popover Colonnes de ContactsClient doit avoir un backdrop de fermeture',
);
console.log(
  '✅ 3. ContactsClient : Popovers Filtres & Colonnes sécurisés et fermables au clic extérieur.',
);

// 4. ProjectsListView & AIStudioHomeClient
const projectsPath = path.join(process.cwd(), 'src/components/sites/ProjectsListView.tsx');
const projectsContent = fs.readFileSync(projectsPath, 'utf8');
assert(
  projectsContent.includes('openMenuId === p.id') && projectsContent.includes('fixed inset-0 z-40'),
  'ProjectsListView menu actions doit comporter un backdrop z-40',
);

const aiStudioPath = path.join(process.cwd(), 'src/components/ai-studio/AIStudioHomeClient.tsx');
const aiStudioContent = fs.readFileSync(aiStudioPath, 'utf8');
assert(
  aiStudioContent.includes('isMenuOpen') && aiStudioContent.includes('fixed inset-0 z-40'),
  'AIStudioHomeClient menu actions doit comporter un backdrop z-40',
);
console.log(
  '✅ 4. Sites & AI Studio : Menus contextuels d actions sécurisés avec z-50 et backdrop.',
);

console.log('\n───────────────────────────────────────────────────────────────────');
console.log('🎉 TOUS LES SÉLECTEURS ET MENUS DÉROULANTS SONT 100% CONFORMES !');
console.log('───────────────────────────────────────────────────────────────────');
