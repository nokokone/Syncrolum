/**
 * SYNCROLUM AI STUDIO — Schémas Stricts du Creation Engine (Couche 2)
 * Valide les structures de données générées pour les pages, blocs et fichiers modulaires.
 */

import { z } from 'zod';

export const SectionBlockTypeSchema = z.enum([
  'hero',
  'vsl',
  'features',
  'benefits',
  'program',
  'services',
  'pricing',
  'testimonials',
  'faq',
  'lead_form',
  'checkout',
  'kpi_grid',
  'data_table',
  'kanban',
  'interactive_modal',
  'cta',
  'footer',
  'custom_html',
]);

export type SectionBlockType = z.infer<typeof SectionBlockTypeSchema>;

export const SectionBlockSchema = z.object({
  id: z.string(),
  type: SectionBlockTypeSchema,
  title: z.string().optional(),
  tagline: z.string().optional(),
  description: z.string().optional(),
  contentJson: z.record(z.string(), z.any()).optional().default({}),
  style: z.record(z.string(), z.string()).optional(),
});

export const PageGenerationSchema = z.object({
  title: z.string().min(1),
  path: z.string().min(1),
  order: z.number().optional().default(0),
  isHomePage: z.boolean().optional().default(false),
  sections: z.array(SectionBlockSchema).default([]),
  seoMeta: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      keywords: z.string().optional(),
    })
    .optional()
    .default({}),
});

export const FileGenerationSchema = z.object({
  filePath: z.string().min(1),
  language: z.enum(['html', 'css', 'javascript', 'json', 'typescript']),
  content: z.string(),
});

export const ProjectGenerationResultSchema = z.object({
  pages: z.array(PageGenerationSchema).min(1),
  files: z.array(FileGenerationSchema).default([]),
  summary: z.string().min(1),
  suggestedNextSteps: z.array(z.string()).default([]),
});

export type SectionBlock = {
  id: string;
  type: SectionBlockType;
  title?: string | undefined;
  tagline?: string | undefined;
  description?: string | undefined;
  contentJson?: Record<string, any> | undefined;
  style?: Record<string, string> | undefined;
};

export type PageGeneration = {
  title: string;
  path: string;
  order?: number | undefined;
  isHomePage?: boolean | undefined;
  sections: SectionBlock[];
  seoMeta?:
    | {
        title?: string | undefined;
        description?: string | undefined;
        keywords?: string | undefined;
      }
    | undefined;
};

export type FileGeneration = {
  filePath: string;
  language: 'html' | 'css' | 'javascript' | 'json' | 'typescript';
  content: string;
};

export type ProjectGenerationResult = {
  pages: PageGeneration[];
  files: FileGeneration[];
  summary: string;
  suggestedNextSteps: string[];
};
