// GET /api/syncrolum/launchpad/status
// Real-time calculation of launchpad progress, categories, quick connections, and rewards.
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg } from '../../_helpers';

export type LaunchpadCategoryKey =
  | 'FOUNDATIONAL'
  | 'MARKETING_LEADS'
  | 'SALES_CONVERSATIONS'
  | 'WEBSITE_MONETIZATION'
  | 'NETWORK_TEAM';

export type LaunchpadStep = {
  key: string;
  category: LaunchpadCategoryKey;
  title: string;
  description: string;
  completed: boolean;
  progress: number; // 0 or 100
  href: string;
  videoUrl?: string;
  videoDuration?: string;
};

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const orgId = auth.organizationId;
    const org = await prisma.organization.findUnique({
      where: { id: orgId },
      include: {
        launchpadRewardClaims: true,
      },
    });

    const currentUser = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { name: true },
    });

    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    // Preserve 100% of the 10 existing step detectors + complementary checks
    const [
      contactsCount,
      dealsCount,
      tasksCount,
      appointmentsCount,
      formsCount,
      campaignsCount,
      sitesCount,
      automationsCount,
      testimonialsCount,
      bulkImportsCount,
      socialConnections,
      teamMembersCount,
      teamInvitationsCount,
      mlmContactsCount,
    ] = await Promise.all([
      prisma.contact.count({ where: { organizationId: orgId } }),
      prisma.deal.count({ where: { organizationId: orgId } }),
      prisma.task.count({ where: { organizationId: orgId } }),
      prisma.appointment.count({ where: { organizationId: orgId } }),
      prisma.form.count({ where: { organizationId: orgId } }),
      prisma.campaign.count({ where: { organizationId: orgId } }),
      prisma.site.count({ where: { organizationId: orgId } }).catch(() => 0),
      prisma.automation.count({ where: { organizationId: orgId } }).catch(() => 0),
      prisma.testimonial.count({ where: { organizationId: orgId } }).catch(() => 0),
      prisma.contactBulkActionJob
        .count({ where: { organizationId: orgId, type: 'IMPORT_CSV' } })
        .catch(() => 0),
      prisma.socialConnection.findMany({ where: { organizationId: orgId } }).catch(() => []),
      prisma.organizationMember.count({ where: { organizationId: orgId } }).catch(() => 1),
      prisma.teamInvitation.count({ where: { organizationId: orgId } }).catch(() => 0),
      prisma.contact
        .count({ where: { organizationId: orgId, mlmRole: { in: ['ACTIF', 'LEADER'] } } })
        .catch(() => 0),
    ]);

    // 10 Canonical Steps categorized into 5 distinct areas
    const steps: LaunchpadStep[] = [
      // 1. FOUNDATIONAL (Configuration de base)
      {
        key: 'org',
        category: 'FOUNDATIONAL',
        title: 'Créer votre organisation',
        description: `Votre organisation « ${org.name} » est configurée et active.`,
        completed: true,
        progress: 100,
        href: '/app/settings',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-org.mp4',
        videoDuration: '2:15',
      },
      {
        key: 'contact',
        category: 'FOUNDATIONAL',
        title: 'Ajouter votre premier contact',
        description: 'Créez un contact manuellement ou utilisez le formulaire rapide.',
        completed: contactsCount > 0,
        progress: contactsCount > 0 ? 100 : 0,
        href: '/app/contacts',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-contacts.mp4',
        videoDuration: '3:40',
      },
      {
        key: 'contact_import',
        category: 'FOUNDATIONAL',
        title: 'Importer votre carnet d’adresses CSV',
        description: 'Importez en masse vos prospects avec mapping intelligent des colonnes.',
        completed: bulkImportsCount > 0 || contactsCount >= 5,
        progress: bulkImportsCount > 0 || contactsCount >= 5 ? 100 : 0,
        href: '/app/contacts',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-import.mp4',
        videoDuration: '4:10',
      },
      {
        key: 'task',
        category: 'FOUNDATIONAL',
        title: 'Planifier votre première tâche',
        description: 'Organisez vos relances quotidiennes pour ne manquer aucun prospect.',
        completed: tasksCount > 0,
        progress: tasksCount > 0 ? 100 : 0,
        href: '/app/tasks',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-tasks.mp4',
        videoDuration: '2:30',
      },

      // 2. MARKETING_LEADS (Marketing & Génération de leads)
      {
        key: 'form',
        category: 'MARKETING_LEADS',
        title: 'Créer un formulaire de capture',
        description: 'Capturez automatiquement les coordonnées de vos futurs clients.',
        completed: formsCount > 0,
        progress: formsCount > 0 ? 100 : 0,
        href: '/app/forms',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-forms.mp4',
        videoDuration: '3:20',
      },
      {
        key: 'campaign',
        category: 'MARKETING_LEADS',
        title: 'Préparer votre première campagne marketing',
        description: 'Diffusez vos emails, SMS ou messages WhatsApp en quelques clics.',
        completed: campaignsCount > 0,
        progress: campaignsCount > 0 ? 100 : 0,
        href: '/app/marketing/emails',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-campaigns.mp4',
        videoDuration: '5:00',
      },
      {
        key: 'automation',
        category: 'MARKETING_LEADS',
        title: 'Activer une automatisation intelligente',
        description: 'Automatisez vos séquences de bienvenue et notifications de prospects.',
        completed: automationsCount > 0,
        progress: automationsCount > 0 ? 100 : 0,
        href: '/app/automations',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-automations.mp4',
        videoDuration: '4:45',
      },

      // 3. SALES_CONVERSATIONS (Ventes & Conversations)
      {
        key: 'deal',
        category: 'SALES_CONVERSATIONS',
        title: 'Créer une opportunité dans le pipeline',
        description: 'Suivez le parcours de vos prospects dans votre pipeline Kanban.',
        completed: dealsCount > 0,
        progress: dealsCount > 0 ? 100 : 0,
        href: '/app/opportunities',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-deals.mp4',
        videoDuration: '3:15',
      },
      {
        key: 'appointment',
        category: 'SALES_CONVERSATIONS',
        title: 'Planifier un rendez-vous sur votre agenda',
        description: 'Synchronisez vos créneaux et laissez vos prospects réserver directement.',
        completed: appointmentsCount > 0,
        progress: appointmentsCount > 0 ? 100 : 0,
        href: '/app/calendars',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-calendars.mp4',
        videoDuration: '3:50',
      },

      // 4. WEBSITE_MONETIZATION (Site web & Monétisation)
      {
        key: 'site',
        category: 'WEBSITE_MONETIZATION',
        title: 'Publier votre premier site web ou tunnel',
        description: 'Choisissez un modèle premium et mettez votre offre en ligne.',
        completed: sitesCount > 0,
        progress: sitesCount > 0 ? 100 : 0,
        href: '/app/sites',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-sites.mp4',
        videoDuration: '6:10',
      },
      {
        key: 'reputation',
        category: 'WEBSITE_MONETIZATION',
        title: 'Collecter votre premier témoignage client',
        description: 'Renforcez votre preuve sociale en recueillant des avis authentiques.',
        completed: testimonialsCount > 0,
        progress: testimonialsCount > 0 ? 100 : 0,
        href: '/app/reputation',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-reputation.mp4',
        videoDuration: '2:50',
      },

      // 5. NETWORK_TEAM (Marketing Relationnel & Équipe)
      {
        key: 'mlm_network',
        category: 'NETWORK_TEAM',
        title: 'Structurer votre réseau & Plan 48h',
        description: 'Activez vos filleuls et suivez vos paliers de duplication d’équipe.',
        completed: mlmContactsCount > 0,
        progress: mlmContactsCount > 0 ? 100 : 0,
        href: '/app/network-marketing',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-network.mp4',
        videoDuration: '4:30',
      },
      {
        key: 'team_invite',
        category: 'NETWORK_TEAM',
        title: 'Inviter vos collaborateurs et équipiers',
        description: 'Ajoutez les membres de votre équipe pour collaborer en temps réel.',
        completed: teamMembersCount > 1 || teamInvitationsCount > 0,
        progress: teamMembersCount > 1 || teamInvitationsCount > 0 ? 100 : 0,
        href: '/app/settings/team',
        videoUrl: 'https://assets.syncrolum.com/videos/onboarding-team.mp4',
        videoDuration: '2:40',
      },
    ];

    // Compute progress metrics
    const totalSteps = steps.length;
    const completedSteps = steps.filter((s) => s.completed).length;
    const overallPercentage = Math.round((completedSteps / totalSteps) * 100);

    const categories: LaunchpadCategoryKey[] = [
      'FOUNDATIONAL',
      'MARKETING_LEADS',
      'SALES_CONVERSATIONS',
      'WEBSITE_MONETIZATION',
      'NETWORK_TEAM',
    ];

    const categoryProgress = categories.reduce<
      Record<LaunchpadCategoryKey, { total: number; completed: number; percentage: number }>
    >(
      (acc, cat) => {
        const catSteps = steps.filter((s) => s.category === cat);
        const catDone = catSteps.filter((s) => s.completed).length;
        acc[cat] = {
          total: catSteps.length,
          completed: catDone,
          percentage: catSteps.length > 0 ? Math.round((catDone / catSteps.length) * 100) : 0,
        };
        return acc;
      },
      {} as Record<LaunchpadCategoryKey, { total: number; completed: number; percentage: number }>,
    );

    // Quick Connections detection
    const fbConnected = socialConnections.some((c) => c.platform === 'FACEBOOK');
    const googleConnected = socialConnections.some((c) => c.platform === 'GOOGLE');

    const quickConnections = {
      mobileApp: true, // PWA is ready and available
      whatsapp: Boolean(process.env.WA_SENDER_API_KEY || campaignsCount > 0),
      paymentsBictorysStripe: Boolean(
        process.env.BICTORYS_API_KEY || process.env.STRIPE_SECRET_KEY,
      ),
      webchat: sitesCount > 0,
      facebookMessenger: fbConnected,
      googleBusiness: googleConnected,
      teamInvited: teamMembersCount > 1 || teamInvitationsCount > 0,
    };

    // Rewards status calculation
    const claims = org.launchpadRewardClaims || [];
    const getRewardStatus = (
      key: 'KICKOFF_CALL' | 'FIRST_TASK' | 'PAID_PLAN',
      unlockedCondition: boolean,
    ): 'CLAIMED' | 'UNLOCKED' | 'LOCKED' => {
      const claim = claims.find((c) => c.rewardKey === key);
      if (claim && claim.status === 'CLAIMED') return 'CLAIMED';
      if (unlockedCondition) return 'UNLOCKED';
      return 'LOCKED';
    };

    const rewards = {
      KICKOFF_CALL: {
        key: 'KICKOFF_CALL',
        title: 'Session Stratégique 1-on-1 (30 min)',
        description: 'Un onboarding personnalisé avec un expert produit Syncrolum.',
        status: getRewardStatus('KICKOFF_CALL', completedSteps >= 3),
        unlockedAtThreshold: '3 étapes complétées',
      },
      FIRST_TASK: {
        key: 'FIRST_TASK',
        title: '50 Crédits SMS & IA offerts',
        description: 'Booster immédiat pour vos premières campagnes d’envoi.',
        status: getRewardStatus('FIRST_TASK', completedSteps >= 6),
        unlockedAtThreshold: '6 étapes complétées',
      },
      PAID_PLAN: {
        key: 'PAID_PLAN',
        title: 'Accès VIP Templates MLM & Funnels',
        description: 'Débloquez toute la bibliothèque de tunnels pré-configurés.',
        status: getRewardStatus('PAID_PLAN', completedSteps >= 9),
        unlockedAtThreshold: '9 étapes complétées',
      },
    };

    return NextResponse.json({
      organization: {
        id: org.id,
        name: org.name,
      },
      userName: currentUser?.name || 'Champion',
      overallProgress: {
        totalSteps,
        completedSteps,
        percentage: overallPercentage,
      },
      categoryProgress,
      steps,
      quickConnections,
      rewards,
    });
  });
}
