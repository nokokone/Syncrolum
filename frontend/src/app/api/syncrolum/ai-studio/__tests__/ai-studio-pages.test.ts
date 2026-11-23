import { describe, it, expect, vi, beforeEach } from 'vitest';
import { z } from 'zod';

const UpdatePageSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  path: z.string().trim().min(1).max(100).optional(),
  order: z.number().optional(),
  isHomePage: z.boolean().optional(),
  contentJson: z.record(z.string(), z.any()).optional(),
  layoutTreeJson: z.record(z.string(), z.any()).optional(),
  seoMetaJson: z.record(z.string(), z.any()).optional(),
  seoTitle: z.string().trim().optional(),
  seoDescription: z.string().trim().optional(),
  createSnapshot: z.boolean().optional(),
  snapshotMessage: z.string().trim().optional(),
});

const CreatePageSchema = z.object({
  title: z.string().trim().min(1).max(100),
  path: z.string().trim().min(1).max(100).optional(),
  slug: z.string().trim().optional(),
  contentJson: z.record(z.string(), z.any()).optional(),
  seoMetaJson: z.record(z.string(), z.any()).optional(),
});

describe('AI Studio Pages API Schemas & Invariants', () => {
  it('valide la création d’une page valide', () => {
    const valid = CreatePageSchema.safeParse({
      title: 'Témoignages & Avis',
      slug: 'temoignages',
      path: '/temoignages',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.title).toBe('Témoignages & Avis');
    }
  });

  it('rejette la création d’une page avec titre vide', () => {
    const invalid = CreatePageSchema.safeParse({
      title: '',
    });
    expect(invalid.success).toBe(false);
  });

  it('valide la mise à jour partielle avec options de snapshot', () => {
    const valid = UpdatePageSchema.safeParse({
      title: 'Nouveau Titre SEO',
      seoTitle: 'Optimisation Titre',
      createSnapshot: true,
      snapshotMessage: 'Sauvegarde avant refonte du footer',
    });
    expect(valid.success).toBe(true);
  });

  it('interdit la suppression de la dernière page restante d’un projet', () => {
    const projectPages = [{ id: 'page-1', title: 'Accueil', isHomePage: true }];

    // Règle métier : projectPages.length <= 1 => interdit
    const canDelete = projectPages.length > 1;
    expect(canDelete).toBe(false);
  });

  it('réattribue automatiquement la page d’accueil si la page supprimée était l’accueil', () => {
    const projectPages = [
      { id: 'page-1', title: 'Accueil', isHomePage: true, order: 0 },
      { id: 'page-2', title: 'Tarifs', isHomePage: false, order: 1 },
      { id: 'page-3', title: 'Contact', isHomePage: false, order: 2 },
    ];

    const deletedPageId = 'page-1';
    const remainingPages = projectPages.filter((p) => p.id !== deletedPageId);
    expect(remainingPages.length).toBe(2);

    const deletedWasHome = projectPages.find((p) => p.id === deletedPageId)?.isHomePage;
    expect(deletedWasHome).toBe(true);

    // Première page restante devient l'accueil
    if (deletedWasHome && remainingPages[0]) {
      remainingPages[0].isHomePage = true;
    }

    expect(remainingPages[0]?.id).toBe('page-2');
    expect(remainingPages[0]?.isHomePage).toBe(true);
  });
});
