import 'server-only';
import { prisma } from '@/lib/server/prisma';
import bcrypt from 'bcryptjs';

// ─────────────────────────────────────────────────────────────────────────────
// Permissions & Role Checks
// ─────────────────────────────────────────────────────────────────────────────

export async function checkUserIsAdmin(userId: string, organizationId: string): Promise<boolean> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { ownerId: true },
  });
  if (!org) return false;
  if (org.ownerId === userId) return true;

  const member = await prisma.organizationMember.findFirst({
    where: { organizationId, userId },
    select: { role: true },
  });
  if (!member) return false;

  return member.role === 'OWNER' || member.role === 'ADMIN' || member.role === 'ACCOUNT_ADMIN';
}

/**
 * Levée quand l'objet visé n'appartient pas à l'organisation de la session.
 * Les routes la traduisent en 404 (on ne révèle pas l'existence de l'objet).
 */
export class SettingsNotFoundError extends Error {
  readonly status = 404;
  constructor(message: string) {
    super(message);
    this.name = 'SettingsNotFoundError';
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Business Profile & General Settings
// ─────────────────────────────────────────────────────────────────────────────

export interface GeneralSettings {
  allowDuplicateOpportunity?: boolean | undefined;
  mergeFacebookContactsByName?: boolean | undefined;
  disableContactTimezone?: boolean | undefined;
  botDetectionEnabled?: boolean | undefined;
  markEmailsInvalidOnHardBounce?: boolean | undefined;
  gatherIntelligenceUnknownPhones?: boolean | undefined;
  verifyEmailOnFirstSend?: boolean | undefined;
  emailUnsubscribeCompliant?: boolean | undefined;
  unsubscribeContent?: string | undefined;
}

export interface DedupSettings {
  allowDuplicateContact?: boolean | undefined;
  primaryField?: 'EMAIL' | 'PHONE' | undefined;
  secondaryField?: 'EMAIL' | 'PHONE' | null | undefined;
}

export interface BusinessProfileInput {
  friendlyName?: string | undefined;
  legalName?: string | undefined;
  logoUrl?: string | null | undefined;
  businessEmail?: string | null | undefined;
  businessPhone?: string | null | undefined;
  brandedDomain?: string | null | undefined;
  website?: string | null | undefined;
  businessNiche?: string | null | undefined;
  currency?: string | undefined;
  registrationNumber?: string | null | undefined;
  isNotRegistered?: boolean | undefined;
  operatingRegions?: string[] | undefined;
  address?: string | null | undefined;
  city?: string | null | undefined;
  state?: string | null | undefined;
  zip?: string | null | undefined;
  country?: string | null | undefined;
  timeZone?: string | undefined;
  platformLanguage?: string | undefined;
  outboundLanguage?: string | undefined;
  generalSettings?: GeneralSettings | any;
  dedupSettings?: DedupSettings | any;
  complianceSettings?: any;
  callSettings?: any;
  aiFeatureFlags?: any;
  allowMultipleOpportunitiesPerContact?: boolean | undefined;
}

export async function isUserAgencyAdmin(userId: string, organizationId: string): Promise<boolean> {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { id: true, ownerId: true, parentOrganizationId: true, agencyId: true, kind: true },
  });
  if (!org) return false;

  if (org.ownerId === userId) {
    if (org.kind === 'PRIMARY' || !org.parentOrganizationId) return true;
  }

  const parentId = org.parentOrganizationId || org.id;
  const parentOrg = await prisma.organization.findUnique({
    where: { id: parentId },
    select: { ownerId: true, members: { where: { userId }, select: { role: true } } },
  });

  if (parentOrg?.ownerId === userId) return true;
  const parentMember = parentOrg?.members[0];
  if (
    parentMember &&
    (parentMember.role === 'OWNER' ||
      parentMember.role === 'ADMIN' ||
      parentMember.role === 'AGENCY_ADMIN' ||
      parentMember.role === 'AGENCY_OWNER')
  ) {
    return true;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (
    user?.role === 'SUPERADMIN' ||
    user?.role === 'AGENCY_OWNER' ||
    user?.role === 'AGENCY_ADMIN'
  ) {
    return true;
  }

  return false;
}

export async function getBusinessProfile(organizationId: string) {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      slug: true,
      friendlyName: true,
      legalName: true,
      logoUrl: true,
      businessEmail: true,
      businessPhone: true,
      brandedDomain: true,
      website: true,
      businessNiche: true,
      currency: true,
      registrationNumber: true,
      isNotRegistered: true,
      operatingRegions: true,
      address: true,
      city: true,
      state: true,
      zip: true,
      country: true,
      timeZone: true,
      platformLanguage: true,
      outboundLanguage: true,
      generalSettings: true,
      complianceSettings: true,
      callSettings: true,
      dedupSettings: true,
      aiFeatureFlags: true,
      allowMultipleOpportunitiesPerContact: true,
      billingStatus: true,
      plan: true,
      parentOrganizationId: true,
      agencyId: true,
      kind: true,
    },
  });
  return org;
}

