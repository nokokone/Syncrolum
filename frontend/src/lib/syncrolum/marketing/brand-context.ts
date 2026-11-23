import 'server-only';
import { prisma } from '@/lib/server/prisma';

export interface BrandKitData {
  id: string;
  name: string;
  presetStyle: string;
  colors: Array<{ name: string; hex: string }>;
  typography: { headingFont: string; bodyFont: string };
  logos: { primaryUrl?: string; secondaryUrl?: string };
  isDefault: boolean;
}

export interface BrandVoiceData {
  id: string;
  title: string;
  toneOfVoice: string;
  targetAudience: string | null;
  painPoints: string | null;
  brandPromise: string | null;
  brandValues: string | null;
  whatBrandDoes: string | null;
  differentiator: string | null;
  isDefault: boolean;
}

export interface BrandContext {
  voice: BrandVoiceData | null;
  kit: BrandKitData | null;
  systemPromptSnippet: string;
}

/**
 * Récupère le kit graphique et le profil de voix de marque par défaut pour une organisation.
 * Utilisé par l'IA Syncrolum (Ask AI, Social Planner, Éditeur Email) pour garantir
 * des contenus 100% alignés avec l'identité de marque du client.
 */
export async function getDefaultBrandContext(organizationId: string): Promise<BrandContext> {
  const [defaultVoice, defaultKit] = await Promise.all([
    prisma.marketingBrandVoice.findFirst({
      where: { organizationId, isDefault: true },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.marketingBrandKit.findFirst({
      where: { organizationId, isDefault: true },
      orderBy: { updatedAt: 'desc' },
    }),
  ]);

  // Fallback si pas de default explicite
  const voiceRecord =
    defaultVoice ??
    (await prisma.marketingBrandVoice.findFirst({
      where: { organizationId },
      orderBy: { updatedAt: 'desc' },
    }));

  const kitRecord =
    defaultKit ??
    (await prisma.marketingBrandKit.findFirst({
      where: { organizationId },
      orderBy: { updatedAt: 'desc' },
    }));

  const voice: BrandVoiceData | null = voiceRecord
    ? {
        id: voiceRecord.id,
        title: voiceRecord.title,
        toneOfVoice: voiceRecord.toneOfVoice,
        targetAudience: voiceRecord.targetAudience,
        painPoints: voiceRecord.painPoints,
        brandPromise: voiceRecord.brandPromise,
        brandValues: voiceRecord.brandValues,
        whatBrandDoes: voiceRecord.whatBrandDoes,
        differentiator: voiceRecord.differentiator,
        isDefault: voiceRecord.isDefault,
      }
    : null;

  const kit: BrandKitData | null = kitRecord
    ? {
        id: kitRecord.id,
        name: kitRecord.name,
        presetStyle: kitRecord.presetStyle,
        colors: Array.isArray(kitRecord.colorsJson)
          ? (kitRecord.colorsJson as Array<{ name: string; hex: string }>)
          : [],
        typography: (kitRecord.typographyJson as { headingFont: string; bodyFont: string }) ?? {
          headingFont: 'Inter',
          bodyFont: 'Inter',
        },
        logos: (kitRecord.logosJson as { primaryUrl?: string; secondaryUrl?: string }) ?? {},
        isDefault: kitRecord.isDefault,
      }
    : null;

  // Construction d'un extrait de prompt prêt à être injecté
  const promptLines: string[] = [];
  if (voice) {
    promptLines.push(`[CONTEXTE DE MARQUE & TON : ${voice.title}]`);
    promptLines.push(`- Ton : ${voice.toneOfVoice}`);
    if (voice.targetAudience) promptLines.push(`- Public cible : ${voice.targetAudience}`);
    if (voice.painPoints) promptLines.push(`- Points de douleur résolus : ${voice.painPoints}`);
    if (voice.brandPromise) promptLines.push(`- Promesse de marque : ${voice.brandPromise}`);
    if (voice.brandValues) promptLines.push(`- Valeurs fondamentales : ${voice.brandValues}`);
    if (voice.differentiator) promptLines.push(`- Élément différenciant : ${voice.differentiator}`);
  }
  if (kit) {
    promptLines.push(`[CHARTE VISUELLE : ${kit.name}]`);
    promptLines.push(`- Style : ${kit.presetStyle}`);
    if (kit.colors.length > 0) {
      promptLines.push(
        `- Palette : ${kit.colors.map((c) => `${c.name || 'Couleur'}: ${c.hex}`).join(', ')}`,
      );
    }
  }

  const systemPromptSnippet = promptLines.length > 0 ? promptLines.join('\n') : '';

  return { voice, kit, systemPromptSnippet };
}
