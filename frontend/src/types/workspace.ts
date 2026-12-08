// src/types/workspace.ts
export type SubAccountSector =
  | 'standard'
  | 'healthcare'
  | 'ecommerce'
  | 'livestock_agri'
  | 'hardware_retail'
  | 'music_creative'
  | 'architecture'
  | 'general'
  | 'agriculture_livestock'
  | 'hardware_store'
  | 'music_studio';

export interface ActiveSubAccount {
  id: string;
  name: string;
  sector: SubAccountSector;
  mlmEnabled?: boolean;
}
