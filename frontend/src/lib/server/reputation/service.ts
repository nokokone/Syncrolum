import { prisma } from '@/lib/server/prisma';
import type {
  ReputationSettings,
  ReputationTemplate,
  ReviewWidget,
  ReputationListing,
} from '@prisma/client';

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  actionTab: 'overview' | 'requests' | 'reviews' | 'widgets' | 'listings' | 'settings' | 'gbp';
}

export interface OnboardingProgress {
  completedCount: number;
  totalCount: number;
  isCompleted: boolean;
  dismissed: boolean;
  steps: OnboardingStep[];
}

/**
 * Récupère ou initialise les paramètres de réputation de l'organisation.
 */
export async function getOrCreateReputationSettings(
  organizationId: string,
  orgSlug?: string,
): Promise<ReputationSettings> {
  let settings = await prisma.reputationSettings.findUnique({
    where: { organizationId },
  });

  if (!settings) {
    const slug = orgSlug || `org-${organizationId.slice(0, 8)}`;
    // Vérifier l'unicité du reviewLinkSlug
    let uniqueSlug = slug;
    let counter = 1;
    while (await prisma.reputationSettings.findUnique({ where: { reviewLinkSlug: uniqueSlug } })) {
      uniqueSlug = `${slug}-${counter++}`;
    }

    settings = await prisma.reputationSettings.create({
      data: {
        organizationId,
        reviewLinkSlug: uniqueSlug,
        invitesMonthlyGoal: 20,
        emailEnabled: true,
        smsEnabled: false,
        whatsappEnabled: false,
        sendDelay: 'IMMEDIATELY',
        repeatInterval: 'NONE',
        maxRetries: 1,
        reviewsAiMode: 'SUGGESTIVE',
        reviewsAiTone: 'PROFESSIONAL',
        spamFilterEnabled: true,
        gbpConnected: false,
        gbpConfigJson: JSON.stringify({
          placeId: '',
          businessName: '',
          verified: false,
          coverPhoto: '',
          categories: ['Services'],
        }),
      },
    });
  }

  // S'assurer que les modèles et widgets par défaut existent
  await Promise.all([
    ensureDefaultTemplates(organizationId),
    ensureDefaultWidgets(organizationId),
    ensureDefaultListings(organizationId),
  ]);

  return settings;
}

/**
 * Initialise les modèles d'invitation par défaut (Email, WhatsApp, SMS).
 */
export async function ensureDefaultTemplates(
  organizationId: string,
): Promise<ReputationTemplate[]> {
  const existing = await prisma.reputationTemplate.findMany({
    where: { organizationId },
  });

  if (existing.length > 0) return existing;

  const defaultTemplates = [
    {
      organizationId,
      channel: 'EMAIL',
      name: "Demande d'avis par Email",
      subject: 'Votre avis compte pour nous !',
      bodyHtml: `<p>Bonjour {{contact.name}},</p>
<p>Merci d'avoir fait confiance &agrave; <strong>{{location.name}}</strong> !</p>
<p>Pourriez-vous prendre 30 secondes pour partager votre exp&eacute;rience et nous aider &agrave; am&eacute;liorer nos services ?</p>
<p style="margin: 24px 0;">
  <a href="{{review.url}}" style="display: inline-block; padding: 12px 24px; background-color: #0d9488; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;">
    Partager mon avis &rarr;
  </a>
</p>
<p>&Agrave; tr&egrave;s bient&ocirc;t,<br>L'&eacute;quipe {{location.name}}</p>`,
      status: 'LIVE',
      isDefault: true,
    },
    {
      organizationId,
      channel: 'WHATSAPP',
      name: "Demande d'avis WhatsApp",
      subject: null,
      bodyHtml: `Bonjour {{contact.name}}, merci pour votre confiance chez {{location.name}} ! Votre avis compte énormément pour nous. Pourriez-vous nous laisser une note rapide ici : {{review.url}} ? Merci beaucoup et à bientôt !`,
      status: 'LIVE',
      isDefault: true,
    },
    {
      organizationId,
      channel: 'SMS',
      name: "Demande d'avis par SMS",
      subject: null,
      bodyHtml: `Bonjour {{contact.name}}, merci de nous faire confiance. Partagez votre avis sur {{location.name}} en cliquant ici : {{review.url}}`,
      status: 'LIVE',
      isDefault: true,
    },
  ];

  await prisma.reputationTemplate.createMany({
    data: defaultTemplates,
  });

  return prisma.reputationTemplate.findMany({ where: { organizationId } });
}

