/**
 * Permissions granulaires pour le module Syncrolum AI Studio
 */

export const AI_STUDIO_PERMISSIONS = [
  'ai_studio:read',
  'ai_studio:create',
  'ai_studio:edit',
  'ai_studio:delete',
  'ai_studio:publish',
  'ai_studio:manage_domains',
  'ai_studio:manage_integrations',
  'ai_studio:manage_templates',
] as const;

export type AIStudioPermission = (typeof AI_STUDIO_PERMISSIONS)[number];

export function hasAIStudioPermission(
  userRole: string,
  permission: AIStudioPermission,
  userCustomPermissions?: string[],
): boolean {
  // Les propriétaires et administrateurs d'organisation ont tous les droits
  if (userRole === 'OWNER' || userRole === 'ADMIN') return true;

  // Si des permissions personnalisées sont définies
  if (userCustomPermissions && Array.isArray(userCustomPermissions)) {
    return userCustomPermissions.includes(permission);
  }

  // Par défaut, les membres simples ont le droit de lecture
  return permission === 'ai_studio:read';
}
