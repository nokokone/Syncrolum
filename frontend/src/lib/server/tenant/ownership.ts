import { prisma } from '@/lib/server/prisma';

/**
 * Vérifications d'appartenance des identifiants envoyés par le client.
 *
 * Une route qui fait `connect: { id }` ou écrit un `xxxId` reçu dans le corps
 * de la requête doit d'abord vérifier que l'objet visé appartient bien à
 * l'organisation résolue côté serveur. Sinon un locataire peut rattacher (et
 * souvent relire) une donnée d'un autre locataire.
 */
export interface OwnedRefs {
  contactId?: string | null | undefined;
  pipelineId?: string | null | undefined;
  /** Étape : doit appartenir à `pipelineId` si fourni, sinon à un pipeline de l'org. */
  stageId?: string | null | undefined;
  calendarId?: string | null | undefined;
  invoiceId?: string | null | undefined;
  courseId?: string | null | undefined;
  /** Utilisateur assigné : propriétaire ou membre de l'organisation. */
  userId?: string | null | undefined;
}

/**
 * Renvoie le nom du premier champ dont l'identifiant n'appartient pas à
 * `organizationId`, ou `null` si tout est en ordre. Les valeurs vides
 * (`undefined`, `null`, chaîne vide) sont ignorées.
 */
export async function findForeignRef(
  organizationId: string,
  refs: OwnedRefs,
): Promise<keyof OwnedRefs | null> {
  if (refs.contactId) {
    const ok = await prisma.contact.findFirst({
      where: { id: refs.contactId, organizationId },
      select: { id: true },
    });
    if (!ok) return 'contactId';
  }
  if (refs.pipelineId) {
    const ok = await prisma.pipeline.findFirst({
      where: { id: refs.pipelineId, organizationId },
      select: { id: true },
    });
    if (!ok) return 'pipelineId';
  }
  if (refs.stageId) {
    const ok = await prisma.pipelineStage.findFirst({
      where: {
        id: refs.stageId,
        pipeline: refs.pipelineId ? { id: refs.pipelineId, organizationId } : { organizationId },
      },
      select: { id: true },
    });
    if (!ok) return 'stageId';
  }
  if (refs.calendarId) {
    const ok = await prisma.calendar.findFirst({
      where: { id: refs.calendarId, organizationId },
      select: { id: true },
    });
    if (!ok) return 'calendarId';
  }
  if (refs.invoiceId) {
    const ok = await prisma.invoice.findFirst({
      where: { id: refs.invoiceId, organizationId },
      select: { id: true },
    });
    if (!ok) return 'invoiceId';
  }
  if (refs.courseId) {
    const ok = await prisma.course.findFirst({
      where: { id: refs.courseId, organizationId },
      select: { id: true },
    });
    if (!ok) return 'courseId';
  }
  if (refs.userId && !(await isUserInOrganization(organizationId, refs.userId))) {
    return 'userId';
  }
  return null;
}

/** Vrai si l'utilisateur est propriétaire ou membre de l'organisation. */
export async function isUserInOrganization(
  organizationId: string,
  userId: string,
): Promise<boolean> {
  const org = await prisma.organization.findFirst({
    where: {
      id: organizationId,
      OR: [{ ownerId: userId }, { members: { some: { userId } } }],
    },
    select: { id: true },
  });
  return Boolean(org);
}

/** Message d'erreur (FR, langue par défaut côté serveur) pour un identifiant étranger. */
export function foreignRefMessage(field: keyof OwnedRefs): string {
  return `Référence invalide : ${field} n'appartient pas à votre organisation.`;
}
