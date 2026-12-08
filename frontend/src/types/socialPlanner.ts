// src/types/socialPlanner.ts

export type SocialNetwork = 'FB' | 'IG' | 'TH' | 'LI' | 'X' | 'GBP' | 'PI' | 'TT';

export type SocialPostStatus = 'Programmé' | 'En attente' | 'Brouillon' | 'Publié';

export type PostStatus = SocialPostStatus;

export type PlannerTab = 'planner' | 'intelligence' | 'alerts';

export type CalendarMode = 'queue' | 'week' | 'month';

export interface ScheduledSocialPost {
  id: string;
  slotLabel: string;
  dateText: string;
  timeText: string;
  timezone: string;
  channels: SocialNetwork[];
  status: SocialPostStatus;
  ownerName: string;
  ownerRole: string;
  title: string;
  excerpt: string;
  mediaSummary: string;
  linkedCampaign?: string;
}

export interface TrackedTopic {
  id: string;
  keyword: string;
  networks: SocialNetwork[];
  createdBy: string;
  createdDate: string;
  trendScore: string;
}

export interface TrendingItem {
  id: string;
  topic: string;
  source: string;
  volumeLabel: string;
}

export interface AlertRuleConfig {
  id: string;
  name: string;
  watchedMetricsLabel: string;
  sensitivity: 'balanced' | 'major' | 'minor' | string;
  frequency: 'Daily' | 'Weekly' | 'Monthly' | string;
  recipients: string;
  previewHeadline: string;
  previewMetricValue: string;
  previewDelta: string;
  previewDriver: string;
  previewQuote: string;
  active: boolean;
}
