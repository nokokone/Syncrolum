/**
 * Syncrolum Sites 2.0 - Core Types
 * Structure d'arbre pour le Page Builder :
 * Section -> Row (1 à 6 colonnes) -> Column -> Element
 */

export type DeviceMode = 'desktop' | 'tablet' | 'mobile';

export type ElementType =
  | 'heading'
  | 'subheading'
  | 'paragraph'
  | 'bullet_list'
  | 'rich_text'
  | 'button'
  | 'form'
  | 'image'
  | 'video'
  | 'countdown'
  | 'progress_bar'
  | 'products_list'
  | 'divider'
  | 'badge';

export interface BuilderElement {
  id: string;
  type: ElementType;
  content: string; // texte ou JSON spécifique
  props: {
    align?: 'left' | 'center' | 'right' | 'justify';
    color?: string;
    fontSize?: string; // ex: 'text-base', 'text-2xl', 'text-4xl'
    fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold' | 'extrabold';
    buttonStyle?: 'primary' | 'secondary' | 'outline' | 'ghost';
    buttonLink?: string;
    buttonAction?: 'link' | 'open_popup' | 'scroll_to_section' | 'submit_form';
    imageUrl?: string;
    imageAlt?: string;
    videoProvider?: 'youtube' | 'vimeo' | 'hosted';
    videoUrl?: string;
    autoplay?: boolean;
    targetDate?: string; // pour countdown
    progressPct?: number; // pour progress_bar
    customClasses?: string;
  };
}

export interface BuilderColumn {
  id: string;
  width: number; // ex: 12 (pleine largeur), 6 (50%), 4 (33%), etc.
  elements: BuilderElement[];
}

export interface BuilderRow {
  id: string;
  columnsCount: 1 | 2 | 3 | 4 | 5 | 6;
  columns: BuilderColumn[];
  gap?: 'none' | 'sm' | 'md' | 'lg';
}

export interface BuilderSection {
  id: string;
  name?: string;
  width: 'full' | 'wide' | 'medium' | 'small';
  backgroundType: 'color' | 'image' | 'video' | 'gradient' | 'blur';
  backgroundColor?: string;
  backgroundImageUrl?: string;
  backgroundOpacity?: number; // 0 à 100
  gradientValue?: string;
  paddingY?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  isSticky?: boolean;
  rows: BuilderRow[];
}

export interface PageContentTree {
  version: 2;
  sections: BuilderSection[];
  globalStyles?: {
    primaryColor?: string;
    fontFamily?: string;
    backgroundColor?: string;
  };
}

export interface SeoMetadata {
  title: string;
  description: string;
  keywords: string;
  author: string;
  socialImage: string;
  canonicalUrl: string;
  language: string;
}

export interface SplitTestConfig {
  enabled: boolean;
  controlTrafficPct: number; // 0 à 100
}

export interface FunnelAiInput {
  businessName: string;
  industry: string;
  goal: string;
  kind?: 'FUNNEL' | 'WEBSITE' | 'STORE';
}

// Aliases for PageBuilder
export type PageSection = any;
export type PageRow = any;
export type PageColumn = any;
export type PageElement = any;
