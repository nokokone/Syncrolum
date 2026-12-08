// src/types/socialAndSequences.ts
export type SocialChannel = 'FB' | 'IG' | 'TH' | 'LI' | 'X' | 'GBP' | 'PI' | 'TT';
export type SocialPostStatus = 'Programmé' | 'Publié' | 'En attente de validation' | 'Brouillon';
export type CalendarViewMode = 'month' | 'week' | 'queue';
export type TelemetryViewMode = 'waterfall' | 'table';

export interface SocialPostItem {
  id: string;
  slotNumber: string;
  dateLabel: string;
  timeLabel: string;
  relativeBadge: string;
  channels: SocialChannel[];
  status: SocialPostStatus;
  author: string;
  title: string;
  content: string;
  mediaLabel: string;
  aiVariant?: string;
  reachLabel: string;
}

export interface AutomatedSequenceItem {
  id: string;
  name: string;
  category: 'Nurturing & Onboarding' | 'Prise de RDV & Relance' | 'Réactivation & Rétention';
  triggerLabel: string;
  stepsSummary: string[];
  enrolledCount: number;
  openRate: string;
  conversionMetric: string;
  status: 'Actif' | 'En pause';
}

export interface WaterfallStepNode {
  stepOrder: number;
  code: string;
  title: string;
  inputCount: number;
  metricBadge: string;
  primaryBarPercent: number;
  primaryBarLabel: string;
  secondaryBarPercent?: number;
  secondaryBarLabel?: string;
  footerNote: string;
}

export interface SequenceExecutionTrace {
  traceId: string;
  contactId: string;
  dossierCode: string;
  patientName: string;
  contactHandle: string;
  timestampGmt: string;
  currentStep: string;
  actionNode: string;
  statusLabel: string;
  statusTone: 'success' | 'routing' | 'exit' | 'error';
  latencyMs: number;
  nextAction: string;
  rawPayload: Record<string, unknown>;
}