export async function updateBusinessProfile(organizationId: string, data: BusinessProfileInput) {
  const updateData: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      updateData[key] = value;
    }
  }

  return prisma.organization.update({
    where: { id: organizationId },
    data: updateData,
  });
}

export async function updateUnsubscribeContent(
  organizationId: string,
  userId: string,
  content: string,
  applyToAllSubAccounts: boolean = false,
) {
  if (!content.includes('/*unsubscribe*/')) {
    throw new Error('Le contenu doit obligatoirement inclure la balise /*unsubscribe*/');
  }

  const currentOrg = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { id: true, parentOrganizationId: true, kind: true, generalSettings: true },
  });
  if (!currentOrg) throw new Error('Organisation introuvable');

  const currentSettings = (currentOrg.generalSettings as Record<string, any>) || {};
  const newGeneralSettings = {
    ...currentSettings,
    emailUnsubscribeCompliant: true,
    unsubscribeContent: content,
  };

  if (applyToAllSubAccounts) {
    const isAgencyAdmin = await isUserAgencyAdmin(userId, organizationId);
    if (!isAgencyAdmin) {
      throw new Error(
        'Action réservée aux administrateurs agence pour propager à tous les sous-comptes',
      );
    }

    const parentId = currentOrg.parentOrganizationId || currentOrg.id;
    const relatedOrgs = await prisma.organization.findMany({
      where: {
        OR: [{ id: parentId }, { parentOrganizationId: parentId }],
      },
      select: { id: true, generalSettings: true },
    });

    await prisma.$transaction(
      relatedOrgs.map((target) => {
        const targetSettings = (target.generalSettings as Record<string, any>) || {};
        return prisma.organization.update({
          where: { id: target.id },
          data: {
            generalSettings: {
              ...targetSettings,
              emailUnsubscribeCompliant: true,
              unsubscribeContent: content,
            },
          },
        });
      }),
    );

    return {
      success: true,
      count: relatedOrgs.length,
      content,
      appliedToAll: true,
    };
  }

  await prisma.organization.update({
    where: { id: organizationId },
    data: {
      generalSettings: newGeneralSettings,
    },
  });

  return {
    success: true,
    count: 1,
    content,
    appliedToAll: false,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// User Profile & Security
// ─────────────────────────────────────────────────────────────────────────────

export interface UserProfileInput {
  name?: string | undefined;
  phone?: string | undefined;
  extension?: string | undefined;
  avatarUrl?: string | undefined;
  platformLanguage?: string | undefined;
}

export async function getUserProfile(userId: string, organizationId?: string | undefined) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });
  if (!user) return null;

  let memberInfo: any = null;
  if (organizationId) {
    memberInfo = await prisma.organizationMember.findFirst({
      where: { userId, organizationId },
      select: {
        id: true,
        role: true,
        phone: true,
        extension: true,
        avatarUrl: true,
        restrictToAssignedOnly: true,
        permissions: true,
      },
    });
  }

  return {
    ...user,
    member: memberInfo,
  };
}

export async function updateUserProfile(
  userId: string,
  organizationId: string,
  data: UserProfileInput,
) {
  const member = await prisma.organizationMember.findFirst({
    where: { userId, organizationId },
  });

  if (member) {
    const updateMember: Record<string, any> = {};
    if (data.phone !== undefined) updateMember.phone = data.phone;
    if (data.extension !== undefined) updateMember.extension = data.extension;
    if (data.avatarUrl !== undefined) updateMember.avatarUrl = data.avatarUrl;

    if (Object.keys(updateMember).length > 0) {
      await prisma.organizationMember.update({
        where: { id: member.id },
        data: updateMember,
      });
    }
  }

  return { success: true };
}

