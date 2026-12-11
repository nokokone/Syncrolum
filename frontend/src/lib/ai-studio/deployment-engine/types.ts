/**
 * SYNCROLUM AI STUDIO — Deployment Engine Types
 * Types stricts pour la vérification pré-vol, la publication, le versionnement et les domaines personnalisés.
 */

export type CheckItemLevel = 'blocker' | 'warning' | 'info';
export type CheckItemCategory =
  | 'structure'
  | 'code'
  | 'links'
  | 'integrations'
  | 'seo'
  | 'responsive';

export interface CheckItem {
  id: string;
  level: CheckItemLevel;
  category: CheckItemCategory;
  title: string;
  message: string;
  fixSuggestion?: string | undefined;
}

export interface PreflightCheckResult {
  ok: boolean;
  score: number; // 0 à 100
  blockers: CheckItem[];
  warnings: CheckItem[];
  passed: CheckItem[];
  summary: string;
}

export interface DeploymentSnapshotPage {
  id: string;
  title: string;
  slug: string;
  path: string;
  isHomePage: boolean;
  order: number;
  layoutTreeJson: any;
  contentJson?: any;
  seoTitle?: string | undefined;
  seoDescription?: string | undefined;
  seoMetaJson?: any;
  customCss?: string | undefined;
}

export interface DeploymentSnapshotFile {
  path: string;
  content: string;
  fileType: string;
  language?: string | undefined;
}

export interface DeploymentSnapshotIntegration {
  provider: string;
  category: string;
  name: string;
  isEnabled: boolean;
  config: any;
}

export interface DeploymentSnapshot {
  projectId: string;
  projectSlug: string;
  projectName: string;
  projectType: string;
  designDna: any;
  pages: DeploymentSnapshotPage[];
  files: DeploymentSnapshotFile[];
  integrations: DeploymentSnapshotIntegration[];
  createdAt: string;
  versionNumber: number;
}

export type DeploymentStatus = 'BUILDING' | 'LIVE' | 'ROLLED_BACK' | 'UNPUBLISHED' | 'FAILED';

export interface DeploymentDTO {
  id: string;
  projectId: string;
  versionId?: string | null | undefined;
  versionNumber: number;
  environment: string;
  status: DeploymentStatus;
  publicSlug: string;
  publicUrl: string;
  publishedByUserId?: string | null | undefined;
  publishedAt: string;
  unpublishedAt?: string | null | undefined;
  createdAt: string;
  pageCount: number;
  fileCount: number;
}

export type DomainStatus = 'PENDING_DNS' | 'VERIFIED' | 'SSL_ACTIVE' | 'ERROR';

export interface DnsRecordInstruction {
  type: 'CNAME' | 'TXT';
  host: string;
  value: string;
  purpose: string;
}

export interface DomainDTO {
  id: string;
  projectId: string;
  hostname: string;
  verificationToken: string;
  status: DomainStatus;
  sslEnabled: boolean;
  lastCheckedAt?: string | null | undefined;
  lastError?: string | null | undefined;
  createdAt: string;
  dnsRecords: DnsRecordInstruction[];
}

export interface DomainVerificationResult {
  success: boolean;
  status: DomainStatus;
  message: string;
  cnameMatches: boolean;
  txtMatches: boolean;
  detectedCname?: string | undefined;
  detectedTxt?: string[] | undefined;
}
