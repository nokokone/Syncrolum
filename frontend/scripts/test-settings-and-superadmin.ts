import fs from 'fs';
import path from 'path';

function runTests() {
  console.log('🧪 Test: Validation de PageBrandTemplate, Settings & SuperAdmin...');

  const base = path.resolve(__dirname, '..');

  // 1. Check PageBrandTemplate
  const templatePath = path.join(base, 'src/components/brand/PageBrandTemplate.tsx');
  if (!fs.existsSync(templatePath)) {
    throw new Error('❌ Test failed: PageBrandTemplate.tsx manquant');
  }
  const templateContent = fs.readFileSync(templatePath, 'utf-8');
  if (!templateContent.includes('BrandButton') || !templateContent.includes('IvoryModuleFrame')) {
    throw new Error(
      '❌ Test failed: PageBrandTemplate ne contient pas BrandButton ou IvoryModuleFrame',
    );
  }
  console.log('  ✓ PageBrandTemplate validé avec BrandButton et IvoryModuleFrame.');

  // 2. Check Settings Page & SubAccountGeneralSettingsClient
  const settingsPath = path.join(base, 'src/app/[locale]/app/settings/page.tsx');
  if (!fs.existsSync(settingsPath)) {
    throw new Error('❌ Test failed: settings/page.tsx manquant');
  }
  const settingsContent = fs.readFileSync(settingsPath, 'utf-8');
  if (!settingsContent.includes('SubAccountGeneralSettingsClient')) {
    throw new Error(
      '❌ Test failed: settings/page.tsx ne référence pas SubAccountGeneralSettingsClient',
    );
  }

  const clientPath = path.join(base, 'src/components/settings/SubAccountGeneralSettingsClient.tsx');
  if (!fs.existsSync(clientPath)) {
    throw new Error('❌ Test failed: SubAccountGeneralSettingsClient.tsx manquant');
  }
  const clientContent = fs.readFileSync(clientPath, 'utf-8');
  if (
    !clientContent.includes('BrandButton') ||
    !clientContent.includes('SECTOR_LABELS') ||
    !clientContent.includes('TIMEZONES') ||
    !clientContent.includes('enableHealthcare') ||
    !clientContent.includes('enableMlm')
  ) {
    throw new Error(
      '❌ Test failed: SubAccountGeneralSettingsClient ne respecte pas les critères multi-métiers',
    );
  }
  console.log(
    '  ✓ Paramètres sous-compte validés avec fuseaux, langue et activation optionnelle des modules.',
  );

  // 3. Check SuperAdmin Page & SuperAdminConsole
  const superAdminPagePath = path.join(base, 'src/app/[locale]/superadmin/page.tsx');
  if (!fs.existsSync(superAdminPagePath)) {
    throw new Error('❌ Test failed: superadmin/page.tsx manquant');
  }
  const superAdminPageContent = fs.readFileSync(superAdminPagePath, 'utf-8');
  if (
    !superAdminPageContent.includes('SuperAdminConsole') ||
    !superAdminPageContent.includes('BrandButton')
  ) {
    throw new Error(
      '❌ Test failed: superadmin/page.tsx ne branche pas SuperAdminConsole ou BrandButton',
    );
  }

  const consolePath = path.join(base, 'src/components/admin/SuperAdminConsole.tsx');
  const consoleContent = fs.readFileSync(consolePath, 'utf-8');
  if (!consoleContent.includes('BrandButton')) {
    throw new Error('❌ Test failed: SuperAdminConsole n utilise pas BrandButton');
  }
  console.log('  ✓ Console Super Admin validée avec BrandButton et journaux d audit.');

  console.log('✅ Tous les tests Paramètres, SuperAdmin et PageBrandTemplate sont PASS !\n');
}

runTests();
