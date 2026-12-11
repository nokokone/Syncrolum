import { describe, it, expect, beforeEach, vi } from 'vitest';

const m = {
  memberFindFirst: vi.fn(),
  memberUpdate: vi.fn(),
  fieldFindFirst: vi.fn(),
  fieldUpdate: vi.fn(),
  fieldFolderFindFirst: vi.fn(),
};

vi.mock('@/lib/server/prisma', () => ({
  prisma: {
    organizationMember: {
      findFirst: (...a: unknown[]) => m.memberFindFirst(...a),
      update: (...a: unknown[]) => m.memberUpdate(...a),
    },
    customField: {
      findFirst: (...a: unknown[]) => m.fieldFindFirst(...a),
      update: (...a: unknown[]) => m.fieldUpdate(...a),
    },
    customFieldFolder: {
      findFirst: (...a: unknown[]) => m.fieldFolderFindFirst(...a),
    },
  },
}));

import {
  SettingsNotFoundError,
  copyStaffPermissions,
  updateCustomField,
  updateStaffMember,
} from '../service';

describe('Paramètres : isolation entre organisations', () => {
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
  });

  it("refuse de modifier le rôle d'un membre d'une autre organisation", async () => {
    m.memberFindFirst.mockResolvedValueOnce(null);
    await expect(
      updateStaffMember('org_a', 'member_org_b', { role: 'OWNER' } as never),
    ).rejects.toBeInstanceOf(SettingsNotFoundError);
    expect(m.memberFindFirst).toHaveBeenCalledWith({
      where: { id: 'member_org_b', organizationId: 'org_a' },
      select: { id: true },
    });
    expect(m.memberUpdate).not.toHaveBeenCalled();
  });

  it("refuse de copier des permissions vers un membre d'une autre organisation", async () => {
    m.memberFindFirst
      .mockResolvedValueOnce({ id: 'member_a', role: 'ADMIN', permissions: {} })
      .mockResolvedValueOnce(null);
    await expect(copyStaffPermissions('org_a', 'member_org_b', 'member_a')).rejects.toBeInstanceOf(
      SettingsNotFoundError,
    );
    expect(m.memberUpdate).not.toHaveBeenCalled();
  });

  it("refuse de modifier un champ personnalisé d'une autre organisation", async () => {
    m.fieldFindFirst.mockResolvedValueOnce(null);
    await expect(
      updateCustomField('org_a', 'field_org_b', { name: 'Piraté' } as never),
    ).rejects.toBeInstanceOf(SettingsNotFoundError);
    expect(m.fieldUpdate).not.toHaveBeenCalled();
  });

  it("refuse de ranger un champ dans le dossier d'une autre organisation", async () => {
    m.fieldFindFirst.mockResolvedValueOnce({ id: 'field_a' });
    m.fieldFolderFindFirst.mockResolvedValueOnce(null);
    await expect(
      updateCustomField('org_a', 'field_a', { folderId: 'folder_org_b' } as never),
    ).rejects.toBeInstanceOf(SettingsNotFoundError);
    expect(m.fieldFolderFindFirst).toHaveBeenCalledWith({
      where: { id: 'folder_org_b', organizationId: 'org_a' },
      select: { id: true },
    });
    expect(m.fieldUpdate).not.toHaveBeenCalled();
  });
});
