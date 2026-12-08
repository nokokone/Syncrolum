// src/types/subAccount.ts
export type BusinessSector =
  | 'general'
  | 'healthcare'
  | 'ecommerce'
  | 'agriculture_livestock'
  | 'hardware_store'
  | 'music_studio'
  | 'architecture';

export interface SubAccountContext {
  id: string;
  name: string;
  sector: BusinessSector;
  timezone: string;
}
