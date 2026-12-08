// src/types/emailStudio.ts
export type CampaignStatus = 'Planifiée' | 'Envoyée' | 'En cours' | 'Brouillon';
export type TemplateCategory =
  | 'Prévention'
  | 'Prise de RDV'
  | 'Transactionnel'
  | 'Corporate B2B'
  | 'Urgences & Alertes'
  | 'Qualité & Avis'
  | 'Newsletter';

export interface EmailCampaignItem {
  id: string;
  name: string;
  subject: string;
  segment: string;
  domain: string;
  relayTag: string;
  status: CampaignStatus;
  recipients: number;
  recipientsLabel?: string;
  openRate: number | null;
  clickRate: number | null;
  conversionsLabel: string;
  scheduleLabel: string;
  crossChannelLinked?: boolean;
}

export interface EmailTemplateItem {
  id: string;
  title: string;
  category: TemplateCategory;
  badge?: string;
  description: string;
  campaignsCountLabel: string;
  openRate: string;
  htmlSizeKb: number;
  updatedLabel: string;
}

export interface DnsRecordItem {
  id: string;
  type: 'TXT (SPF)' | 'TXT (DKIM 2048)' | 'TXT (DMARC)' | 'CNAME' | 'MX';
  host: string;
  value: string;
  statusLabel: string;
  ttl: number;
  verified: boolean;
}

export interface SmtpBounceItem {
  id: string;
  timestamp: string;
  recipient: string;
  domain: string;
  smtpCode: string;
  bounceType: string;
  actionTaken: string;
  severity: 'hard' | 'soft';
  statusBadge: string;
}
