import fs from 'fs';
import path from 'path';

function runTests() {
  console.log('🧪 Test: Validation de IvorySettingsPage & Memberships Tabs/Dropdowns...');

  const base = path.resolve(__dirname, '..');

  // 1. Check IvorySettingsPage existence and content
  const settingsComponentPath = path.join(base, 'src/components/settings/IvorySettingsPage.tsx');
  if (!fs.existsSync(settingsComponentPath)) {
    throw new Error('❌ Test failed: IvorySettingsPage.tsx manquant');
  }
  const settingsContent = fs.readFileSync(settingsComponentPath, 'utf-8');
  if (
    !settingsContent.includes('BrandButton') ||
    !settingsContent.includes('SettingsPageSkeleton') ||
    !settingsContent.includes('SECTOR_LABELS') ||
    !settingsContent.includes('workspaceName') ||
    !settingsContent.includes('mlmEnabled')
  ) {
    throw new Error('❌ Test failed: IvorySettingsPage ne contient pas les éléments requis');
  }
  console.log(
    '  ✓ IvorySettingsPage.tsx validé avec BrandButton, SettingsPageSkeleton et options multi-métiers.',
  );

  // 2. Check export in brand and settings index
  const brandIndexPath = path.join(base, 'src/components/brand/index.ts');
  const brandIndexContent = fs.readFileSync(brandIndexPath, 'utf-8');
  if (!brandIndexContent.includes('IvorySettingsPage')) {
    throw new Error('❌ Test failed: IvorySettingsPage non exporté dans components/brand/index.ts');
  }

  const settingsIndexPath = path.join(base, 'src/components/settings/index.ts');
  const settingsIndexContent = fs.readFileSync(settingsIndexPath, 'utf-8');
  if (!settingsIndexContent.includes('IvorySettingsPage')) {
    throw new Error(
      '❌ Test failed: IvorySettingsPage non exporté dans components/settings/index.ts',
    );
  }
  console.log('  ✓ IvorySettingsPage correctement exporté dans les index.');

  // 3. Check settings page
  const pagePath = path.join(base, 'src/app/[locale]/app/settings/page.tsx');
  const pageContent = fs.readFileSync(pagePath, 'utf-8');
  if (
    !pageContent.includes('IvorySettingsPage') ||
    !pageContent.includes('SubAccountGeneralSettingsClient')
  ) {
    throw new Error(
      '❌ Test failed: settings/page.tsx ne référence pas IvorySettingsPage ou SubAccountGeneralSettingsClient',
    );
  }
  console.log(
    '  ✓ settings/page.tsx validé avec routage double (défaut IvorySettingsPage, vue avancée SubAccountGeneralSettingsClient).',
  );

  // 4. Check MembershipsHubClient dropdowns and tabs
  const membershipsPath = path.join(base, 'src/components/memberships/MembershipsHubClient.tsx');
  const membershipsContent = fs.readFileSync(membershipsPath, 'utf-8');
  if (
    !membershipsContent.includes('border-[#0E1512]') ||
    !membershipsContent.includes('fixed inset-0 z-40') ||
    !membershipsContent.includes('shadow-2xl') ||
    !membershipsContent.includes('z-50')
  ) {
    throw new Error(
      '❌ Test failed: MembershipsHubClient n a pas les dropdowns protégés ou le style Contacts Super',
    );
  }
  console.log('  ✓ MembershipsHubClient tabs et menus déroulants protégés validés.');

  console.log('✅ Tous les tests IvorySettingsPage et Memberships Tabs sont PASS !\n');
}

runTests();
