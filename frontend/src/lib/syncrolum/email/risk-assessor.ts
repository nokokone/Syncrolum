import { prisma } from '@/lib/server/prisma';

export interface CampaignRiskAssessment {
  score: 'LOW' | 'MEDIUM' | 'HIGH';
  spamScorePoints: number; // 0 à 100
  alerts: string[];
  suggestions: string[];
  hasUnsubscribeLink: boolean;
  isDomainVerified: boolean;
  imageToTextRatioRisk: boolean;
}

const SPAM_TRIGGER_WORDS = [
  '100% gratuit',
  '100% free',
  'argent facile',
  'cash garanti',
  'gagnez des millions',
  'cliquez ici maintenant',
  'urgent !!!',
  'sans aucun risque',
  'devenez riche',
  'offre exclusive limitée',
  'miracle',
  'viagra',
  'casino',
  'bitcoins gratuits',
  'crypto boost',
];

/**
 * Analyse approfondie du contenu et des signaux de délivrabilité d'une campagne.
 */
export async function assessCampaignRisk(input: {
  organizationId: string;
  fromEmail: string;
  subject: string;
  htmlContent: string;
}): Promise<CampaignRiskAssessment> {
  const { organizationId, fromEmail, subject, htmlContent } = input;
  let points = 0;
  const alerts: string[] = [];
  const suggestions: string[] = [];

  // 1. Vérification du lien de désabonnement
  const hasUnsubscribeLink =
    htmlContent.includes('{{unsubscribe_link}}') ||
    htmlContent.includes('{{unsubscribe}}') ||
    /d[eé]sabonner/i.test(htmlContent) ||
    /unsubscribe/i.test(htmlContent);

  if (!hasUnsubscribeLink) {
    points += 35;
    alerts.push('Lien de désabonnement manquant (requis par la réglementation CNIL/CAN-SPAM).');
    suggestions.push('Ajoutez le tag {{unsubscribe_link}} dans le pied de page de votre modèle.');
  }

  // 2. Vérification du Domaine d'envoi
  const domainPart = fromEmail.includes('@') ? fromEmail.split('@')[1]?.toLowerCase().trim() : '';
  let isDomainVerified = false;

  if (domainPart) {
    const domainRecord = await prisma.emailDomain.findFirst({
      where: { organizationId, domain: domainPart },
    });
    isDomainVerified =
      !!domainRecord &&
      (domainRecord.status === 'VERIFIED' ||
        (domainRecord.spfVerified && domainRecord.dkimVerified));
  }

  if (!isDomainVerified) {
    points += 30;
    alerts.push(
      `Le domaine d'expédition "${domainPart}" n'a pas ses enregistrements DNS SPF/DKIM validés.`,
    );
    suggestions.push(
      'Configurez et validez vos enregistrements SPF et DKIM dans l’onglet Domaines DNS.',
    );
  }

  // 3. Mots déclencheurs de filtres Anti-Spam (Sujet & Corps)
  const fullText = `${subject} ${htmlContent}`.toLowerCase();
  const detectedSpamWords: string[] = [];

  for (const word of SPAM_TRIGGER_WORDS) {
    if (fullText.includes(word)) {
      detectedSpamWords.push(word);
    }
  }

  if (detectedSpamWords.length > 0) {
    points += detectedSpamWords.length * 15;
    alerts.push(`Mots à haut risque de filtrage détectés : ${detectedSpamWords.join(', ')}.`);
    suggestions.push('Reformulez ces expressions pour éviter le dossier Courrier indésirable.');
  }

  // 4. Objet entièrement en MAJUSCULES
  const lettersOnly = subject.replace(/[^a-zA-ZÀ-ÿ]/g, '');
  if (lettersOnly.length > 5 && lettersOnly === lettersOnly.toUpperCase()) {
    points += 20;
    alerts.push('L’objet de l’email est rédigé entièrement en majuscules.');
    suggestions.push(
      'Utilisez une casse normale (première lettre en majuscule) pour inspirer confiance.',
    );
  }

  // 5. Ratio Images / Texte (Email 100% images suspect pour Gmail/Outlook)
  const imageTags = htmlContent.match(/<img[^>]*>/gi) || [];
  const textWithoutTags = htmlContent
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const imageToTextRatioRisk = imageTags.length > 0 && textWithoutTags.length < 60;

  if (imageToTextRatioRisk) {
    points += 25;
    alerts.push(
      'Ratio image/texte déséquilibré (trop d’images sans texte d’accompagnement suffisant).',
    );
    suggestions.push(
      'Ajoutez au moins deux paragraphes de texte pour assurer la délivrabilité auprès des messageries.',
    );
  }

  // Calcul du score global
  const spamScorePoints = Math.min(100, Math.max(0, points));
  let score: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  if (spamScorePoints >= 50) {
    score = 'HIGH';
  } else if (spamScorePoints >= 25) {
    score = 'MEDIUM';
  }

  return {
    score,
    spamScorePoints,
    alerts,
    suggestions,
    hasUnsubscribeLink,
    isDomainVerified,
    imageToTextRatioRisk,
  };
}
