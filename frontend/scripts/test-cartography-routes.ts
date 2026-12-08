import fs from 'fs';
import path from 'path';

function runTests() {
  console.log('🧪 Test: Validation de la Cartographie Complète des Routes V2...');

  const base = path.resolve(__dirname, '..');

  const requiredRoutes = [
    // 1. Racine, Auth & Onboarding
    {
      name: 'Root Layout',
      path: 'src/app/layout.tsx',
      check: (c: string) => c.includes('UniversalBrandEnforcer') && c.includes('#F4F1EA'),
    },
    {
      name: 'Login Page',
      path: 'src/app/[locale]/(auth)/login/page.tsx',
      check: (c: string) => c.includes('AuthSplitScreen'),
    },
    {
      name: 'Signup / Register Page',
      path: 'src/app/[locale]/(auth)/signup/page.tsx',
      check: (c: string) => c.includes('AuthSplitScreen'),
    },
    {
      name: 'Onboarding Page',
      path: 'src/app/[locale]/onboarding/page.tsx',
      check: (c: string) => c.includes('IvoryOnboardingWizard'),
    },

    // 2. Pilotage, CRM & Opérations
    {
      name: 'Dashboard Page',
      path: 'src/app/[locale]/app/dashboard/page.tsx',
      check: (c: string) => c.includes('DashboardClient'),
    },
    {
      name: 'Launchpad Page',
      path: 'src/app/[locale]/app/launchpad/page.tsx',
      check: (c: string) => c.includes('LaunchpadClient'),
    },
    {
      name: 'Conversations Page',
      path: 'src/app/[locale]/app/conversations/page.tsx',
      check: (c: string) => c.includes('ConversationsClient'),
    },
    {
      name: 'Calendars Page',
      path: 'src/app/[locale]/app/calendars/page.tsx',
      check: (c: string) => c.includes('CalendarClient'),
    },
    {
      name: 'Contacts Page',
      path: 'src/app/[locale]/app/contacts/page.tsx',
      check: (c: string) => c.includes('ContactsClient'),
    },
    {
      name: 'Opportunities Page',
      path: 'src/app/[locale]/app/opportunities/page.tsx',
      check: (c: string) => c.includes('OpportunitiesClient'),
    },
    {
      name: 'Payments Page',
      path: 'src/app/[locale]/app/payments/page.tsx',
      check: (c: string) => c.includes('PaymentsHubClient'),
    },

    // 3. Croissance, Marketing & Formations
    {
      name: 'Social Planner Page',
      path: 'src/app/[locale]/app/marketing/social-planner/page.tsx',
      check: (c: string) => c.includes('SocialPlannerPage') || c.includes('SocialPlannerView'),
    },
    {
      name: 'Email Campaigns Page',
      path: 'src/app/[locale]/app/marketing/email-campaigns/page.tsx',
      check: (c: string) => c.includes('EmailCampaignAssistant'),
    },
    {
      name: 'Social Sequences Page',
      path: 'src/app/[locale]/app/marketing/social-sequences/page.tsx',
      check: (c: string) => c.includes('SocialAndSequencesPage'),
    },
    {
      name: 'Automations Page',
      path: 'src/app/[locale]/app/automations/page.tsx',
      check: (c: string) => c.includes('AutomationsClient'),
    },
    {
      name: 'AI Studio Page',
      path: 'src/app/[locale]/app/ai-studio/page.tsx',
      check: (c: string) => c.includes('AIStudioHomeClient'),
    },
    {
      name: 'AI Agents Page',
      path: 'src/app/[locale]/app/ai-agents/page.tsx',
      check: (c: string) => c.includes('AIAgentsClient') || c.includes('AgentStudio'),
    },
    {
      name: 'Courses Page',
      path: 'src/app/[locale]/app/courses/page.tsx',
      check: (c: string) => c.includes('IvoryRemainingModulesSuite'),
    },
    {
      name: 'Sites / Funnels Page',
      path: 'src/app/[locale]/app/sites/page.tsx',
      check: (c: string) => c.includes('Sites') || c.length > 50,
    },
  ];

  for (const route of requiredRoutes) {
    const fullPath = path.join(base, route.path);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`❌ Test failed: Fichier de route manquant: ${route.path}`);
    }
    const content = fs.readFileSync(fullPath, 'utf-8');
    if (!route.check(content)) {
      throw new Error(`❌ Test failed: Le contenu de ${route.path} ne respecte pas les critères.`);
    }
    console.log(`  ✓ Route ${route.name} (${route.path}) validée.`);
  }

  console.log('✅ Toutes les routes de la cartographie sont présentes et conformes !\n');
}

runTests();
