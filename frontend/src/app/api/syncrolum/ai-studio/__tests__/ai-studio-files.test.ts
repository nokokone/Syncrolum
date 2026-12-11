import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import {
  validateFilePath,
  isProtectedProjectFile,
} from '@/lib/ai-studio/code-editor/file-validator';

const CreateFileSchema = z.object({
  filePath: z.string().trim().min(1).max(200),
  content: z.string().default(''),
  fileType: z.string().optional(),
  language: z.string().optional(),
});

const UpdateFileSchema = z.object({
  content: z.string().optional(),
  filePath: z.string().trim().min(1).max(200).optional(),
  createSnapshot: z.boolean().optional(),
  commitMessage: z.string().trim().optional(),
});

const AiAssistSchema = z.object({
  fileId: z.string().min(1),
  action: z.enum(['FIX_ERRORS', 'EXPLAIN', 'REFACTOR']),
  instruction: z.string().trim().max(1000).optional(),
  runtimeErrors: z.array(z.string()).optional(),
});

describe('AI Studio Files API Schemas & Invariants', () => {
  it('valide la création d’un fichier autorisé', () => {
    const valid = CreateFileSchema.safeParse({
      filePath: 'styles/theme.css',
      content: ':root { --primary: #0d9488; }',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.filePath).toBe('styles/theme.css');
    }
  });

  it('rejette la création avec un chemin vide', () => {
    const invalid = CreateFileSchema.safeParse({
      filePath: '',
      content: 'hello',
    });
    expect(invalid.success).toBe(false);
  });

  it('valide la mise à jour partielle avec message de commit', () => {
    const valid = UpdateFileSchema.safeParse({
      content: 'console.log("updated");',
      createSnapshot: true,
      commitMessage: 'Refonte du script d’analytics',
    });
    expect(valid.success).toBe(true);
  });

  it('valide les requêtes d’assistance IA pour FIX_ERRORS, EXPLAIN et REFACTOR', () => {
    const actions = ['FIX_ERRORS', 'EXPLAIN', 'REFACTOR'] as const;
    for (const action of actions) {
      const valid = AiAssistSchema.safeParse({
        fileId: 'file_123',
        action,
        instruction: 'Optimise ce fichier',
        runtimeErrors: ['Uncaught ReferenceError: x is not defined'],
      });
      expect(valid.success).toBe(true);
    }

    const invalidAction = AiAssistSchema.safeParse({
      fileId: 'file_123',
      action: 'DELETE_CODE',
    });
    expect(invalidAction.success).toBe(false);
  });

  it('interdit la suppression et le renommage du fichier racine index.html', () => {
    expect(isProtectedProjectFile('index.html')).toBe(true);

    const canRename = !isProtectedProjectFile('index.html');
    expect(canRename).toBe(false);
  });
});
