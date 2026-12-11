'use server';

import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/server/prisma';
import { buildPrismaWhereClause } from '@/lib/syncrolum/filters/query-builder';
import type { SmartListRules, FilterGroup, FilterRule } from '@/lib/syncrolum/filters/types';
import { revalidatePath } from 'next/cache';
import { requireActionOrg } from '@/lib/server/tenant/action-org';

/**
 * 1. SAUVEGARDE : Enregistre le JSON du constructeur visuel dans Neon PostgreSQL
 */
export async function createSmartList(requestedOrgId: string, name: string, rules: SmartListRules) {
  try {
    // Sécurité multi-tenant : l'organisation reçue du navigateur n'est qu'un
    // candidat, vérifié côté serveur contre la session.
    const { organizationId } = await requireActionOrg(requestedOrgId);
    const newList = await prisma.smartList.create({
      data: {
        organizationId,
        name,
        rulesJson: rules as unknown as Prisma.InputJsonValue,
      },
    });

    // Invalide le cache de la page pour faire apparaître le nouvel onglet instantanément
    revalidatePath('/app/contacts');

    return { success: true, data: newList };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur inconnue';
    console.error('Erreur création Smart List:', message);
    return { success: false, error: 'Impossible de sauvegarder la liste.' };
  }
}

/**
 * 2. RÉCUPÉRATION DYNAMIQUE : Interroge la BDD via le Query Builder
 */
export async function fetchFilteredContacts(requestedOrgId: string, smartListId: string = 'all') {
  try {
    // Sécurité multi-tenant : l'organisation reçue du navigateur n'est qu'un
    // candidat, vérifié côté serveur contre la session.
    const { organizationId } = await requireActionOrg(requestedOrgId);
    let dynamicWhereClause: Prisma.ContactWhereInput = {};

    // Si on clique sur un onglet spécifique (autre que "Tous les contacts")
    if (smartListId && smartListId !== 'all') {
      const smartList = await prisma.smartList.findUnique({
        where: { id: smartListId },
      });

      if (!smartList || smartList.organizationId !== organizationId) {
        throw new Error('Smart List introuvable ou accès non autorisé.');
      }

      // LA MAGIE OPÈRE ICI : Traduction du JSON en filtres Prisma
      const rules = smartList.rulesJson as unknown as SmartListRules;
      const baseGroup: FilterGroup =
        rules?.baseGroup ??
        (Array.isArray((rules as unknown as { rules?: unknown[] })?.rules)
          ? {
              logicalOperator:
                (rules as unknown as { logicalOperator?: 'AND' | 'OR'; combinator?: 'AND' | 'OR' })
                  .logicalOperator ||
                (rules as unknown as { logicalOperator?: 'AND' | 'OR'; combinator?: 'AND' | 'OR' })
                  .combinator ||
                'AND',
              rules: (rules as unknown as { rules: (FilterRule | FilterGroup)[] }).rules,
            }
          : { logicalOperator: 'AND', rules: [] });

      dynamicWhereClause = buildPrismaWhereClause(baseGroup);
    }

    // ASSEMBLAGE DE SÉCURITÉ (Multi-tenant)
    // On force toujours le filtre sur l'organisation pour empêcher un utilisateur
    // de voir les contacts d'un autre sous-compte, même avec un JSON manipulé.
    const finalWhereClause: Prisma.ContactWhereInput = {
      AND: [{ organizationId }, dynamicWhereClause],
    };

    // Exécution de la requête sur PostgreSQL
    const contacts = await prisma.contact.findMany({
      where: finalWhereClause,
      orderBy: { createdAt: 'desc' },
      // On ne sélectionne que ce dont le tableau a besoin pour économiser la RAM serverless
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        stage: true,
        tags: true,
        createdAt: true,
      },
      take: 200, // Limite de pagination pour garantir une UI fluide
    });

    // Formate les champs pour offrir à la fois name/created_at et les champs natifs
    const formattedContacts = contacts.map((c) => ({
      ...c,
      name: [c.firstName, c.lastName].filter(Boolean).join(' ') || c.email || 'Sans nom',
      created_at: c.createdAt.toISOString(),
    }));

    return { success: true, data: formattedContacts };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur inconnue';
    console.error('Erreur récupération contacts:', message);
    return { success: false, error: message };
  }
}

/**
 * 3. MISE À JOUR : Modifie une Smart List existante
 */
export async function updateSmartList(
  requestedOrgId: string,
  id: string,
  name?: string,
  rules?: SmartListRules,
) {
  try {
    // Sécurité multi-tenant : l'organisation reçue du navigateur n'est qu'un
    // candidat, vérifié côté serveur contre la session.
    const { organizationId } = await requireActionOrg(requestedOrgId);
    const existing = await prisma.smartList.findUnique({ where: { id } });
    if (!existing || existing.organizationId !== organizationId) {
      throw new Error('Smart List introuvable ou accès non autorisé.');
    }

    const data: { name?: string; rulesJson?: Prisma.InputJsonValue } = {};
    if (name) data.name = name;
    if (rules) data.rulesJson = rules as unknown as Prisma.InputJsonValue;

    const updated = await prisma.smartList.update({
      where: { id },
      data,
    });

    revalidatePath('/app/contacts');
    return { success: true, data: updated };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur inconnue';
    console.error('Erreur mise à jour Smart List:', message);
    return { success: false, error: message };
  }
}

/**
 * 4. SUPPRESSION : Supprime une Smart List
 */
export async function deleteSmartList(requestedOrgId: string, id: string) {
  try {
    // Sécurité multi-tenant : l'organisation reçue du navigateur n'est qu'un
    // candidat, vérifié côté serveur contre la session.
    const { organizationId } = await requireActionOrg(requestedOrgId);
    const existing = await prisma.smartList.findUnique({ where: { id } });
    if (!existing || existing.organizationId !== organizationId) {
      throw new Error('Smart List introuvable ou accès non autorisé.');
    }

    await prisma.smartList.delete({ where: { id } });

    revalidatePath('/app/contacts');
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur inconnue';
    console.error('Erreur suppression Smart List:', message);
    return { success: false, error: message };
  }
}
