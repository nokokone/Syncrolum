// src/config/sectorPresets.ts
import { BusinessSector, SubAccountContext } from '@/types/subAccount';

export const DEFAULT_SUB_ACCOUNT: SubAccountContext = {
  id: 'SUB-8821',
  name: 'Espace Principal',
  sector: 'general',
  timezone: 'GMT+0',
};

const CANONICAL_SECTOR_LABELS: Record<string, string> = {
  standard: 'Standard (Tous métiers)',
  healthcare: 'Santé & Clinique',
  ecommerce: 'E-commerce & Boutique',
  livestock_agri: 'Agriculture & Élevage',
  hardware_retail: 'Quincaillerie & Matériaux',
  music_creative: 'Musique & Création',
  architecture: 'Architecture & BTP',
};

export const SECTOR_LABELS: Record<string, string> = new Proxy(CANONICAL_SECTOR_LABELS, {
  get(target, prop: string) {
    if (prop in target) return target[prop];
    if (prop === 'general') return target.standard;
    if (prop === 'agriculture_livestock') return target.livestock_agri;
    if (prop === 'hardware_store') return target.hardware_retail;
    if (prop === 'music_studio') return target.music_creative;
    return target[prop];
  },
});

export const SECTOR_OPTIONS = [
  { value: 'standard', label: 'Standard (Tous métiers)' },
  { value: 'healthcare', label: 'Santé & Clinique' },
  { value: 'ecommerce', label: 'E-commerce & Boutique' },
  { value: 'livestock_agri', label: 'Agriculture & Élevage' },
  { value: 'hardware_retail', label: 'Quincaillerie & Matériaux' },
  { value: 'music_creative', label: 'Musique & Création' },
  { value: 'architecture', label: 'Architecture & BTP' },
];

export function getSectorCopy(sector: BusinessSector) {
  if (sector === 'healthcare') {
    return {
      audienceLabel: 'Patients & Contacts',
      bookingCta: 'Confirmer le rendez-vous',
      defaultPostTitle: 'Ouverture des créneaux de consultation',
      defaultPostExcerpt: 'Prise de rendez-vous et suivi des demandes en ligne.',
    };
  }

  return {
    audienceLabel: 'Contacts & Clients',
    bookingCta: 'Confirmer la réservation',
    defaultPostTitle: 'Nouvelle publication — Offres & actualités',
    defaultPostExcerpt:
      'Partagez vos nouveautés, promotions, disponibilités et conseils à votre audience.',
  };
}
