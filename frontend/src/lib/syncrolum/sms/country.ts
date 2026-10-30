/**
 * Lightweight E.164 → ISO-3166 alpha-2 mapping for routing decisions.
 *
 * We only need to know the country of the destination number — not the carrier
 * — so a static prefix table is enough. The table is intentionally compact:
 * it covers Francophone Africa (our launch market) + the major OECD markets.
 * Add rows as needed; order from most-specific (longest prefix) to least.
 */

type Prefix = { prefix: string; country: string };

const PREFIXES: Prefix[] = [
  // Francophone + West Africa (longest prefixes first, same-cc disambiguated after)
  { prefix: '+221', country: 'SN' }, // Senegal
  { prefix: '+225', country: 'CI' }, // Côte d'Ivoire
  { prefix: '+223', country: 'ML' }, // Mali
  { prefix: '+226', country: 'BF' }, // Burkina Faso
  { prefix: '+227', country: 'NE' }, // Niger
  { prefix: '+228', country: 'TG' }, // Togo
  { prefix: '+229', country: 'BJ' }, // Benin
  { prefix: '+237', country: 'CM' }, // Cameroon
  { prefix: '+241', country: 'GA' }, // Gabon
  { prefix: '+242', country: 'CG' }, // Congo
  { prefix: '+243', country: 'CD' }, // DRC
  { prefix: '+261', country: 'MG' }, // Madagascar
  { prefix: '+212', country: 'MA' }, // Morocco
  { prefix: '+213', country: 'DZ' }, // Algeria
  { prefix: '+216', country: 'TN' }, // Tunisia
  { prefix: '+234', country: 'NG' }, // Nigeria
  { prefix: '+254', country: 'KE' }, // Kenya
  { prefix: '+27', country: 'ZA' }, // South Africa

  // Europe
  { prefix: '+33', country: 'FR' },
  { prefix: '+32', country: 'BE' },
  { prefix: '+41', country: 'CH' },
  { prefix: '+352', country: 'LU' },
  { prefix: '+39', country: 'IT' },
  { prefix: '+34', country: 'ES' },
  { prefix: '+351', country: 'PT' },
  { prefix: '+49', country: 'DE' },
  { prefix: '+31', country: 'NL' },
  { prefix: '+44', country: 'GB' },
  { prefix: '+353', country: 'IE' },

  // Americas
  { prefix: '+1', country: 'US' }, // US + Canada share +1; carrier-level only
];

/** Normalize to E.164 (adds `+` if missing, strips spaces/dashes/parens). */
export function normalizeE164(input: string): string | null {
  if (!input) return null;
  const cleaned = input.replace(/[\s\-().]/g, '');
  if (/^\+\d{6,16}$/.test(cleaned)) return cleaned;
  if (/^\d{6,16}$/.test(cleaned)) return `+${cleaned}`;
  return null;
}

/** Resolve ISO 3166 alpha-2 code from an E.164 number (nullable). */
export function detectCountry(e164: string): string | null {
  const n = normalizeE164(e164);
  if (!n) return null;
  for (const { prefix, country } of PREFIXES) {
    if (n.startsWith(prefix)) return country;
  }
  return null;
}

/** Country code → display label (for admin UI). */
export const COUNTRY_LABELS: Record<string, string> = {
  SN: 'Sénégal',
  CI: "Côte d'Ivoire",
  ML: 'Mali',
  BF: 'Burkina Faso',
  NE: 'Niger',
  TG: 'Togo',
  BJ: 'Bénin',
  CM: 'Cameroun',
  GA: 'Gabon',
  CG: 'Congo',
  CD: 'RD Congo',
  MG: 'Madagascar',
  MA: 'Maroc',
  DZ: 'Algérie',
  TN: 'Tunisie',
  NG: 'Nigéria',
  KE: 'Kenya',
  ZA: 'Afrique du Sud',
  FR: 'France',
  BE: 'Belgique',
  CH: 'Suisse',
  LU: 'Luxembourg',
  IT: 'Italie',
  ES: 'Espagne',
  PT: 'Portugal',
  DE: 'Allemagne',
  NL: 'Pays-Bas',
  GB: 'Royaume-Uni',
  IE: 'Irlande',
  US: 'États-Unis / Canada',
  DEFAULT: 'Par défaut (tous les autres pays)',
};

export function countryLabel(code: string): string {
  return COUNTRY_LABELS[code] ?? code;
}