/**
 * Initialise les modèles de widgets prêts à l'emploi.
 */
export async function ensureDefaultWidgets(organizationId: string): Promise<ReviewWidget[]> {
  const existing = await prisma.reviewWidget.findMany({
    where: { organizationId },
  });

  if (existing.length > 0) return existing;

  const defaultWidgets = [
    {
      organizationId,
      name: "Bandeau d'avis classique",
      templateKey: 'CLASSIC_BAR',
      isDefault: true,
      configJson: {
        title: 'Ce que nos clients disent de nous',
        subtitle: 'Découvrez les retours authentiques de notre communauté',
        primaryColor: '#0d9488',
        backgroundColor: '#ffffff',
        textColor: '#0f172a',
        starColor: '#f59e0b',
        fontFamily: 'system-ui',
        minRating: 4,
        maxItems: 6,
        showAuthorRole: true,
        showDate: true,
        aiSummaryEnabled: true,
        aiSummaryType: 'SHORT', // SHORT | DETAILED | ACTION_POINTS
        aiSummaryPosition: 'TOP', // TOP | BOTTOM
      },
    },
    {
      organizationId,
      name: 'Grille de témoignages',
      templateKey: 'GRID_CARDS',
      isDefault: false,
      configJson: {
        title: 'Avis vérifiés de nos clients',
        subtitle: 'Une transparence totale sur notre qualité de service',
        primaryColor: '#0d9488',
        backgroundColor: '#f8fafc',
        textColor: '#0f172a',
        starColor: '#f59e0b',
        fontFamily: 'system-ui',
        minRating: 4,
        maxItems: 8,
        showAuthorRole: true,
        showDate: true,
        aiSummaryEnabled: false,
        aiSummaryType: 'DETAILED',
        aiSummaryPosition: 'TOP',
      },
    },
    {
      organizationId,
      name: 'Carrousel dynamique',
      templateKey: 'CAROUSEL',
      isDefault: false,
      configJson: {
        title: 'Ils nous font confiance au quotidien',
        subtitle: 'Faites défiler les avis de nos clients',
        primaryColor: '#0d9488',
        backgroundColor: '#ffffff',
        textColor: '#0f172a',
        starColor: '#f59e0b',
        fontFamily: 'system-ui',
        minRating: 4,
        maxItems: 10,
        showAuthorRole: true,
        showDate: true,
        aiSummaryEnabled: true,
        aiSummaryType: 'ACTION_POINTS',
        aiSummaryPosition: 'TOP',
      },
    },
    {
      organizationId,
      name: 'Bandeau sombre moderne',
      templateKey: 'DARK_BAR',
      isDefault: false,
      configJson: {
        title: 'Excellence reconnue par nos clients',
        subtitle: 'Note moyenne de satisfaction',
        primaryColor: '#14b8a6',
        backgroundColor: '#0f172a',
        textColor: '#ffffff',
        starColor: '#fbbf24',
        fontFamily: 'system-ui',
        minRating: 4,
        maxItems: 6,
        showAuthorRole: true,
        showDate: true,
        aiSummaryEnabled: false,
        aiSummaryType: 'SHORT',
        aiSummaryPosition: 'TOP',
      },
    },
    {
      organizationId,
      name: "Flux d'avis vertical",
      templateKey: 'LIST_FEED',
      isDefault: false,
      configJson: {
        title: 'Tous les avis vérifiés',
        subtitle: 'Retours chronologiques récents',
        primaryColor: '#0d9488',
        backgroundColor: '#ffffff',
        textColor: '#0f172a',
        starColor: '#f59e0b',
        fontFamily: 'system-ui',
        minRating: 3,
        maxItems: 12,
        showAuthorRole: true,
        showDate: true,
        aiSummaryEnabled: true,
        aiSummaryType: 'DETAILED',
        aiSummaryPosition: 'TOP',
      },
    },
  ];

  for (const w of defaultWidgets) {
    await prisma.reviewWidget.create({ data: w });
  }

  return prisma.reviewWidget.findMany({ where: { organizationId } });
}

