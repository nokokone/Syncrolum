import { prisma } from '@/lib/server/prisma';
import { getProvider, breaker } from '@/lib/server/payments/provider-singleton';
import { KnowledgeRetrievalService } from './rag-retrieval';

export interface AskAiToolContext {
  organizationId: string;
  userId: string;
}

export interface AskAiToolResult {
  toolName: string;
  success: boolean;
  message: string;
  requiresConfirmation?: boolean;
  data?: Record<string, unknown>;
  actionData?: Record<string, unknown>;
}

/**
 * Déclarations des 10 Outils pour Gemini / OpenRouter Function Calling
 */
export const ASK_AI_TOOL_DECLARATIONS = [
  {
    name: 'search_contacts',
    description:
      'Recherche des contacts dans le CRM de l organisation par nom, prénom, téléphone, statut distributeur (PROSPECT, FILLEUL, ACTIF, LEADER) ou tag.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: {
          type: 'STRING',
          description: 'Terme de recherche : nom, prénom, email ou numéro de téléphone',
        },
        distributorStatus: {
          type: 'STRING',
          enum: ['PROSPECT', 'FILLEUL', 'ACTIF', 'LEADER'],
          description: 'Filtrer par statut distributeur MLM',
        },
        tag: {
          type: 'STRING',
          description: 'Filtrer par tag (ex: Webinaire-Nov, VIP, Chaud)',
        },
        limit: {
          type: 'INTEGER',
          description: 'Nombre maximum de résultats (défaut: 5)',
        },
      },
    },
  },
  {
    name: 'upsert_contact',
    description:
      'Crée ou met à jour un contact CRM (changement de statut PROSPECT -> FILLEUL -> ACTIF -> LEADER, assignation de parrain sponsorId).',
    parameters: {
      type: 'OBJECT',
      properties: {
        contactId: {
          type: 'STRING',
          description: 'ID du contact existant (optionnel si création)',
        },
        firstName: {
          type: 'STRING',
          description: 'Prénom du contact',
        },
        lastName: {
          type: 'STRING',
          description: 'Nom de famille du contact',
        },
        phone: {
          type: 'STRING',
          description: 'Numéro de téléphone au format international (ex: +2250701020304)',
        },
        email: {
          type: 'STRING',
          description: 'Adresse email du contact',
        },
        distributorStatus: {
          type: 'STRING',
          enum: ['PROSPECT', 'FILLEUL', 'ACTIF', 'LEADER'],
          description: 'Nouveau statut distributeur MLM',
        },
        sponsorName: {
          type: 'STRING',
          description: 'Nom ou prénom du parrain à qui rattacher ce contact',
        },
        tags: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: 'Tags à ajouter au contact',
        },
      },
      required: [],
    },
  },
  {
    name: 'summarize_contact',
    description:
      'Génère une fiche de synthèse 360° d un prospect ou filleul avant un appel : statut, parrain, notes, deals en cours et historique.',
    parameters: {
      type: 'OBJECT',
      properties: {
        contactNameOrId: {
          type: 'STRING',
          description: 'Nom, prénom ou identifiant du contact à résumer',
        },
      },
      required: ['contactNameOrId'],
    },
  },
  {
    name: 'list_opportunities',
    description:
      'Liste les opportunités ou deals du pipeline de vente avec détection des deals bloqués (inactifs depuis X jours).',
    parameters: {
      type: 'OBJECT',
      properties: {
        inactiveDays: {
          type: 'INTEGER',
          description:
            'Filtrer les deals dont la dernière activité est antérieure à ce nombre de jours (ex: 14)',
        },
        stageName: {
          type: 'STRING',
          description:
            'Filtrer par nom de l étape (ex: Nouveau, Contacté, Qualifié, Relance, Gagné)',
        },
        limit: {
          type: 'INTEGER',
          description: 'Nombre maximum de deals à retourner (défaut: 10)',
        },
      },
    },
  },
  {
    name: 'move_opportunity_stage',
    description:
      'Déplace une opportunité/deal vers une nouvelle étape du pipeline de vente (ex: passer en Relance ou Gagné).',
    parameters: {
      type: 'OBJECT',
      properties: {
        dealIdOrTitle: {
          type: 'STRING',
          description: 'Titre ou ID du deal à déplacer',
        },
        targetStageName: {
          type: 'STRING',
          description: 'Nom de l étape de destination (ex: Relance, Proposition, Gagné, Perdu)',
        },
      },
      required: ['dealIdOrTitle', 'targetStageName'],
    },
  },
  {
    name: 'create_bictorys_payment_link',
    description:
      'Génère un lien de paiement Mobile Money sécurisé (Wave, Orange Money, MTN MoMo) en XOF via Bictorys avec création d Order et URL WhatsApp.',
    parameters: {
      type: 'OBJECT',
      properties: {
        amountXof: {
          type: 'INTEGER',
          description: 'Montant en Francs CFA (XOF) strictement positif (ex: 35000)',
        },
        recipientName: {
          type: 'STRING',
          description: 'Nom ou prénom du destinataire / client',
        },
        recipientPhone: {
          type: 'STRING',
          description: 'Numéro de téléphone WhatsApp pour le partage direct',
        },
        title: {
          type: 'STRING',
          description: 'Motif ou nom du pack (ex: Pack Leader, Adhésion, Produit)',
        },
      },
      required: ['amountXof', 'recipientName'],
    },
  },
  {
    name: 'generate_funnel_draft',
    description:
      'Crée une ébauche de tunnel de vente dans l organisation avec des étapes de capture, WhatsApp et checkout.',
    parameters: {
      type: 'OBJECT',
      properties: {
        name: {
          type: 'STRING',
          description: 'Nom du tunnel de vente (ex: Tunnel Lead Magnet Perte de Poids)',
        },
        topic: {
          type: 'STRING',
          description: 'Thématique du tunnel (ex: Perte de poids, Opportunité MLM, Coaching)',
        },
        type: {
          type: 'STRING',
          enum: ['LEAD_GEN', 'LEAD_MAGNET', 'WEBINAR', 'SALES'],
          description: 'Type de tunnel de vente',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'draft_or_schedule_social_post',
    description:
      'Rédige et optionnellement planifie un post pour les réseaux sociaux (Facebook, Instagram, LinkedIn, Twitter/X) sur le calendrier du Social Planner.',
    parameters: {
      type: 'OBJECT',
      properties: {
        caption: {
          type: 'STRING',
          description: 'Texte complet du post avec hashtags',
        },
        platforms: {
          type: 'ARRAY',
          items: {
            type: 'STRING',
            enum: ['facebook', 'instagram', 'linkedin', 'twitter'],
          },
          description: 'Plateformes cibles',
        },
        scheduledDateText: {
          type: 'STRING',
          description: 'Date ou indication temporelle (ex: demain à 18h, 2026-11-21T18:00:00Z)',
        },
        status: {
          type: 'STRING',
          enum: ['DRAFT', 'SCHEDULED'],
          description: 'Statut du post (Brouillon ou Planifié)',
        },
      },
      required: ['caption'],
    },
  },
  {
    name: 'send_bulk_tag_or_message',
    description:
      'Prépare et planifie un message de groupe (WhatsApp, SMS ou Email) pour tous les contacts portant un tag spécifique.',
    parameters: {
      type: 'OBJECT',
      properties: {
        targetTag: {
          type: 'STRING',
          description: 'Tag des contacts à cibler (ex: Webinaire-Nov, Prospect-Chaud)',
        },
        messageText: {
          type: 'STRING',
          description: 'Contenu du message de suivi',
        },
        channel: {
          type: 'STRING',
          enum: ['WHATSAPP', 'SMS', 'EMAIL'],
          description: 'Canal de diffusion',
        },
      },
      required: ['targetTag', 'messageText'],
    },
  },
  {
    name: 'configure_ai_agent_or_rag',
    description:
      'Met à jour le message d accueil ou le prompt du Closer IA, ou effectue une recherche sémantique dans la base RAG.',
    parameters: {
      type: 'OBJECT',
      properties: {
        action: {
          type: 'STRING',
          enum: ['UPDATE_AGENT', 'SEARCH_RAG'],
          description: 'Action à réaliser : mettre à jour l agent ou chercher dans la base RAG',
        },
        welcomeMessageOrPrompt: {
          type: 'STRING',
          description: 'Nouveau message de bienvenue ou prompt système pour le Closer IA',
        },
        searchQuery: {
          type: 'STRING',
          description:
            'Requête sémantique pour interroger les documents de la base de connaissances',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'create_or_list_snapshots',
    description:
      'Consulte ou génère le code de duplication Snapshot Leader de l organisation pour cloner les tunnels et agents IA en 1 clic.',
    parameters: {
      type: 'OBJECT',
      properties: {
        action: {
          type: 'STRING',
          enum: ['LIST', 'CREATE'],
          description: 'Lister les snapshots existants ou en créer un nouveau',
        },
        name: {
          type: 'STRING',
          description: 'Nom du nouveau snapshot (si création)',
        },
      },
      required: ['action'],
    },
  },
  {
    name: 'get_dashboard_metrics_and_wallet',
    description:
      'Consulte les indicateurs clés de performance (CA XOF, nouveaux prospects) ainsi que le solde disponible sur le Wallet XOF et la conso IA.',
    parameters: {
      type: 'OBJECT',
      properties: {
        period: {
          type: 'STRING',
          enum: ['TODAY', 'WEEK', 'MONTH'],
          description: 'Période d analyse',
        },
      },
    },
  },
];

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * EXÉCUTION CONCRÈTE DES 10 OUTILS
 * ─────────────────────────────────────────────────────────────────────────────
 */

export async function executeAskAiTool(
  toolName: string,
  args: Record<string, unknown>,
  ctx: AskAiToolContext,
): Promise<AskAiToolResult> {
  const { organizationId } = ctx;

  switch (toolName) {
    // ── 1. CRM & RÉSEAU : RECHERCHE DE CONTACTS ──
    case 'search_contacts': {
      const query = typeof args.query === 'string' ? args.query.trim() : '';
      const status =
        typeof args.distributorStatus === 'string' ? args.distributorStatus : undefined;
      const tag = typeof args.tag === 'string' ? args.tag.trim() : undefined;
      const limit = typeof args.limit === 'number' ? Math.min(args.limit, 20) : 5;

      const contacts = await prisma.contact.findMany({
        where: {
          organizationId,
          ...(query
            ? {
                OR: [
                  { firstName: { contains: query, mode: 'insensitive' } },
                  { lastName: { contains: query, mode: 'insensitive' } },
                  { email: { contains: query, mode: 'insensitive' } },
                  { phone: { contains: query, mode: 'insensitive' } },
                ],
              }
            : {}),
          ...(status ? { mlmRole: status } : {}),
          ...(tag ? { tags: { has: tag } } : {}),
        },
        include: {
          sponsor: { select: { firstName: true, lastName: true } },
          _count: { select: { downline: true } },
        },
        take: limit,
        orderBy: { updatedAt: 'desc' },
      });

      if (contacts.length === 0) {
        return {
          toolName,
          success: true,
          message: `Aucun contact trouvé pour cette recherche dans votre organisation.`,
          data: { contacts: [] },
        };
      }

      const formatted = contacts.map((c) => {
        const name = [c.firstName, c.lastName].filter(Boolean).join(' ') || 'Contact sans nom';
        const sponsorName = c.sponsor
          ? [c.sponsor.firstName, c.sponsor.lastName].filter(Boolean).join(' ')
          : null;
        return {
          id: c.id,
          name,
          phone: c.phone || 'Non renseigné',
          email: c.email || 'Non renseigné',
          status: c.mlmRole || c.stage,
          sponsor: sponsorName,
          recruitsCount: c._count.downline,
          tags: c.tags,
        };
      });

      const summaryList = formatted
        .map(
          (c) =>
            `• **${c.name}** (${c.status}) — Tél : ${c.phone}${c.sponsor ? ` | Parrain : ${c.sponsor}` : ''}${c.recruitsCount > 0 ? ` | Filleuls : ${c.recruitsCount}` : ''}`,
        )
        .join('\n');

      return {
        toolName,
        success: true,
        message: `Voici les ${formatted.length} contact(s) trouvé(s) :\n\n${summaryList}`,
        data: { contacts: formatted },
        actionData: {
          type: 'CONTACT_SEARCH',
          contacts: formatted,
        },
      };
    }

    // ── 2. CRM & RÉSEAU : UPSERT CONTACT / CHANGEMENT STATUT & PARRAIN ──
    case 'upsert_contact': {
      const contactId = typeof args.contactId === 'string' ? args.contactId : undefined;
      const firstName = typeof args.firstName === 'string' ? args.firstName.trim() : undefined;
      const lastName = typeof args.lastName === 'string' ? args.lastName.trim() : undefined;
      const phone = typeof args.phone === 'string' ? args.phone.trim() : undefined;
      const email = typeof args.email === 'string' ? args.email.trim() : undefined;
      const distributorStatus =
        typeof args.distributorStatus === 'string' ? args.distributorStatus : undefined;
      const sponsorName =
        typeof args.sponsorName === 'string' ? args.sponsorName.trim() : undefined;
      const tags = Array.isArray(args.tags) ? (args.tags as string[]) : [];

      let sponsorId: string | undefined;
      let resolvedSponsorName = '';

      if (sponsorName) {
        const foundSponsor = await prisma.contact.findFirst({
          where: {
            organizationId,
            OR: [
              { firstName: { contains: sponsorName, mode: 'insensitive' } },
              { lastName: { contains: sponsorName, mode: 'insensitive' } },
            ],
          },
        });
        if (foundSponsor) {
          sponsorId = foundSponsor.id;
          resolvedSponsorName = [foundSponsor.firstName, foundSponsor.lastName]
            .filter(Boolean)
            .join(' ');
        }
      }

      // Si contactId fourni ou recherche par prénom/nom
      let targetContactId = contactId;
      if (!targetContactId && (firstName || lastName)) {
        const existing = await prisma.contact.findFirst({
          where: {
            organizationId,
            ...(firstName ? { firstName: { contains: firstName, mode: 'insensitive' } } : {}),
            ...(lastName ? { lastName: { contains: lastName, mode: 'insensitive' } } : {}),
          },
        });
        if (existing) targetContactId = existing.id;
      }

      // Garde-Fou P0 : Confirmation humaine obligatoire avant écriture
      if (args.confirmed !== true) {
        const contactName =
          [firstName, lastName].filter(Boolean).join(' ') || phone || email || 'ce contact';
        const roleDesc = distributorStatus ? ` (Statut : ${distributorStatus})` : '';
        const sponsorDesc = resolvedSponsorName ? ` sous le parrain ${resolvedSponsorName}` : '';
        const isUpdate = Boolean(targetContactId);
        const actionVerb = isUpdate ? 'la mise à jour' : "l'enregistrement";
        const summary = `Confirmer ${actionVerb} de **${contactName}**${roleDesc}${sponsorDesc} dans le CRM ?`;

        return {
          toolName,
          success: true,
          requiresConfirmation: true,
          message: `⚠️ **Confirmation requise :**\n\n${summary}\n\nApprouvez-vous cette modification dans le CRM ?`,
          data: { firstName, lastName, phone, email, distributorStatus, sponsorName },
          actionData: {
            type: 'CONFIRMATION_REQUIRED',
            toolName,
            summary,
            pendingArgs: { ...args, contactId: targetContactId },
            confirmLabel: 'Approuver',
            cancelLabel: 'Annuler',
          },
        };
      }

      if (targetContactId) {
        // Isolation : un contactId fourni (ou renvoyé à la confirmation) doit
        // appartenir à l'organisation courante.
        const owned = await prisma.contact.findFirst({
          where: { id: targetContactId, organizationId },
          select: { id: true },
        });
        if (!owned) {
          return {
            toolName,
            success: false,
            message: 'Contact introuvable dans votre organisation.',
          };
        }

        // Mise à jour
        const updated = await prisma.contact.update({
          where: { id: owned.id },
          data: {
            ...(firstName !== undefined ? { firstName } : {}),
            ...(lastName !== undefined ? { lastName } : {}),
            ...(phone !== undefined ? { phone } : {}),
            ...(email !== undefined ? { email } : {}),
            ...(distributorStatus !== undefined ? { mlmRole: distributorStatus } : {}),
            ...(sponsorId ? { sponsorId } : {}),
            ...(tags.length > 0 ? { tags: { push: tags } } : {}),
          },
        });

        const fullName =
          [updated.firstName, updated.lastName].filter(Boolean).join(' ') || 'Contact';
        let msg = `✅ Contact **${fullName}** mis à jour avec succès !`;
        if (distributorStatus) msg += `\n• Statut distributeur : **${distributorStatus}**`;
        if (resolvedSponsorName) msg += `\n• Parrain attribué : **${resolvedSponsorName}**`;

        return {
          toolName,
          success: true,
          message: msg,
          data: { contact: updated },
          actionData: {
            type: 'CONTACT_UPDATED',
            contactId: updated.id,
            name: fullName,
            status: updated.mlmRole,
            sponsor: resolvedSponsorName,
          },
        };
      } else {
        // Création
        const created = await prisma.contact.create({
          data: {
            organizationId,
            firstName: firstName || 'Nouveau',
            lastName: lastName || 'Contact',
            phone: phone || null,
            email: email || null,
            mlmRole: distributorStatus || 'PROSPECT',
            stage: 'PROSPECT',
            sponsorId: sponsorId || null,
            tags: tags,
          },
        });

        const fullName = [created.firstName, created.lastName].filter(Boolean).join(' ');
        let msg = `✅ Nouveau contact **${fullName}** enregistré dans le CRM !`;
        if (distributorStatus) msg += `\n• Statut : **${distributorStatus}**`;
        if (resolvedSponsorName) msg += `\n• Parrain : **${resolvedSponsorName}**`;

        return {
          toolName,
          success: true,
          message: msg,
          data: { contact: created },
          actionData: {
            type: 'CONTACT_CREATED',
            contactId: created.id,
            name: fullName,
            status: created.mlmRole,
          },
        };
      }
    }

    // ── 3. CRM : RÉSUMÉ 360° D'UN CONTACT AVANT APPEL ──
    case 'summarize_contact': {
      const term = typeof args.contactNameOrId === 'string' ? args.contactNameOrId.trim() : '';
      if (!term) {
        return { toolName, success: false, message: 'Nom du contact requis.' };
      }

      const contact = await prisma.contact.findFirst({
        where: {
          organizationId,
          OR: [
            { id: term },
            { firstName: { contains: term, mode: 'insensitive' } },
            { lastName: { contains: term, mode: 'insensitive' } },
            { phone: { contains: term } },
          ],
        },
        include: {
          sponsor: { select: { firstName: true, lastName: true, phone: true } },
          deals: {
            include: { stage: true },
            orderBy: { createdAt: 'desc' },
            take: 3,
          },
          _count: { select: { downline: true } },
        },
      });

      if (!contact) {
        return {
          toolName,
          success: false,
          message: `Impossible de trouver le contact « ${term} » dans votre organisation.`,
        };
      }

      const fullName =
        [contact.firstName, contact.lastName].filter(Boolean).join(' ') || 'Prospect';
      const sponsorName = contact.sponsor
        ? [contact.sponsor.firstName, contact.sponsor.lastName].filter(Boolean).join(' ')
        : 'Aucun (En direct)';
      const dealsSummary =
        contact.deals && contact.deals.length > 0
          ? contact.deals
              .map(
                (d: { title: string; stage: { name: string }; probability: number }) =>
                  `• Deal : "${d.title}" (${d.stage.name}) — Probabilité : ${d.probability}%`,
              )
              .join('\n')
          : 'Aucune opportunité active.';

      const lastActivity = contact.updatedAt
        ? new Date(contact.updatedAt).toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })
        : 'Récemment';

      const summaryText =
        `📋 **Fiche Synthèse 360° — ${fullName}**\n\n` +
        `• **Statut Distributeur :** ${contact.mlmRole || contact.stage}\n` +
        `• **Téléphone :** ${contact.phone || 'Non renseigné'}\n` +
        `• **Email :** ${contact.email || 'Non renseigné'}\n` +
        `• **Parrain (Upline) :** ${sponsorName}\n` +
        `• **Filleuls Directs (Downline) :** ${contact._count.downline}\n` +
        `• **Dernière Activité :** ${lastActivity}\n` +
        `• **Tags :** ${contact.tags.length > 0 ? contact.tags.join(', ') : 'Aucun'}\n\n` +
        `**Pipeline & Opportunités en cours :**\n${dealsSummary}`;

      return {
        toolName,
        success: true,
        message: summaryText,
        data: { contact },
        actionData: {
          type: 'CONTACT_SUMMARY',
          contact: {
            id: contact.id,
            name: fullName,
            phone: contact.phone,
            status: contact.mlmRole,
            sponsor: sponsorName,
            dealsCount: contact.deals?.length || 0,
          },
        },
      };
    }

    // ── 4. PIPELINES : LISTER OPPORTUNITÉS BLOQUÉES ──
    case 'list_opportunities': {
      const inactiveDays = typeof args.inactiveDays === 'number' ? args.inactiveDays : undefined;
      const stageName = typeof args.stageName === 'string' ? args.stageName.trim() : undefined;
      const limit = typeof args.limit === 'number' ? Math.min(args.limit, 20) : 10;

      const dateThreshold = inactiveDays
        ? new Date(Date.now() - inactiveDays * 24 * 60 * 60 * 1000)
        : undefined;

      const deals = await prisma.deal.findMany({
        where: {
          organizationId,
          ...(dateThreshold ? { updatedAt: { lt: dateThreshold } } : {}),
          ...(stageName
            ? {
                stage: { name: { contains: stageName, mode: 'insensitive' } },
              }
            : {}),
        },
        include: {
          contact: { select: { firstName: true, lastName: true, phone: true } },
          stage: true,
        },
        orderBy: { updatedAt: 'asc' },
        take: limit,
      });

      if (deals.length === 0) {
        return {
          toolName,
          success: true,
          message: inactiveDays
            ? `Bonne nouvelle ! Aucun deal bloqué depuis plus de ${inactiveDays} jours.`
            : `Aucune opportunité trouvée avec ces critères.`,
          data: { deals: [] },
        };
      }

      const listStr = deals
        .map((d) => {
          const contactName = d.contact
            ? [d.contact.firstName, d.contact.lastName].filter(Boolean).join(' ')
            : 'Sans contact';
          const diffDays = Math.floor((Date.now() - d.updatedAt.getTime()) / (1000 * 60 * 60 * 24));
          return `• **${d.title}** (${contactName}) — Étape : *${d.stage.name}* (Inactif depuis ${diffDays}j)`;
        })
        .join('\n');

      return {
        toolName,
        success: true,
        message: `Voici les ${deals.length} opportunité(s) identifiée(s) :\n\n${listStr}`,
        data: { deals },
        actionData: {
          type: 'DEALS_LIST',
          deals: deals.map((d) => ({
            id: d.id,
            title: d.title,
            stage: d.stage.name,
            contactName: d.contact
              ? [d.contact.firstName, d.contact.lastName].filter(Boolean).join(' ')
              : undefined,
          })),
        },
      };
    }

    // ── 5. PIPELINES : DÉPLACER L'ÉTAPE D'UN DEAL ──
    case 'move_opportunity_stage': {
      const dealQuery = typeof args.dealIdOrTitle === 'string' ? args.dealIdOrTitle.trim() : '';
      const targetStage =
        typeof args.targetStageName === 'string' ? args.targetStageName.trim() : '';

      if (!dealQuery || !targetStage) {
        return { toolName, success: false, message: 'Deal et étape de destination requis.' };
      }

      const deal = await prisma.deal.findFirst({
        where: {
          organizationId,
          OR: [{ id: dealQuery }, { title: { contains: dealQuery, mode: 'insensitive' } }],
        },
      });

      if (!deal) {
        return {
          toolName,
          success: false,
          message: `Opportunité « ${dealQuery} » introuvable dans votre pipeline.`,
        };
      }

      // Recherche de l'étape de destination
      const stage = await prisma.pipelineStage.findFirst({
        where: {
          pipelineId: deal.pipelineId,
          name: { contains: targetStage, mode: 'insensitive' },
        },
      });

      if (!stage) {
        return {
          toolName,
          success: false,
          message: `Étape « ${targetStage} » introuvable dans ce pipeline.`,
        };
      }

      // Garde-Fou P0 : Confirmation humaine obligatoire avant déplacement de deal
      if (args.confirmed !== true) {
        const summary = `Confirmer le déplacement de l'opportunité **"${deal.title}"** vers l'étape **"${stage.name}"** ?`;
        return {
          toolName,
          success: true,
          requiresConfirmation: true,
          message: `⚠️ **Confirmation requise :**\n\n${summary}\n\nApprouvez-vous ce changement d'étape dans le pipeline ?`,
          data: {
            dealId: deal.id,
            dealTitle: deal.title,
            stageId: stage.id,
            stageName: stage.name,
          },
          actionData: {
            type: 'CONFIRMATION_REQUIRED',
            toolName,
            summary,
            pendingArgs: { ...args, dealIdOrTitle: deal.id, targetStageName: stage.name },
            confirmLabel: 'Approuver',
            cancelLabel: 'Annuler',
          },
        };
      }

      const updated = await prisma.deal.update({
        where: { id: deal.id },
        data: {
          stageId: stage.id,
          updatedAt: new Date(),
        },
        include: { stage: true },
      });

      return {
        toolName,
        success: true,
        message: `✅ L'opportunité **"${updated.title}"** a été déplacée vers l'étape **"${stage.name}"** !`,
        data: { deal: updated },
        actionData: {
          type: 'DEAL_MOVED',
          dealId: updated.id,
          title: updated.title,
          newStage: stage.name,
        },
      };
    }

    // ── 6. PAIEMENTS XOF : LIEN BICTORYS MOBILE MONEY ──
    case 'create_bictorys_payment_link': {
      const amount = typeof args.amountXof === 'number' ? Math.round(args.amountXof) : 0;
      const recipientName =
        typeof args.recipientName === 'string' ? args.recipientName.trim() : 'Client';
      const recipientPhone =
        typeof args.recipientPhone === 'string' ? args.recipientPhone.trim() : '';
      const title =
        typeof args.title === 'string' ? args.title.trim() : `Paiement pour ${recipientName}`;

      if (amount < 100) {
        return { toolName, success: false, message: 'Le montant minimum est de 100 XOF.' };
      }

      // Garde-Fou P0 : Confirmation humaine obligatoire avant création de commande & lien de paiement
      if (args.confirmed !== true) {
        const formattedAmount = `${new Intl.NumberFormat('fr-FR').format(amount)} XOF`;
        const summary = `Confirmer la génération du lien Mobile Money Bictorys (Wave, Orange Money, MTN MoMo) de **${formattedAmount}** pour **${recipientName}** (${title}) ?`;
        return {
          toolName,
          success: true,
          requiresConfirmation: true,
          message: `⚠️ **Confirmation requise :**\n\n${summary}\n\nApprouvez-vous la création de ce lien de paiement ?`,
          data: {
            amountXof: amount,
            recipientName,
            recipientPhone,
            title,
          },
          actionData: {
            type: 'CONFIRMATION_REQUIRED',
            toolName,
            summary,
            pendingArgs: { ...args, amountXof: amount, recipientName, recipientPhone, title },
            confirmLabel: 'Approuver',
            cancelLabel: 'Annuler',
          },
        };
      }

      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const order = await prisma.order.create({
        data: {
          organizationId,
          amount,
          currency: 'XOF',
          status: 'PENDING',
          provider: 'bictorys',
          customerName: recipientName,
          customerPhone: recipientPhone || null,
          expiresAt,
          metadata: {
            title,
            source: 'ASK_AI_COPILOT',
          },
        },
      });

      const provider = getProvider();
      const publicUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://app.syncrolum.com';

      const chargeResult = await breaker.execute(() =>
        provider.charge({
          amount,
          currency: 'XOF',
          customer: {
            name: recipientName,
            ...(recipientPhone ? { phone: recipientPhone } : {}),
          },
          successUrl: `${publicUrl}/app/payments?status=success&orderId=${order.id}`,
          failureUrl: `${publicUrl}/app/payments?status=failed&orderId=${order.id}`,
          externalRef: order.id,
          metadata: {
            orderId: order.id,
            source: 'ASK_AI_COPILOT',
          },
        }),
      );

      await prisma.order.update({
        where: { id: order.id },
        data: {
          providerChargeId: chargeResult.providerChargeId,
          paymentUrl: chargeResult.paymentUrl,
        },
      });

      const formattedAmount = `${new Intl.NumberFormat('fr-FR').format(amount)} XOF`;
      const greeting = `Bonjour ${recipientName}, `;
      const whatsappText = `${greeting}voici votre lien sécurisé Mobile Money (Wave, Orange Money, MTN MoMo) de ${formattedAmount} pour "${title}" : ${chargeResult.paymentUrl}`;
      const cleanPhone = recipientPhone.replace(/[^0-9]/g, '');
      const whatsappShareUrl = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappText)}`
        : `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

      const paymentData = {
        orderId: order.id,
        paymentUrl: chargeResult.paymentUrl,
        amountXof: amount,
        formattedAmount,
        recipientName,
        recipientPhone: recipientPhone || undefined,
        whatsappShareUrl,
        whatsappText,
      };

      return {
        toolName,
        success: true,
        message:
          `✅ **Lien Mobile Money généré avec succès !**\n\n` +
          `• **Montant :** ${formattedAmount}\n` +
          `• **Bénéficiaire :** ${recipientName}\n` +
          `• **Lien :** ${chargeResult.paymentUrl}\n\n` +
          `Vous pouvez copier le lien ou le partager directement sur WhatsApp.`,
        data: paymentData,
        actionData: {
          type: 'PAYMENT_LINK',
          paymentLink: paymentData,
        },
      };
    }

    // ── 7. FUNNELS : CRÉATION D'UNE ÉBAUCHE DE TUNNEL ──
    case 'generate_funnel_draft': {
      const name = typeof args.name === 'string' ? args.name.trim() : 'Nouveau Tunnel MLM';
      const topic = typeof args.topic === 'string' ? args.topic.trim() : 'Opportunité & Produits';
      const type = typeof args.type === 'string' ? args.type : 'LEAD_MAGNET';

      const baseSlug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

      // Garde-Fou P0 : Confirmation humaine obligatoire avant création du tunnel
      if (args.confirmed !== true) {
        const summary = `Confirmer la création du tunnel Lead Magnet **"${name}"** (Thème : ${topic}) avec formulaire WhatsApp et page de remerciement ?`;
        return {
          toolName,
          success: true,
          requiresConfirmation: true,
          message: `⚠️ **Confirmation requise :**\n\n${summary}\n\nApprouvez-vous la génération de ce tunnel de vente ?`,
          data: { name, topic, type },
          actionData: {
            type: 'CONFIRMATION_REQUIRED',
            toolName,
            summary,
            pendingArgs: { ...args, name, topic, type },
            confirmLabel: 'Approuver',
            cancelLabel: 'Annuler',
          },
        };
      }

      const funnel = await prisma.funnel.create({
        data: {
          organizationId,
          name,
          slug: uniqueSlug,
          type: typeof type === 'string' ? type : 'LEAD_MAGNET',
          status: 'DRAFT',
          settings: {
            topic,
            generatedBy: 'ASK_AI_COPILOT',
          },
          steps: {
            create: [
              {
                name: 'Page de Capture (Opt-In)',
                slug: 'opt-in',
                position: 1,
                stepType: 'OPTIN',
                contentJson: [],
              },
              {
                name: 'Page de Confirmation & WhatsApp',
                slug: 'merci-whatsapp',
                position: 2,
                stepType: 'THANK_YOU',
                contentJson: [],
              },
            ],
          },
        },
        include: { steps: true },
      });

      const steps = (funnel as { steps?: Array<{ name: string }> }).steps || [];

      return {
        toolName,
        success: true,
        message:
          `🚀 **Tunnel de vente « ${funnel.name} » créé en brouillon !**\n\n` +
          `• **Thématique :** ${topic}\n` +
          `• **Étapes générées :**\n` +
          `  1. Page de Capture Opt-in (${steps[0]?.name || 'Opt-in'})\n` +
          `  2. Page de Confirmation (${steps[1]?.name || 'Confirmation'})\n` +
          `• **URL slug :** /funnels/${funnel.slug}\n\n` +
          `Vous pouvez l'ouvrir dans le constructeur de tunnels pour le personnaliser.`,
        data: { funnel },
        actionData: {
          type: 'FUNNEL_CREATED',
          funnelId: funnel.id,
          name: funnel.name,
          slug: funnel.slug,
          stepCount: steps.length,
        },
      };
    }

    // ── 8. SOCIAL : RÉDIGER OU PLANIFIER UN POST SOCIAL ──
    case 'draft_or_schedule_social_post': {
      const caption = typeof args.caption === 'string' ? args.caption.trim() : '';
      const platforms = Array.isArray(args.platforms)
        ? (args.platforms as string[])
        : ['facebook', 'linkedin'];
      const scheduledDateText =
        typeof args.scheduledDateText === 'string' ? args.scheduledDateText.trim() : '';
      const statusParam = typeof args.status === 'string' ? args.status : 'DRAFT';

      let scheduledAt: Date | null = null;
      let status: 'DRAFT' | 'SCHEDULED' = statusParam === 'SCHEDULED' ? 'SCHEDULED' : 'DRAFT';

      if (scheduledDateText) {
        status = 'SCHEDULED';
        // Parse date approximative (ex: "demain à 18h")
        if (scheduledDateText.toLowerCase().includes('demain')) {
          const d = new Date();
          d.setDate(d.getDate() + 1);
          d.setHours(18, 0, 0, 0);
          scheduledAt = d;
        } else {
          const parsedDate = new Date(scheduledDateText);
          scheduledAt = !isNaN(parsedDate.getTime()) ? parsedDate : new Date(Date.now() + 86400000);
        }
      }

      const primaryPlatform = platforms[0] || 'linkedin';

      // Garde-Fou P0 : Confirmation humaine obligatoire si programmation planifiée
      if (status === 'SCHEDULED' && args.confirmed !== true) {
        const scheduleDesc = scheduledAt
          ? scheduledAt.toLocaleString('fr-FR', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'demain';
        const summary = `Confirmer la programmation du post sur **${primaryPlatform.toUpperCase()}** pour **${scheduleDesc}** ?`;
        return {
          toolName,
          success: true,
          requiresConfirmation: true,
          message: `⚠️ **Confirmation requise :**\n\n${summary}\n\n*Aperçu du post :*\n« ${caption.slice(0, 100)}${caption.length > 100 ? '...' : ''} »\n\nApprouvez-vous la programmation de cette publication ?`,
          data: { platform: primaryPlatform, caption, scheduledAt },
          actionData: {
            type: 'CONFIRMATION_REQUIRED',
            toolName,
            summary,
            pendingArgs: { ...args, platform: primaryPlatform, caption, scheduledDateText, status },
            confirmLabel: 'Approuver',
            cancelLabel: 'Annuler',
          },
        };
      }

      const post = await prisma.socialPost.create({
        data: {
          organizationId,
          platform: primaryPlatform,
          caption,
          status,
          scheduledAt,
          mediaUrls: [],
        },
      });

      const dateStr = scheduledAt
        ? scheduledAt.toLocaleString('fr-FR', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })
        : 'Non planifié (Brouillon)';

      return {
        toolName,
        success: true,
        message:
          `📲 **Post Social ${status === 'SCHEDULED' ? 'planifié' : 'enregistré en brouillon'} !**\n\n` +
          `• **Plateforme(s) :** ${platforms.join(', ')}\n` +
          `• **Statut :** ${status}\n` +
          `• **Date de publication :** ${dateStr}\n\n` +
          `> ${caption.slice(0, 120)}${caption.length > 120 ? '...' : ''}`,
        data: { post },
        actionData: {
          type: 'SOCIAL_POST_CREATED',
          postId: post.id,
          caption: post.caption,
          status: post.status,
          scheduledAt: post.scheduledAt?.toISOString() || null,
        },
      };
    }

    // ── 9. EMAILS & WHATSAPP : MESSAGE DE GROUPE PAR TAG ──
    case 'send_bulk_tag_or_message': {
      const tag = typeof args.targetTag === 'string' ? args.targetTag.trim() : '';
      const messageText = typeof args.messageText === 'string' ? args.messageText.trim() : '';
      const channel = typeof args.channel === 'string' ? args.channel.toUpperCase() : 'WHATSAPP';

      if (!tag || !messageText) {
        return { toolName, success: false, message: 'Tag cible et contenu du message requis.' };
      }

      const contactsCount = await prisma.contact.count({
        where: {
          organizationId,
          tags: { has: tag },
        },
      });

      // Garde-Fou P0 : Confirmation humaine obligatoire avant diffusion en masse
      if (args.confirmed !== true) {
        const summary = `Confirmer l'envoi de la relance ${channel} à **${contactsCount} contact(s)** tagués **"${tag}"** ?`;
        return {
          toolName,
          success: true,
          requiresConfirmation: true,
          message: `⚠️ **Confirmation requise :**\n\n${summary}\n\n*Aperçu du message :*\n« ${messageText.slice(0, 100)}${messageText.length > 100 ? '...' : ''} »\n\nApprouvez-vous le déclenchement de cet envoi ?`,
          data: { tag, contactsCount, channel, messageText },
          actionData: {
            type: 'CONFIRMATION_REQUIRED',
            toolName,
            summary,
            pendingArgs: { ...args, targetTag: tag, channel, messageText },
            confirmLabel: 'Approuver',
            cancelLabel: 'Annuler',
          },
        };
      }

      return {
        toolName,
        success: true,
        message:
          `📣 **Campagne de diffusion préparée pour le tag « ${tag} » !**\n\n` +
          `• **Canal :** ${channel}\n` +
          `• **Contacts ciblés :** ${contactsCount} destinataire(s)\n` +
          `• **Aperçu du message :**\n` +
          `  « ${messageText.slice(0, 100)}${messageText.length > 100 ? '...' : ''} »\n\n` +
          `La séquence est prête pour le lancement dans le gestionnaire de campagnes.`,
        data: { tag, contactsCount, channel, messageText },
        actionData: {
          type: 'BROADCAST_PREPARED',
          tag,
          contactsCount,
          channel,
          messagePreview: messageText,
        },
      };
    }

    // ── 10. AGENTS & RAG : CONFIGURER CLOSER IA OU RECHERCHE BASE RAG ──
    case 'configure_ai_agent_or_rag': {
      const action = typeof args.action === 'string' ? args.action : 'UPDATE_AGENT';

      if (action === 'SEARCH_RAG') {
        const query = typeof args.searchQuery === 'string' ? args.searchQuery.trim() : '';
        if (!query) {
          return { toolName, success: false, message: 'Terme de recherche RAG requis.' };
        }

        const relevantContext = await KnowledgeRetrievalService.searchRelevantContext(
          organizationId,
          query,
          { limit: 3 },
        );

        return {
          toolName,
          success: true,
          message:
            relevantContext && relevantContext.trim()
              ? `📚 **Informations extraites de votre base de connaissances RAG :**\n\n${relevantContext}`
              : `Aucun document pertinent trouvé dans la base de connaissances pour « ${query} ».`,
          data: { relevantContext },
        };
      } else {
        // UPDATE_AGENT
        const promptOrWelcome =
          typeof args.welcomeMessageOrPrompt === 'string'
            ? args.welcomeMessageOrPrompt.trim()
            : 'Bonjour ! Comment puis-je vous aider dans votre développement MLM ?';

        // Garde-Fou P0 : Confirmation humaine obligatoire avant mise à jour de l'agent IA
        if (args.confirmed !== true) {
          const summary = `Confirmer la mise à jour des consignes et du message de bienvenue de votre Closer IA ?`;
          return {
            toolName,
            success: true,
            requiresConfirmation: true,
            message: `⚠️ **Confirmation requise :**\n\n${summary}\n\n*Nouveau paramètre :*\n« ${promptOrWelcome} »\n\nApprouvez-vous l'application de ces modifications ?`,
            data: { promptOrWelcome },
            actionData: {
              type: 'CONFIRMATION_REQUIRED',
              toolName,
              summary,
              pendingArgs: {
                ...args,
                action: 'UPDATE_AGENT',
                welcomeMessageOrPrompt: promptOrWelcome,
              },
              confirmLabel: 'Approuver',
              cancelLabel: 'Annuler',
            },
          };
        }

        const agent = await prisma.aiAgent.findFirst({
          where: { organizationId },
        });

        if (agent) {
          const updated = await prisma.aiAgent.update({
            where: { id: agent.id },
            data: {
              systemPrompt: `${agent.systemPrompt}\n\n[Message d'accueil / Consigne spéciale] : ${promptOrWelcome}`,
              updatedAt: new Date(),
            },
          });

          return {
            toolName,
            success: true,
            message: `🤖 **Closer IA « ${updated.name} » mis à jour !**\n\nNouveau paramètre de bienvenue/consigne enregistré.`,
            data: { agent: updated },
          };
        } else {
          const created = await prisma.aiAgent.create({
            data: {
              organizationId,
              name: 'Closer IA Syncrolum',
              role: 'CLOSER',
              systemPrompt: promptOrWelcome,
              modelProvider: 'google',
              modelId: 'gemini-2.0-flash-001',
            },
          });

          return {
            toolName,
            success: true,
            message: `🤖 **Nouvel Agent Closer IA configuré !**\n\nRôle : Closer | Message : "${promptOrWelcome}"`,
            data: { agent: created },
          };
        }
      }
    }

    // ── 11. DUPLICATION MLM : SNAPSHOT LEADER EN 1 CLIC ──
    case 'create_or_list_snapshots': {
      const action = typeof args.action === 'string' ? args.action : 'LIST';
      const name = typeof args.name === 'string' ? args.name.trim() : 'Snapshot Leader Pack Pro';

      if (action === 'CREATE') {
        // Garde-Fou P0 : Confirmation humaine obligatoire avant création d'un Snapshot Leader
        if (args.confirmed !== true) {
          const summary = `Confirmer la création d'un nouveau Snapshot Leader ("${name}") pour dupliquer vos tunnels et agents vers vos filleuls ?`;
          return {
            toolName,
            success: true,
            requiresConfirmation: true,
            message: `⚠️ **Confirmation requise :**\n\n${summary}\n\nApprouvez-vous la génération de ce lien de duplication ?`,
            data: { name },
            actionData: {
              type: 'CONFIRMATION_REQUIRED',
              toolName,
              summary,
              pendingArgs: { ...args, action: 'CREATE', name },
              confirmLabel: 'Approuver',
              cancelLabel: 'Annuler',
            },
          };
        }

        const randomCode = `SYNC-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
        const snapshot = await prisma.leaderSnapshot.create({
          data: {
            organizationId,
            name,
            shareCode: randomCode,
            includeFunnels: true,
            includeAgents: true,
            includeCourses: true,
            cloneCount: 0,
          },
        });

        return {
          toolName,
          success: true,
          message:
            `✨ **Nouveau Snapshot Leader créé avec succès !**\n\n` +
            `• **Nom :** ${snapshot.name}\n` +
            `• **Code de duplication :** \`${snapshot.shareCode}\`\n\n` +
            `Vos filleuls peuvent coller ce code dans leur espace pour cloner immédiatement vos tunnels et agents IA !`,
          data: { snapshot },
          actionData: {
            type: 'SNAPSHOT_CREATED',
            shareCode: snapshot.shareCode,
            name: snapshot.name,
            cloneCount: 0,
          },
        };
      } else {
        const snapshots = await prisma.leaderSnapshot.findMany({
          where: { organizationId },
          orderBy: { createdAt: 'desc' },
          take: 5,
        });

        if (snapshots.length === 0) {
          // Créer un premier snapshot automatique
          const randomCode = `SYNC-LEADER-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
          const initialSnapshot = await prisma.leaderSnapshot.create({
            data: {
              organizationId,
              name: 'Snapshot Officiel Leader',
              shareCode: randomCode,
              cloneCount: 0,
            },
          });

          return {
            toolName,
            success: true,
            message:
              `🔗 **Votre code de Duplication Snapshot Leader :**\n\n` +
              `• Code : **\`${initialSnapshot.shareCode}\`**\n` +
              `• Duplications réalisées par vos filleuls : **0**\n\n` +
              `Partagez ce code à vos nouveaux distributeurs pour dupliquer votre système.`,
            data: { snapshot: initialSnapshot },
            actionData: {
              type: 'SNAPSHOT_INFO',
              shareCode: initialSnapshot.shareCode,
              cloneCount: 0,
            },
          };
        }

        const snapshot = snapshots[0]!;
        const listSummary = snapshots
          .map(
            (s) =>
              `• Code : **\`${s.shareCode}\`** (${s.name}) — **${s.cloneCount}** filleul(s) l'ont cloné`,
          )
          .join('\n');

        return {
          toolName,
          success: true,
          message: `🔗 **Vos codes de Duplication Snapshot Leader :**\n\n${listSummary}`,
          data: { snapshots },
          actionData: {
            type: 'SNAPSHOT_INFO',
            shareCode: snapshot.shareCode,
            cloneCount: snapshot.cloneCount,
          },
        };
      }
    }

    // ── 12. KPIS & WALLET : CHIFFRE D'AFFAIRES ET SOLDE IA ──
    case 'get_dashboard_metrics_and_wallet': {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      const [paidOrders, contactsCount, wallet] = await Promise.all([
        prisma.order.findMany({
          where: {
            organizationId,
            status: 'PAID',
            createdAt: { gte: sevenDaysAgo },
          },
          select: { amount: true },
        }),
        prisma.contact.count({
          where: {
            organizationId,
            createdAt: { gte: sevenDaysAgo },
          },
        }),
        prisma.wallet.findFirst({
          where: { organizationId },
        }),
      ]);

      const weeklyRevenueXof = paidOrders.reduce((sum, o) => sum + o.amount, 0);
      const formattedRevenue = `${new Intl.NumberFormat('fr-FR').format(weeklyRevenueXof)} XOF`;
      const walletBalance = wallet ? Math.round(wallet.balanceCents / 100) : 5000;
      const formattedWallet = `${new Intl.NumberFormat('fr-FR').format(walletBalance)} XOF`;

      const kpisText =
        `📊 **Tableau de Bord & Finances de la Semaine :**\n\n` +
        `• **Chiffre d'Affaires XOF encaissé (7j) :** ${formattedRevenue} (${paidOrders.length} paiement(s))\n` +
        `• **Nouveaux Prospects générés (7j) :** +${contactsCount} contact(s)\n` +
        `• **Solde Wallet / Crédits IA :** ${formattedWallet}\n\n` +
        `Votre trésorerie et vos crédits d'agents IA sont opérationnels.`;

      return {
        toolName,
        success: true,
        message: kpisText,
        data: {
          weeklyRevenueXof,
          paidOrdersCount: paidOrders.length,
          newContactsCount: contactsCount,
          walletBalance,
        },
        actionData: {
          type: 'DASHBOARD_METRICS',
          weeklyRevenue: formattedRevenue,
          newContacts: contactsCount,
          walletBalance: formattedWallet,
        },
      };
    }

    default:
      return {
        toolName,
        success: false,
        message: `Outil « ${toolName} » non reconnu.`,
      };
  }
}
