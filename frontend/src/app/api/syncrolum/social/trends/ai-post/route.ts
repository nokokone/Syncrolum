export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireUserAndOrg, jsonError } from '../../../_helpers';

const AiPostSchema = z.object({
  keyword: z.string().min(1),
  platform: z.enum(['linkedin', 'facebook', 'instagram', 'twitter']).default('linkedin'),
  tone: z.enum(['PERSUASIVE', 'INSPIRATIONAL', 'DIRECT', 'EDUCATIONAL']).default('PERSUASIVE'),
});

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = AiPostSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('VALIDATION_FAILED', 400);
    }

    const { keyword, platform, tone } = parsed.data;

    // Generate optimized post copy leveraging trend topic
    let hook = '';
    let bodyText = '';
    let hashtags = '';

    if (platform === 'linkedin') {
      hook = `Pourquoi tout le monde parle de "${keyword}" aujourd'hui (et ce que ça change pour votre business) :`;
      bodyText = `1. Une accélération majeure des usages et de l'attention du public.\n2. La clé n'est pas de subir la tendance, mais de structurer un système pour convertir ce trafic en prospects qualifiés.\n3. Les leaders qui automatisent leur acquisition et leurs tunnels prennent 6 mois d'avance.\n\nQuelle est votre stratégie pour capitaliser là-dessus cette semaine ?`;
      hashtags = `#${keyword.replace(/[^a-zA-Z0-9]/g, '')} #Croissance #MarketingDigital #Leadership`;
    } else if (platform === 'instagram') {
      hook = `🔥 La tendance du moment décryptée : ${keyword} !`;
      bodyText = `Ne laissez pas passer cette opportunité. Pendant que la majorité regarde, les bâtisseurs passent à l'action.\n\n👇 Dis-moi en commentaire si tu as déjà testé ou si tu veux le guide étape par étape !`;
      hashtags = `#${keyword.replace(/[^a-zA-Z0-9]/g, '')} #Success #Mindset #BusinessEnLigne`;
    } else if (platform === 'twitter') {
      hook = `Analyse rapide sur "${keyword}" 🧵 :`;
      bodyText = `Ceux qui captent l'attention maintenant construisent l'audience de demain.\nAutomatisez vos parcours, simplifiez vos paiements et concentrez-vous sur la valeur.`;
      hashtags = `#${keyword.replace(/[^a-zA-Z0-9]/g, '')}`;
    } else {
      hook = `📢 Focus sur "${keyword}" : une opportunité concrète pour notre communauté.`;
      bodyText = `Nous avons analysé les données récentes. Voici les 3 points essentiels à retenir pour développer vos résultats dès aujourd'hui.\n\nPartagez vos retours en commentaire !`;
      hashtags = `#${keyword.replace(/[^a-zA-Z0-9]/g, '')} #Syncrolum`;
    }

    const fullCaption = `${hook}\n\n${bodyText}\n\n${hashtags}`;

    return NextResponse.json({
      ok: true,
      caption: fullCaption,
      suggestedPlatform: platform,
      topic: keyword,
      tone,
    });
  });
}