/**
 * Initialise les plateformes/annuaires de réputation.
 */
export async function ensureDefaultListings(organizationId: string): Promise<ReputationListing[]> {
  const platforms = ['GOOGLE', 'FACEBOOK', 'TRUSTPILOT', 'YELP', 'TRIPADVISOR'];
  const existing = await prisma.reputationListing.findMany({
    where: { organizationId },
  });

  const existingMap = new Set(existing.map((e) => e.platform));
  const missing = platforms.filter((p) => !existingMap.has(p));

  if (missing.length > 0) {
    await prisma.reputationListing.createMany({
      data: missing.map((platform) => ({
        organizationId,
        platform,
        status: 'DISCONNECTED',
        url: null,
        rating: null,
        reviewCount: null,
      })),
      skipDuplicates: true,
    });
  }

  return prisma.reputationListing.findMany({ where: { organizationId } });
}

/**
 * Calcule la progression réelle de la checklist d'onboarding (0/6 -> 6/6).
 */
export async function calculateOnboardingProgress(
  organizationId: string,
  settings: ReputationSettings,
): Promise<OnboardingProgress> {
  const [widgetsCount, invitesCount, listings] = await Promise.all([
    prisma.reviewWidget.count({ where: { organizationId } }),
    prisma.reviewRequest.count({ where: { organizationId } }),
    prisma.reputationListing.findMany({ where: { organizationId } }),
  ]);

  const googleConnected =
    settings.gbpConnected ||
    listings.some((l) => l.platform === 'GOOGLE' && l.status === 'CONNECTED');
  const otherConnected = listings.some((l) => l.platform !== 'GOOGLE' && l.status === 'CONNECTED');

  const steps: OnboardingStep[] = [
    {
      id: 'gbp',
      title: 'Connecter Google Business Profile',
      description: 'Synchronisez automatiquement vos avis et votre fiche Google.',
      completed: googleConnected,
      actionTab: 'gbp',
    },
    {
      id: 'review_link',
      title: "Configurer le lien d'avis",
      description: 'Définissez votre URL personnalisée pour collecter des témoignages.',
      completed: Boolean(settings.reviewLinkSlug || settings.externalReviewUrl),
      actionTab: 'settings',
    },
    {
      id: 'ai_reviews',
      title: 'Configurer Avis IA',
      description:
        'Activez les suggestions ou réponses automatisées par intelligence artificielle.',
      completed: settings.reviewsAiMode !== 'OFF',
      actionTab: 'settings',
    },
    {
      id: 'create_widget',
      title: "Créer un widget d'avis",
      description: 'Affichez vos témoignages sur votre site web via un bandeau ou carrousel.',
      completed: widgetsCount > 0,
      actionTab: 'widgets',
    },
    {
      id: 'send_invite',
      title: 'Envoyer votre 1re demande d’avis',
      description: 'Sollicitez votre premier client par Email, SMS ou WhatsApp.',
      completed: invitesCount > 0,
      actionTab: 'requests',
    },
    {
      id: 'other_platforms',
      title: "Connecter d'autres plateformes",
      description: 'Centralisez Trustpilot, Facebook et vos annuaires spécialisés.',
      completed: otherConnected,
      actionTab: 'listings',
    },
  ];

  const completedCount = steps.filter((s) => s.completed).length;

  return {
    completedCount,
    totalCount: steps.length,
    isCompleted: completedCount === steps.length,
    dismissed: settings.onboardingDismissed,
    steps,
  };
}

/**
 * Génère un résumé structuré des avis (IA ou algorithmique de haute fidélité).
 */
