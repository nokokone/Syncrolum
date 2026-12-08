// src/types/accountSwitcher.ts
import { SubAccountSector } from './workspace';

export interface WorkspaceAccount {
  id: string;
  code?: string;
  name: string;
  level: 'agency' | 'sub_account';
  sector: SubAccountSector;
  sectorLabel: string;
  timezone: string;
  isFavorite?: boolean;
  lastUsedLabel?: string;
  mlmEnabled?: boolean;
}

export interface CreateSubAccountInput {
  name: string;
  sector: SubAccountSector;
  timezone: string;
  mlmEnabled: boolean;
  setAsFavorite: boolean;
}
