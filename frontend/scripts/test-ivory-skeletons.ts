import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

console.log('═══════════════════════════════════════════════════════════════════');
console.log('🔍 VÉRIFICATION : IvorySkeletons (Composants de Chargement)');
console.log('═══════════════════════════════════════════════════════════════════\n');

const skeletonsPath = path.join(process.cwd(), 'src/components/brand/IvorySkeletons.tsx');
assert(fs.existsSync(skeletonsPath), 'IvorySkeletons.tsx introuvable');
const skeletonsContent = fs.readFileSync(skeletonsPath, 'utf8');

// 1. SkeletonBlock
assert(
  skeletonsContent.includes('export function SkeletonBlock') &&
    skeletonsContent.includes('animate-pulse') &&
    skeletonsContent.includes('bg-[#EAE5DC]'),
  'SkeletonBlock doit comporter animate-pulse et bg-[#EAE5DC]',
);

// 2. CardSkeleton
assert(
  skeletonsContent.includes('export function CardSkeleton') &&
    skeletonsContent.includes('border-[#E3DDD2]') &&
    skeletonsContent.includes('rounded-[16px]'),
  'CardSkeleton doit respecter la charte de carte Syncrolum (border-[#E3DDD2], rounded-[16px])',
);

// 3. TableSkeleton
assert(
  skeletonsContent.includes('export function TableSkeleton') &&
    skeletonsContent.includes('divide-y divide-[#E3DDD2]/70') &&
    skeletonsContent.includes('bg-[#FAF8F4]'),
  'TableSkeleton doit comporter un en-tête bg-[#FAF8F4] et séparateurs divide-[#E3DDD2]/70',
);

// 4. SettingsPageSkeleton
assert(
  skeletonsContent.includes('export function SettingsPageSkeleton') &&
    skeletonsContent.includes('lg:col-span-4') &&
    skeletonsContent.includes('lg:col-span-8'),
  'SettingsPageSkeleton doit comporter la disposition en grille 4/8 colonnes',
);

// 5. CalendarGridSkeleton
assert(
  skeletonsContent.includes('export function CalendarGridSkeleton') &&
    skeletonsContent.includes('grid grid-cols-7'),
  'CalendarGridSkeleton doit comporter la grille à 7 colonnes pour les jours du calendrier',
);

// 6. Exports dans index.ts et SkeletonBlock.tsx
const indexPath = path.join(process.cwd(), 'src/components/brand/index.ts');
const indexContent = fs.readFileSync(indexPath, 'utf8');
assert(
  indexContent.includes('SkeletonBlock') &&
    indexContent.includes('CardSkeleton') &&
    indexContent.includes('TableSkeleton') &&
    indexContent.includes('SettingsPageSkeleton') &&
    indexContent.includes('CalendarGridSkeleton'),
  'Tous les squelettes doivent être exportés depuis @/components/brand',
);

console.log(
  '✅ IvorySkeletons : Tous les squelettes (Base, Carte KPI, Tableau, Paramètres, Calendrier) sont conformes et exportés.',
);
console.log('\n───────────────────────────────────────────────────────────────────');
console.log('🎉 VALIDATION RÉUSSIE !');
console.log('───────────────────────────────────────────────────────────────────');