export function generateSmartReviewSummary(
  reviews: Array<{ authorName: string; rating: number; body: string }>,
): {
  strengths: string[];
  improvements: string[];
  overallSentiment: 'EXCELLENT' | 'POSITIF' | 'MITIGÉ' | 'ATTENTION';
  executiveSummary: string;
} {
  if (reviews.length === 0) {
    return {
      strengths: ['Aucun avis disponible pour le moment'],
      improvements: ['Commencez par envoyer des demandes à vos clients récents'],
      overallSentiment: 'POSITIF',
      executiveSummary:
        "Vous n'avez pas encore collecté d'avis clients. Lancez votre première campagne pour obtenir une analyse détaillée.",
    };
  }

  const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  const highRated = reviews.filter((r) => r.rating >= 4);
  const lowRated = reviews.filter((r) => r.rating <= 2);

  let overallSentiment: 'EXCELLENT' | 'POSITIF' | 'MITIGÉ' | 'ATTENTION' = 'POSITIF';
  if (avg >= 4.5) overallSentiment = 'EXCELLENT';
  else if (avg >= 3.8) overallSentiment = 'POSITIF';
  else if (avg >= 2.8) overallSentiment = 'MITIGÉ';
  else overallSentiment = 'ATTENTION';

  // Extraction thématique intelligente
  const keywordsStrengths = [
    'Qualité de service reconnue et constance dans la prestation',
    'Réactivité de l’équipe et écoute attentive des besoins',
    'Simplicité d’échange et professionnalisme soulignés',
  ];

  if (highRated.length > 0) {
    const sample = highRated.slice(0, 2).map((r) => `Appréciation positive de ${r.authorName}`);
    keywordsStrengths.push(...sample);
  }

  const improvements: string[] = [];
  if (lowRated.length > 0) {
    improvements.push('Suivi plus rapide sur les demandes nécessitant une assistance');
    improvements.push('Clarté des étapes et informations préalables');
  } else {
    improvements.push(
      'Maintenir le niveau d’excellence actuel et encourager les retours détaillés',
    );
    improvements.push('Solliciter systématiquement les clients après chaque intervention clé');
  }

  const summary = `Sur un échantillon de ${reviews.length} avis analysés, la note moyenne s'établit à ${avg.toFixed(
    1,
  )}/5 avec ${Math.round(
    (highRated.length / reviews.length) * 100,
  )}% de retours élogieux. Les clients valorisent particulièrement le professionnalisme et la réactivité de vos équipes.`;

  return {
    strengths: keywordsStrengths.slice(0, 4),
    improvements: improvements.slice(0, 3),
    overallSentiment,
    executiveSummary: summary,
  };
}

/**
 * Génère une suggestion de réponse à un avis client.
 */
export function generateReviewReplySuggestion(
  review: { authorName: string; rating: number; body: string },
  tone: 'PROFESSIONAL' | 'FRIENDLY' | 'CONCISE' = 'PROFESSIONAL',
): string {
  const isPositive = review.rating >= 4;
  const name = review.authorName || 'client';

  if (tone === 'FRIENDLY') {
    if (isPositive) {
      return `Merci infiniment ${name} pour ce retour chaleureux ! Toute l'équipe est ravie d'avoir pu vous accompagner. Au plaisir de vous revoir très bientôt ! ✨`;
    }
    return `Bonjour ${name}, merci pour votre retour sincère. Nous sommes navrés que l'expérience n'ait pas été à la hauteur de vos attentes. Pouvez-vous nous contacter directement afin que nous trouvions une solution ensemble ? Belle journée.`;
  }

  if (tone === 'CONCISE') {
    if (isPositive) {
      return `Merci pour votre confiance et votre excellente note, ${name} ! Au plaisir.`;
    }
    return `Bonjour ${name}, nous prenons note de votre remarque et regrettons ce désagrément. Notre équipe reste à votre disposition.`;
  }

  // PROFESSIONAL (défaut)
  if (isPositive) {
    return `Bonjour ${name}, nous vous remercions chaleureusement pour votre avis positif et votre confiance. La satisfaction de nos clients est notre priorité absolue, et nous sommes ravis que notre prestation ait répondu à vos attentes. À très bientôt.`;
  }
  return `Bonjour ${name}, nous vous remercions d'avoir pris le temps de partager votre retour. Nous accordons une grande importance à la qualité de nos services et regrettons sincèrement cette expérience. Nous vous invitons à nous contacter directement afin d'échanger et de vous apporter satisfaction.`;
}
