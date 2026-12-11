import { describe, it, expect } from 'vitest';
import { z } from 'zod';

const PublishBodySchema = z.object({
  publicSlug: z
    .string()
    .min(2, 'Le slug public doit contenir au moins 2 caractères')
    .max(60, 'Le slug public ne peut pas dépasser 60 caractères')
    .regex(
      /^[a-zA-Z0-9\-_]+$/,
      'Le slug ne peut contenir que des lettres, chiffres, tirets et underscores',
    )
    .optional(),
  force: z.boolean().optional(),
});

const RollbackSchema = z.object({
  deploymentId: z.string().min(1, 'Identifiant de déploiement obligatoire'),
});

const AddDomainSchema = z.object({
  hostname: z.string().min(3).max(120),
});

describe('AI Studio API — Deploy & Domains Validation Schemas', () => {
  it('valide un payload de publication conforme', () => {
    const valid1 = { publicSlug: 'mon-site-2026', force: false };
    expect(PublishBodySchema.safeParse(valid1).success).toBe(true);

    const validEmpty = {};
    expect(PublishBodySchema.safeParse(validEmpty).success).toBe(true);
  });

  it('rejette un slug public contenant des caractères interdits ou trop court', () => {
    const invalidChar = { publicSlug: 'mon site avec espaces' };
    expect(PublishBodySchema.safeParse(invalidChar).success).toBe(false);

    const tooShort = { publicSlug: 'a' };
    expect(PublishBodySchema.safeParse(tooShort).success).toBe(false);
  });

  it('valide le payload de rollback', () => {
    expect(RollbackSchema.safeParse({ deploymentId: 'deploy_123' }).success).toBe(true);
    expect(RollbackSchema.safeParse({}).success).toBe(false);
  });

  it("valide le payload d'ajout de domaine personnalisé", () => {
    expect(AddDomainSchema.safeParse({ hostname: 'mon-agence.ci' }).success).toBe(true);
    expect(AddDomainSchema.safeParse({ hostname: '' }).success).toBe(false);
  });
});
