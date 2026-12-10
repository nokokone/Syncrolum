export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg } from '../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req, { needCsrf: false });
    if (auth instanceof NextResponse) return auth;

    // Fetch existing funnels for this organization if any
    const existingFunnels = await prisma.funnel.findMany({
      where: { organizationId: auth.organizationId },
      select: { id: true, name: true, slug: true },
      take: 5,
    });

    const shareFunnels = [
      {
        id: 'fnl-1',
        title: 'Tunnel Masterclass Liberté Financière & MLM',
        category: 'Recrutement & Présentation',
        description:
          'Page de capture vidéo haute conversion + prise de RDV automatique sur calendrier.',
        conversionRate: '28.4%',
        shareCode: 'SYNCRO-MLM-LEAD-2026',
        previewUrl: 'https://syncrolum.com/templates/mlm-masterclass',
      },
      {
        id: 'fnl-2',
        title: 'Tunnel Recrutement Automatisé 24/7 (Vidéos 3 Étapes)',
        category: 'Sponsoring Automatisé',
        description:
          'Tunnel de qualification en 3 étapes avec intégration directe du Closer IA WhatsApp.',
        conversionRate: '34.1%',
        shareCode: 'SYNCRO-RECRUIT-AI',
        previewUrl: 'https://syncrolum.com/templates/auto-recruit',
      },
      {
        id: 'fnl-3',
        title: 'Tunnel Boutique Produits & Témoignages Clients',
        category: 'Vente Directe & Produits',
        description:
          'Vitrine e-commerce optimisée avec paiement Mobile Money Bictorys intégré en 1 clic.',
        conversionRate: '19.8%',
        shareCode: 'SYNCRO-SHOP-MM',
        previewUrl: 'https://syncrolum.com/templates/mlm-products',
      },
    ];

    const whatsappScripts = [
      {
        id: 'sc-1',
        title: 'Prise de contact chaleureuse (Marché Chaud)',
        target: 'Amis, famille, connaissances proches',
        message: `Salut [Prénom] ! J'espère que tu vas super bien. Je lance un nouveau projet digital passionnant avec une équipe dynamique ici en Afrique et je me suis tout de suite dit que ton profil conviendrait parfaitement. Est-ce que tu serais ouvert à jeter un œil à une courte vidéo de 5 minutes qui explique le concept sans aucun engagement ?`,
      },
      {
        id: 'sc-2',
        title: 'Relance après visionnage de la présentation',
        target: 'Prospect ayant vu la vidéo ou participé au webinaire',
        message: `Hello [Prénom] ! Alors, qu'est-ce qui t'a le plus enthousiasmé dans ce que tu as découvert dans la présentation ? Tu te vois plutôt démarrer pour générer un complément de revenu régulier ou pour bâtir une véritable liberté financière avec notre accompagnement ?`,
      },
      {
        id: 'sc-3',
        title: 'Gestion de l’objection « Je n’ai pas le temps »',
        target: 'Prospect intéressé mais débordé',
        message: `Je te comprends tout à fait [Prénom], le temps est précieux ! C'est justement la force de notre système sur Syncrolum : nos tunnels automatisés et notre Closer IA travaillent pour toi 24h/24. 30 à 45 minutes par jour suffisent pour lancer ton activité. Quand serais-tu disponible pour un appel express de 10 min pour voir comment l'adapter à ton emploi du temps ?`,
      },
      {
        id: 'sc-4',
        title: 'Message d’accueil & Onboarding 48h (Nouveau Partenaire)',
        target: 'Filleul venant de valider son adhésion',
        message: `Bienvenue dans l'équipe [Prénom] ! 🚀 Voici tes 3 premières étapes obligatoires pour tes premières 48 heures :\n1. Connecte-toi sur ton espace Syncrolum : https://app.syncrolum.com\n2. Va dans l'onglet Marketing Relationnel → Duplication et colle mon code pour cloner tes tunnels.\n3. Réserve ton appel de cadrage stratégique avec moi sur mon calendrier ! On va faire de grandes choses ensemble !`,
      },
    ];

    const documents = [
      {
        id: 'doc-1',
        title: 'Plan de Démarrage Rapide 48H (PDF Officiel)',
        format: 'PDF',
        size: '2.4 MB',
        description:
          'La feuille de route pas-à-pas pour qualifier son premier rang en moins de 7 jours.',
      },
      {
        id: 'doc-2',
        title: 'Présentation Officielle de l’Opportunité 2026',
        format: 'PDF / Slides',
        size: '8.1 MB',
        description:
          'Support de présentation complet avec diapositives produits et plan de rémunération.',
      },
      {
        id: 'doc-3',
        title: 'Guide d’Audit & Réponses aux 10 Objections Fréquentes',
        format: 'PDF',
        size: '1.8 MB',
        description:
          'Fiches pratiques pour répondre avec assurance aux questions sur le marketing de réseau.',
      },
    ];

    return NextResponse.json({
      ok: true,
      shareFunnels,
      whatsappScripts,
      documents,
      existingFunnelsCount: existingFunnels.length,
    });
  });
}