export async function updateUserPassword(userId: string, currentPass: string, newPass: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, passwordHash: true },
  });
  if (!user) throw new Error('Utilisateur introuvable');

  const matches = await bcrypt.compare(currentPass, user.passwordHash || '');
  if (!matches) throw new Error('Mot de passe actuel incorrect');

  const hashed = await bcrypt.hash(newPass, 12);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: hashed },
  });

  return { success: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// Staff (My Staff / Mon Équipe)
// ─────────────────────────────────────────────────────────────────────────────

export interface CreateStaffInput {
  email: string;
  firstName?: string | undefined;
  lastName?: string | undefined;
  phone?: string | undefined;
  extension?: string | undefined;
  avatarUrl?: string | undefined;
  role?: string | undefined; // ACCOUNT_ADMIN | ACCOUNT_USER
  restrictToAssignedOnly?: boolean | undefined;
  permissions?: any | undefined;
  callVoicemailConfig?: any | undefined;
  availabilityConfig?: any | undefined;
  calendarConfig?: any | undefined;
}

export interface UpdateStaffInput {
  phone?: string | undefined;
  extension?: string | undefined;
  avatarUrl?: string | undefined;
  role?: string | undefined;
  restrictToAssignedOnly?: boolean | undefined;
  permissions?: any | undefined;
  callVoicemailConfig?: any | undefined;
  availabilityConfig?: any | undefined;
  calendarConfig?: any | undefined;
}

export async function listStaffMembers(
  organizationId: string,
  query?: { search?: string | undefined; role?: string | undefined; userType?: string | undefined },
) {
  const members = await prisma.organizationMember.findMany({
    where: {
      organizationId,
      ...(query?.role && query.role !== 'ALL' ? { role: query.role } : {}),
      ...(query?.search
        ? {
            user: {
              email: { contains: query.search, mode: 'insensitive' },
            },
          }
        : {}),
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  return members.map((m) => ({
    id: m.id,
    userId: m.userId,
    email: m.user.email,
    role: m.role,
    phone: m.phone || null,
    extension: m.extension || null,
    avatarUrl: m.avatarUrl || null,
    restrictToAssignedOnly: m.restrictToAssignedOnly,
    permissions: m.permissions,
    callVoicemailConfig: m.callVoicemailConfig,
    availabilityConfig: m.availabilityConfig,
    calendarConfig: m.calendarConfig,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  }));
}

export async function getStaffMember(organizationId: string, memberId: string) {
  const m = await prisma.organizationMember.findFirst({
    where: { id: memberId, organizationId },
    include: {
      user: {
        select: { id: true, email: true, role: true, createdAt: true },
      },
    },
  });
  if (!m) return null;

  return {
    id: m.id,
    userId: m.userId,
    email: m.user.email,
    role: m.role,
    phone: m.phone || null,
    extension: m.extension || null,
    avatarUrl: m.avatarUrl || null,
    restrictToAssignedOnly: m.restrictToAssignedOnly,
    permissions: m.permissions,
    callVoicemailConfig: m.callVoicemailConfig,
    availabilityConfig: m.availabilityConfig,
    calendarConfig: m.calendarConfig,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  };
}

export async function createStaffMember(organizationId: string, data: CreateStaffInput) {
  const cleanEmail = data.email.trim().toLowerCase();

  // Find or create user
  let user = await prisma.user.findUnique({
    where: { email: cleanEmail },
  });

  if (!user) {
    const tempPassword = await bcrypt.hash(`Syncrolum-${Date.now()}!`, 12);
    user = await prisma.user.create({
      data: {
        email: cleanEmail,
        passwordHash: tempPassword,
        role: 'USER',
      },
    });
  }

  // Check if already a member
  const existing = await prisma.organizationMember.findFirst({
    where: { organizationId, userId: user.id },
  });

  if (existing) {
    throw new Error('Cet utilisateur fait déjà partie de cette équipe.');
  }

  return prisma.organizationMember.create({
    data: {
      organizationId,
      userId: user.id,
      role: data.role || 'ACCOUNT_USER',
      phone: data.phone || null,
      extension: data.extension || null,
      avatarUrl: data.avatarUrl || null,
      restrictToAssignedOnly: data.restrictToAssignedOnly ?? false,
      permissions: data.permissions || null,
      callVoicemailConfig: data.callVoicemailConfig || null,
      availabilityConfig: data.availabilityConfig || null,
      calendarConfig: data.calendarConfig || null,
    },
  });
}

export async function updateStaffMember(
  organizationId: string,
  memberId: string,
  data: UpdateStaffInput,
) {
  const updateData: Record<string, any> = {};
  for (const [key, val] of Object.entries(data)) {
    if (val !== undefined) updateData[key] = val;
  }

  // Isolation multi-tenant : le membre doit appartenir à l'organisation de la
  // session (sinon un admin de l'org A pourrait modifier son rôle dans l'org B).
  const member = await prisma.organizationMember.findFirst({
    where: { id: memberId, organizationId },
    select: { id: true },
  });
  if (!member) throw new SettingsNotFoundError('Membre introuvable');

  return prisma.organizationMember.update({
    where: { id: member.id },
    data: updateData,
  });
}

export async function deleteStaffMember(organizationId: string, memberId: string) {
  return prisma.organizationMember.deleteMany({
    where: { id: memberId, organizationId },
  });
}

export async function copyStaffPermissions(
  organizationId: string,
  targetMemberId: string,
  sourceMemberId: string,
) {
  const source = await prisma.organizationMember.findFirst({
    where: { id: sourceMemberId, organizationId },
    select: { permissions: true, restrictToAssignedOnly: true },
  });

  if (!source) throw new Error('Membre source introuvable');

  const target = await prisma.organizationMember.findFirst({
    where: { id: targetMemberId, organizationId },
    select: { id: true },
  });
  if (!target) throw new SettingsNotFoundError('Membre cible introuvable');

  return prisma.organizationMember.update({
    where: { id: target.id },
    data: {
      ...(source.permissions !== null && source.permissions !== undefined
        ? { permissions: source.permissions as any }
        : {}),
      restrictToAssignedOnly: source.restrictToAssignedOnly,
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Objects / Opportunities
// ─────────────────────────────────────────────────────────────────────────────

export async function getOpportunitiesSettings(organizationId: string) {
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { allowMultipleOpportunitiesPerContact: true },
  });
  return {
    allowMultipleOpportunitiesPerContact: org?.allowMultipleOpportunitiesPerContact ?? false,
  };
}

export async function updateOpportunitiesSettings(organizationId: string, allowMultiple: boolean) {
  return prisma.organization.update({
    where: { id: organizationId },
    data: { allowMultipleOpportunitiesPerContact: allowMultiple },
    select: { allowMultipleOpportunitiesPerContact: true },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Pipelines & Stages
// ─────────────────────────────────────────────────────────────────────────────

export interface CreatePipelineInput {
  name: string;
  stages: Array<{
    name: string;
    probability?: number | undefined;
    color?: string | undefined;
    reportVisible?: boolean | undefined;
    position?: number | undefined;
  }>;
}

export interface UpdatePipelineInput {
  name?: string | undefined;
  stages?:
    | Array<{
        id?: string | undefined;
        name: string;
        probability?: number | undefined;
        color?: string | undefined;
        reportVisible?: boolean | undefined;
        position?: number | undefined;
      }>
    | undefined;
}

export async function listPipelines(organizationId: string) {
  return prisma.pipeline.findMany({
    where: { organizationId },
    include: {
      stages: {
        orderBy: { position: 'asc' },
      },
      _count: {
        select: { deals: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function createPipeline(organizationId: string, data: CreatePipelineInput) {
  return prisma.pipeline.create({
    data: {
      organizationId,
      name: data.name,
      stages: {
        create: data.stages.map((s, idx) => ({
          name: s.name,
          position: s.position ?? idx,
        })),
      },
    },
    include: { stages: true },
  });
}

export async function updatePipeline(
  organizationId: string,
  pipelineId: string,
  data: UpdatePipelineInput,
) {
  const pipeline = await prisma.pipeline.findFirst({
    where: { id: pipelineId, organizationId },
  });
  if (!pipeline) throw new Error('Pipeline introuvable');

  if (data.name) {
    await prisma.pipeline.update({
      where: { id: pipelineId },
      data: { name: data.name },
    });
  }

  if (data.stages && data.stages.length > 0) {
    // Upsert or re-create stages
    for (let i = 0; i < data.stages.length; i++) {
      const s = data.stages[i];
      if (!s) continue;
      if (s.id) {
        await prisma.pipelineStage.updateMany({
          where: { id: s.id, pipelineId },
          data: {
            name: s.name,
            position: s.position ?? i,
          },
        });
      } else {
        await prisma.pipelineStage.create({
          data: {
            pipelineId,
            name: s.name,
            position: s.position ?? i,
          },
        });
      }
    }
  }

  return prisma.pipeline.findUnique({
    where: { id: pipelineId },
    include: {
      stages: { orderBy: { position: 'asc' } },
    },
  });
}

export async function deletePipeline(organizationId: string, pipelineId: string) {
  return prisma.pipeline.deleteMany({
    where: { id: pipelineId, organizationId },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom Fields (All Fields, Folders, Deleted Fields + Reorder)
// ─────────────────────────────────────────────────────────────────────────────

export interface CreateCustomFieldInput {
  name: string;
  fieldKey: string;
  objectType?: string | undefined; // CONTACT | OPPORTUNITY | COMPANY
  folderId?: string | undefined;
  dataType?: string | undefined;
  placeholder?: string | undefined;
  prefillValue?: string | undefined;
  options?: any | undefined;
  requiredField?: boolean | undefined;
  sortOrder?: number | undefined;
}

export interface UpdateCustomFieldInput {
  name?: string | undefined;
  folderId?: string | undefined;
  placeholder?: string | undefined;
  prefillValue?: string | undefined;
  options?: any | undefined;
  requiredField?: boolean | undefined;
  sortOrder?: number | undefined;
}

export async function listCustomFields(
  organizationId: string,
  query?: {
    objectType?: string | undefined;
    folderId?: string | undefined;
    view?: 'all' | 'folders' | 'deleted' | undefined;
    search?: string | undefined;
  },
) {
  const view = query?.view || 'all';

  const where: any = { organizationId };

  if (view === 'deleted') {
    where.deletedAt = { not: null };
  } else {
    where.deletedAt = null;
  }

  if (query?.objectType && query.objectType !== 'ALL') {
    where.objectType = query.objectType;
  }

  if (query?.folderId) {
    where.folderId = query.folderId === 'NONE' ? null : query.folderId;
  }

  if (query?.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { fieldKey: { contains: query.search, mode: 'insensitive' } },
      { label: { contains: query.search, mode: 'insensitive' } },
      { slug: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  return prisma.customField.findMany({
    where,
    include: {
      folder: { select: { id: true, name: true } },
    },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function createCustomField(organizationId: string, data: CreateCustomFieldInput) {
  const key = data.fieldKey.toLowerCase().replace(/[^a-z0-9_]/g, '_');
  const slug = key;
  const name = data.name.trim();

  // Check unique key in org
  const existing = await prisma.customField.findFirst({
    where: {
      organizationId,
      OR: [{ fieldKey: key }, { slug }],
    },
  });

  if (existing) {
    throw new Error(`Un champ avec la clé "${key}" existe déjà.`);
  }

  return prisma.customField.create({
    data: {
      organizationId,
      name,
      label: name,
      fieldKey: key,
      slug,
      objectType: data.objectType || 'CONTACT',
      folderId: data.folderId || null,
      dataType: data.dataType || 'SINGLE_LINE',
      type: 'text',
      placeholder: data.placeholder || null,
      prefillValue: data.prefillValue || null,
      options: data.options || null,
      requiredField: data.requiredField ?? false,
      sortOrder: data.sortOrder ?? 0,
      position: data.sortOrder ?? 0,
    },
    include: {
      folder: { select: { id: true, name: true } },
    },
  });
}

export async function updateCustomField(
  organizationId: string,
  fieldId: string,
  data: UpdateCustomFieldInput,
) {
  const updateData: Record<string, any> = {};
  if (data.name !== undefined) {
    updateData.name = data.name;
    updateData.label = data.name;
  }
  if (data.folderId !== undefined)
    updateData.folderId = data.folderId === '' ? null : data.folderId;
  if (data.placeholder !== undefined) updateData.placeholder = data.placeholder;
  if (data.prefillValue !== undefined) updateData.prefillValue = data.prefillValue;
  if (data.options !== undefined) updateData.options = data.options;
  if (data.requiredField !== undefined) updateData.requiredField = data.requiredField;
  if (data.sortOrder !== undefined) {
    updateData.sortOrder = data.sortOrder;
    updateData.position = data.sortOrder;
  }

  const field = await prisma.customField.findFirst({
    where: { id: fieldId, organizationId },
    select: { id: true },
  });
  if (!field) throw new SettingsNotFoundError('Champ introuvable');
  if (typeof updateData.folderId === 'string') {
    const folder = await prisma.customFieldFolder.findFirst({
      where: { id: updateData.folderId, organizationId },
      select: { id: true },
    });
    if (!folder) throw new SettingsNotFoundError('Dossier introuvable');
  }

  return prisma.customField.update({
    where: { id: field.id },
    data: updateData,
    include: { folder: { select: { id: true, name: true } } },
  });
}

export async function deleteCustomField(
  organizationId: string,
  fieldId: string,
  permanent: boolean = false,
) {
  if (permanent) {
    return prisma.customField.deleteMany({
      where: { id: fieldId, organizationId },
    });
  }
  // Soft delete
  return prisma.customField.updateMany({
    where: { id: fieldId, organizationId },
    data: { deletedAt: new Date() },
  });
}

export async function restoreCustomField(organizationId: string, fieldId: string) {
  return prisma.customField.updateMany({
    where: { id: fieldId, organizationId },
    data: { deletedAt: null },
  });
}

export async function reorderCustomFields(organizationId: string, orderedIds: string[]) {
  const updates = orderedIds.map((id, index) =>
    prisma.customField.updateMany({
      where: { id, organizationId },
      data: { sortOrder: index, position: index },
    }),
  );
  await prisma.$transaction(updates);
  return { success: true };
}

// Custom Field Folders
export async function listCustomFieldFolders(
  organizationId: string,
  objectType?: string | undefined,
) {
  return prisma.customFieldFolder.findMany({
    where: {
      organizationId,
      ...(objectType && objectType !== 'ALL' ? { objectType } : {}),
    },
    include: {
      _count: {
        select: { fields: { where: { deletedAt: null } } },
      },
    },
    orderBy: { sortOrder: 'asc' },
  });
}

export async function createCustomFieldFolder(
  organizationId: string,
  data: { name: string; objectType?: string | undefined; sortOrder?: number | undefined },
) {
  return prisma.customFieldFolder.create({
    data: {
      organizationId,
      name: data.name.trim(),
      objectType: data.objectType || 'CONTACT',
      sortOrder: data.sortOrder ?? 0,
    },
  });
}

export async function deleteCustomFieldFolder(organizationId: string, folderId: string) {
  // Unset folderId on fields before deleting folder
  await prisma.customField.updateMany({
    where: { folderId, organizationId },
    data: { folderId: null },
  });

  return prisma.customFieldFolder.deleteMany({
    where: { id: folderId, organizationId },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom Values (Toutes les valeurs & Dossiers)
// ─────────────────────────────────────────────────────────────────────────────

export interface CreateCustomValueInput {
  name: string;
  value: string;
  folderId?: string | undefined;
}

export interface UpdateCustomValueInput {
  name?: string | undefined;
  value?: string | undefined;
  folderId?: string | undefined;
}

export async function listCustomValues(
  organizationId: string,
  query?: { folderId?: string | undefined; search?: string | undefined },
) {
  const where: any = { organizationId };

  if (query?.folderId) {
    where.folderId = query.folderId === 'NONE' ? null : query.folderId;
  }

  if (query?.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { key: { contains: query.search, mode: 'insensitive' } },
      { value: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  return prisma.customValue.findMany({
    where,
    include: {
      folder: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createCustomValue(organizationId: string, data: CreateCustomValueInput) {
  const slug = data.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/^_+|_+$/g, '');

  const key = `custom_values.${slug}`;

  // Check unique key
  const existing = await prisma.customValue.findFirst({
    where: { organizationId, key },
  });

  const finalKey = existing ? `${key}_${Date.now()}` : key;

  return prisma.customValue.create({
    data: {
      organizationId,
      name: data.name.trim(),
      key: finalKey,
      value: data.value,
      folderId: data.folderId || null,
    },
    include: {
      folder: { select: { id: true, name: true } },
    },
  });
}

export async function updateCustomValue(
  organizationId: string,
  valueId: string,
  data: UpdateCustomValueInput,
) {
  const updateData: Record<string, any> = {};
  if (data.name !== undefined) updateData.name = data.name.trim();
  if (data.value !== undefined) updateData.value = data.value;
  if (data.folderId !== undefined)
    updateData.folderId = data.folderId === '' ? null : data.folderId;

  const existing = await prisma.customValue.findFirst({
    where: { id: valueId, organizationId },
    select: { id: true },
  });
  if (!existing) throw new SettingsNotFoundError('Valeur introuvable');
  if (typeof updateData.folderId === 'string') {
    const folder = await prisma.customValueFolder.findFirst({
      where: { id: updateData.folderId, organizationId },
      select: { id: true },
    });
    if (!folder) throw new SettingsNotFoundError('Dossier introuvable');
  }

  return prisma.customValue.update({
    where: { id: existing.id },
    data: updateData,
    include: {
      folder: { select: { id: true, name: true } },
    },
  });
}

export async function deleteCustomValue(organizationId: string, valueId: string) {
  return prisma.customValue.deleteMany({
    where: { id: valueId, organizationId },
  });
}

export async function listCustomValueFolders(organizationId: string) {
  return prisma.customValueFolder.findMany({
    where: { organizationId },
    include: {
      _count: {
        select: { values: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function createCustomValueFolder(organizationId: string, name: string) {
  return prisma.customValueFolder.create({
    data: {
      organizationId,
      name: name.trim(),
    },
  });
}

export async function deleteCustomValueFolder(organizationId: string, folderId: string) {
  await prisma.customValue.updateMany({
    where: { folderId, organizationId },
    data: { folderId: null },
  });

  return prisma.customValueFolder.deleteMany({
    where: { id: folderId, organizationId },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom Domains & URL Redirects
// ─────────────────────────────────────────────────────────────────────────────

export async function listCustomDomains(organizationId: string) {
  return prisma.customDomain.findMany({
    where: { organizationId },
    include: {
      _count: {
        select: { redirects: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createCustomDomain(
  organizationId: string,
  domainName: string,
  type: string = 'WEBSITE',
) {
  const clean = domainName
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '');

  const existing = await prisma.customDomain.findUnique({
    where: { hostname: clean },
  });

  if (existing) {
    if (existing.organizationId === organizationId) {
      return existing;
    }
    throw new Error('Ce domaine est déjà configuré par une autre organisation.');
  }

  const dnsRecords = [
    { type: 'A', name: '@', value: '76.76.21.21', status: 'REQUIRED' },
    { type: 'CNAME', name: 'www', value: 'cname.syncrolum.com', status: 'REQUIRED' },
    { type: 'TXT', name: `_syncrolum`, value: `syncrolum-verify-${clean}`, status: 'OPTIONAL' },
  ];

  return prisma.customDomain.create({
    data: {
      organizationId,
      hostname: clean,
      domain: clean,
      type,
      status: 'PENDING',
      verificationToken: `syncrolum-verify-${clean}`,
      dnsRecords,
    },
  });
}

export async function verifyCustomDomain(organizationId: string, domainId: string) {
  const domain = await prisma.customDomain.findFirst({
    where: { id: domainId, organizationId },
  });
  if (!domain) throw new Error('Domaine introuvable');

  // Simulation DNS verification
  const isVerified = true;
  return prisma.customDomain.update({
    where: { id: domainId },
    data: {
      status: isVerified ? 'VERIFIED' : 'ERROR',
      verifiedAt: isVerified ? new Date() : null,
      lastCheckedAt: new Date(),
    },
  });
}

export async function deleteCustomDomain(organizationId: string, domainId: string) {
  return prisma.customDomain.deleteMany({
    where: { id: domainId, organizationId },
  });
}

// Redirects
export interface CreateUrlRedirectInput {
  domainId?: string | undefined;
  sourcePath: string;
  targetUrl: string;
  statusCode?: number | undefined;
}

export async function listUrlRedirects(organizationId: string) {
  return prisma.urlRedirect.findMany({
    where: { organizationId },
    include: {
      domain: { select: { id: true, hostname: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createUrlRedirect(organizationId: string, data: CreateUrlRedirectInput) {
  let source = data.sourcePath.trim();
  if (!source.startsWith('/')) source = `/${source}`;

  return prisma.urlRedirect.create({
    data: {
      organizationId,
      domainId: data.domainId || null,
      sourcePath: source,
      targetUrl: data.targetUrl.trim(),
      statusCode: data.statusCode || 301,
    },
    include: {
      domain: { select: { id: true, hostname: true } },
    },
  });
}

export async function deleteUrlRedirect(organizationId: string, redirectId: string) {
  return prisma.urlRedirect.deleteMany({
    where: { id: redirectId, organizationId },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Integrations & Scoring Rules
// ─────────────────────────────────────────────────────────────────────────────

export async function listIntegrations(organizationId: string) {
  const allProviders = [
    { provider: 'GOOGLE', name: 'Google (Gmail, Calendar, Ads)', category: 'PRODUCTIVITY' },
    { provider: 'META', name: 'Meta (Facebook & Instagram)', category: 'SOCIAL' },
    { provider: 'STRIPE', name: 'Stripe Paiements', category: 'PAYMENTS' },
    { provider: 'SASPAY', name: 'SasPay Mobile Money (Orange, Wave, MTN)', category: 'PAYMENTS' },
    { provider: 'BICTORYS', name: 'Bictorys Crypto & Cards', category: 'PAYMENTS' },
    { provider: 'RESEND', name: 'Resend Email Transactionnel', category: 'MESSAGING' },
    { provider: 'WASENDER', name: 'WaSender WhatsApp API', category: 'MESSAGING' },
    { provider: 'N8N', name: 'n8n Automations Webhook', category: 'AUTOMATION' },
    { provider: 'ZAPIER', name: 'Zapier Webhook App', category: 'AUTOMATION' },
  ];

  const dbRows = await prisma.orgIntegration.findMany({
    where: { organizationId },
  });

  const rowMap = new Map(dbRows.map((r) => [r.provider, r]));

  return allProviders.map((p) => {
    const existing = rowMap.get(p.provider);
    return {
      provider: p.provider,
      name: p.name,
      category: p.category,
      status: existing?.status || 'DISCONNECTED',
      config: existing?.config || null,
      updatedAt: existing?.updatedAt || null,
    };
  });
}

export async function upsertIntegration(
  organizationId: string,
  provider: string,
  data: { status?: string | undefined; config?: any | undefined; credentials?: string | undefined },
) {
  const existing = await prisma.orgIntegration.findUnique({
    where: { organizationId_provider: { organizationId, provider } },
  });

  if (existing) {
    return prisma.orgIntegration.update({
      where: { id: existing.id },
      data: {
        status: data.status || 'CONNECTED',
        config: data.config !== undefined ? data.config : existing.config,
        encryptedCredentials: data.credentials ?? existing.encryptedCredentials,
      },
    });
  }

  return prisma.orgIntegration.create({
    data: {
      organizationId,
      provider,
      status: data.status || 'CONNECTED',
      config: data.config || {},
      encryptedCredentials: data.credentials || null,
    },
  });
}

export async function deleteIntegration(organizationId: string, provider: string) {
  return prisma.orgIntegration.deleteMany({
    where: { organizationId, provider },
  });
}

// Scoring Rules
export interface CreateScoringRuleInput {
  name: string;
  triggerEvent: string;
  points: number;
  isActive?: boolean | undefined;
}

export interface UpdateScoringRuleInput {
  name?: string | undefined;
  triggerEvent?: string | undefined;
  points?: number | undefined;
  isActive?: boolean | undefined;
}

export async function listScoringRules(organizationId: string) {
  return prisma.scoringRule.findMany({
    where: { organizationId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createScoringRule(organizationId: string, data: CreateScoringRuleInput) {
  return prisma.scoringRule.create({
    data: {
      organizationId,
      name: data.name.trim(),
      triggerEvent: data.triggerEvent,
      points: data.points,
      isActive: data.isActive ?? true,
    },
  });
}

export async function updateScoringRule(
  organizationId: string,
  ruleId: string,
  data: UpdateScoringRuleInput,
) {
  const updateData: Record<string, any> = {};
  if (data.name !== undefined) updateData.name = data.name.trim();
  if (data.triggerEvent !== undefined) updateData.triggerEvent = data.triggerEvent;
  if (data.points !== undefined) updateData.points = data.points;
  if (data.isActive !== undefined) updateData.isActive = data.isActive;

  return prisma.scoringRule.updateMany({
    where: { id: ruleId, organizationId },
    data: updateData,
  });
}

export async function deleteScoringRule(organizationId: string, ruleId: string) {
  return prisma.scoringRule.deleteMany({
    where: { id: ruleId, organizationId },
  });
}
