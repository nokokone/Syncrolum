import { execSync } from 'child_process';

const SUITES = [
  { name: '1. Tokens & Design System', cmd: 'npx tsx scripts/test-design-system-tokens.ts' },
  {
    name: '2. Sidebar & Isolation Métier',
    cmd: 'npx tsx scripts/test-conditional-modules-sidebar.ts',
  },
  {
    name: '3. Modal Sous-Comptes & Presets',
    cmd: 'npx tsx scripts/test-create-subaccount-modal.ts',
  },
  {
    name: '4. Toolbar & Account Switcher',
    cmd: 'npx tsx scripts/test-dashboard-account-toolbar.ts',
  },
  { name: '5. Shell Global Syncrolum', cmd: 'npx tsx scripts/test-syncrolum-shell.ts' },
  {
    name: '6. Panneau de Synthèse Exécutif',
    cmd: 'npx tsx scripts/test-executive-summary-panel.ts',
  },
  { name: '7. Tableau de Bord Ivoire', cmd: 'npx tsx scripts/test-ivory-dashboard-overview.ts' },
  { name: '8. Vue Auth Split Ivoire', cmd: 'npx tsx scripts/test-ivory-auth-split-view.ts' },
  { name: '9. Fiches CRM 360 & Contacts', cmd: 'npx tsx scripts/test-crm-components.ts' },
  { name: '10. Social Planner & Séquences', cmd: 'npx tsx scripts/test-social-planner-tokens.ts' },
  {
    name: '11. Console Super Admin & Gouvernance',
    cmd: 'npx tsx scripts/test-super-admin-console.ts',
  },
  {
    name: '12. Cadre de Module Ivoire (IvoryModuleFrame)',
    cmd: 'npx tsx scripts/test-ivory-module-frame.ts',
  },
  {
    name: '13. Serveur Live & Isolation Sectorielle',
    cmd: 'node scripts/test-healthcare-rules.js',
  },
  {
    name: '14. Assistant Onboarding Ivoire (IvoryOnboardingWizard)',
    cmd: 'npx tsx scripts/test-ivory-onboarding-wizard.ts',
  },
  {
    name: '15. Suite Modules Restants (IvoryRemainingModulesSuite)',
    cmd: 'npx tsx scripts/test-ivory-remaining-modules-suite.ts',
  },
  {
    name: '16. Architecture Paramètres Sous-Compte (Settings)',
    cmd: 'npx tsx scripts/test-subaccount-settings-architecture.ts',
  },
  {
    name: '17. Harmonisation Visuelle (UniversalBrandEnforcer)',
    cmd: 'npx tsx scripts/test-universal-brand-enforcer.ts',
  },
  {
    name: '18. Composant Bouton Unifié (BrandButton)',
    cmd: 'npx tsx scripts/test-brand-button.ts',
  },
  {
    name: '19. Cartographie Complète des Pages App Router',
    cmd: 'npx tsx scripts/test-cartography-routes.ts',
  },
  {
    name: '20. Paramètres, SuperAdmin & PageBrandTemplate',
    cmd: 'npx tsx scripts/test-settings-and-superadmin.ts',
  },
  {
    name: '21. Sélecteurs & Menus Déroulants Non Rognés',
    cmd: 'npx tsx scripts/test-dropdown-overflow-fix.ts',
  },
  {
    name: '22. Navigation Mode Agence (AgencyNavigationHeader)',
    cmd: 'npx tsx scripts/test-agency-navigation-header.ts',
  },
  {
    name: '23. Squelettes de Chargement Ivoire (IvorySkeletons)',
    cmd: 'npx tsx scripts/test-ivory-skeletons.ts',
  },
  {
    name: '24. Navigation Fluide & Désactivation Spinners (SmoothRouteLink)',
    cmd: 'npx tsx scripts/test-smooth-route-link.ts',
  },
  {
    name: '25. Page Paramètres Ivoire & Menus Formations (IvorySettingsPage)',
    cmd: 'npx tsx scripts/test-ivory-settings-page.ts',
  },
];

console.log('═══════════════════════════════════════════════════════════════════');
console.log('🚀 SUITE COMPLÈTE DE QUALIFICATION — SYNCROLUM OS V2 (PHASES 1 À 8)');
console.log('═══════════════════════════════════════════════════════════════════\n');

let passed = 0;
let failed = 0;

for (const suite of SUITES) {
  process.stdout.write(`⏳ ${suite.name}... `);
  try {
    execSync(suite.cmd, { stdio: 'pipe', encoding: 'utf-8' });
    console.log('✅ PASS');
    passed++;
  } catch (err: any) {
    console.log('❌ FAIL');
    console.error(err.stdout || err.message);
    failed++;
  }
}

console.log('\n───────────────────────────────────────────────────────────────────');
console.log(
  `📊 Résultat Final : ${passed}/${SUITES.length} suites réussies (${Math.round((passed / SUITES.length) * 100)}%)`,
);
console.log('───────────────────────────────────────────────────────────────────\n');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('🎉 TOUTES LES PHASES SONT VALIDÉES ET PRÊTES POUR DÉPLOIEMENT !');
}
