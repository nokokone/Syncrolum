import type { DesignDna, PageLayoutTree, ProjectType } from '../types';
import {
  OFFICIAL_AI_STUDIO_TEMPLATES,
  type OfficialTemplateDefinition,
} from '@/lib/ai-studio/templates/official-templates-seed';

export interface StudioTemplateItem {
  id: string;
  name: string;
  slug: string;
  niche: string;
  category:
    | 'BUSINESS'
    | 'MARKETING'
    | 'ECOMMERCE'
    | 'FORMATION'
    | 'MLM'
    | 'WEB_APP'
    | 'AGENCY'
    | 'SAAS'
    | 'EVENTS';
  projectType: ProjectType;
  description: string;
  previewUrl?: string;
  tags: string[];
  designDna: DesignDna;
  pages: Array<{
    title: string;
    slug: string;
    isHomePage: boolean;
    seoTitle: string;
    seoDescription: string;
    layoutTree: PageLayoutTree;
  }>;
}

export const AI_STUDIO_TEMPLATES_CATALOG: StudioTemplateItem[] = OFFICIAL_AI_STUDIO_TEMPLATES.map(
  (t) => {
    const item: StudioTemplateItem = {
      id: t.id,
      name: t.name,
      slug: t.slug,
      niche: t.niche,
      category: t.category,
      projectType: t.projectType,
      description: t.description,
      tags: t.tags,
      designDna: t.designDna,
      pages: t.pages,
    };
    if (t.demoUrl) {
      item.previewUrl = t.demoUrl;
    }
    return item;
  },
);

export { OFFICIAL_AI_STUDIO_TEMPLATES };
