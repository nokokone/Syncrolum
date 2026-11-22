/**
 * SYNCROLUM AI STUDIO — Types et Définitions Universels
 * Positionnement : « Imaginez. Décrivez. Créez. Déployez. »
 */

export type ProjectType = 'WEBSITE' | 'LANDING_PAGE' | 'FUNNEL' | 'WEB_APP' | 'MEMBERSHIP_PORTAL';

export type ProjectStatus = 'DRAFT' | 'IN_PROGRESS' | 'READY_TO_PUBLISH' | 'PUBLISHED' | 'ARCHIVED';

export interface DesignDna {
  primaryColor: string; // Par défaut #0d9488 (Teal Syncrolum)
  secondaryColor: string; // Par défaut #10b981 (Emerald Syncrolum)
  backgroundColor: string; // Par défaut #ffffff
  surfaceColor: string; // Par défaut #f8fafc (Slate-50)
  textColor: string; // Par défaut #0f172a (Slate-900)
  textMuted: string; // Par défaut #64748b (Slate-500)
  fontFamily: string; // Inter, Poppins, Plus Jakarta Sans, Outfit
  borderRadius: string; // 0.5rem (rounded-lg) | 0.75rem (rounded-xl)
  style: 'modern-clean' | 'tech-saas' | 'warm-human' | 'luxury-minimal';
}

export interface LayoutNode {
  id: string;
  type:
    | 'section'
    | 'container'
    | 'hero'
    | 'features'
    | 'pricing'
    | 'testimonials'
    | 'cta'
    | 'form'
    | 'faq'
    | 'footer'
    | 'custom_html';
  title?: string;
  tagline?: string;
  description?: string;
  contentJson?: Record<string, any>;
  style?: Record<string, string>;
  children?: LayoutNode[];
}

export interface PageLayoutTree {
  version: string;
  nodes: LayoutNode[];
}

export interface AiPromptAnalysis {
  projectType: ProjectType;
  suggestedName: string;
  tagline: string;
  summary: string;
  designDna: DesignDna;
  pages: Array<{
    title: string;
    slug: string;
    isHomePage: boolean;
    sections: string[];
  }>;
  recommendedIntegrations: Array<
    'CRM_FORM' | 'PAYMENT_GATEWAY' | 'AUTOMATION_WORKFLOW' | 'WHATSAPP_CHAT' | 'MLM_AFFILIATION'
  >;
  estimatedCredits: number;
}

export interface StudioFileItem {
  path: string;
  content: string;
  fileType: 'html' | 'css' | 'js' | 'json';
}

export interface GeneratedProjectBundle {
  pages: Array<{
    title: string;
    slug: string;
    isHomePage: boolean;
    layoutTree: PageLayoutTree;
    seoTitle?: string;
    seoDescription?: string;
  }>;
  files: StudioFileItem[];
  designDna: DesignDna;
}
