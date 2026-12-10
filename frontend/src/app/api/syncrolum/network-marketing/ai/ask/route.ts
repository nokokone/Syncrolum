export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { makeRequestContext, withRequestContext } from '@/lib/server/observability/request-context';
import { requireMlmUserAndOrg, jsonError } from '../../_helpers';

// Dialect catalogue shared with the client. Keep in sync with
// RezoBrainStation DIALECTS in the frontend.
export const DIALECT_IDS = [
  'fr-ci',
  'bao',
  'dio',
  'bam',
  'wol',
  'moo',
  'fon',
  'ewe',
  'lin',
  'pid',
] as const;
export type DialectId = (typeof DIALECT_IDS)[number];

export const VOICE_IDS = ['serge', 'aicha', 'habib', 'clarisse'] as const;
export type VoiceId = (typeof VOICE_IDS)[number];

interface DialectMeta {
  id: DialectId;
  shortName: string;
  region: string;
}

interface VoiceMeta {
  id: VoiceId;
  name: string;
  tone: string;
}

const DIALECTS: readonly DialectMeta[] = [
  { id: 'fr-ci', shortName: 'Français ivoirien', region: 'Abidjan, Bouaké, Cocody' },
  { id: 'bao', shortName: 'Baoulé', region: 'Centre CI · Yamoussoukro' },
  { id: 'dio', shortName: 'Dioula / Jula', region: 'Mali, Burkina, Nord CI' },
  { id: 'bam', shortName: 'Bambara', region: 'Bamako, Kati, Koulikoro' },
  { id: 'wol', shortName: 'Wolof', region: 'Dakar, Pikine, Thiès' },
  { id: 'moo', shortName: 'Mooré', region: 'Ouagadougou, Bobo-Dioulasso' },
  { id: 'fon', shortName: 'Fon', region: 'Cotonou, Porto-Novo' },
  { id: 'ewe', shortName: 'Éwé', region: 'Lomé, Kpalimé' },
  { id: 'lin', shortName: 'Lingala', region: 'Kinshasa, Brazzaville' },
  { id: 'pid', shortName: 'Pidgin camerounais', region: 'Douala, Yaoundé' },
];

const VOICES: readonly VoiceMeta[] = [
  { id: 'serge', name: 'Serge Kouassi', tone: 'Confiance Abidjan' },
  { id: 'aicha', name: 'Aïcha Diallo', tone: 'Teranga Dakar' },
  { id: 'habib', name: 'Habib Touré', tone: 'Fraternel Bamako' },
  { id: 'clarisse', name: 'Clarisse Ahouansou', tone: 'Posé Cotonou' },
];

const AskSchema = z.object({
  objection: z.string().trim().min(5).max(1000),
  dialectId: z.enum(DIALECT_IDS as unknown as [DialectId, ...DialectId[]]).optional(),
  voiceId: z.enum(VOICE_IDS as unknown as [VoiceId, ...VoiceId[]]).optional(),
});

export interface ScriptBlockDTO {
  phase: 'feel' | 'felt' | 'found';
  label: string;
  text: string;
}

export interface AskAiResponse {
  ok: true;
  dialect: DialectMeta;
  voice: VoiceMeta;
  script: ScriptBlockDTO[];
  generatedAt: string;
}

function buildScript(objection: string, dialect: DialectMeta, voice: VoiceMeta): ScriptBlockDTO[] {
  const clean = objection.trim().replace(/\s+/g, ' ');
  const shortObj = clean.length > 80 ? `${clean.slice(0, 77)}…` : clean;
  const firstCity = dialect.region.split(',')[0]?.trim() ?? dialect.region;
  return [
    {
      phase: 'feel',
      label: 'Feel · Empathie · ton empathique',
      text: `${voice.name} : Je comprends parfaitement ce que tu ressens — « ${shortObj} ». C'est exactement ce que Habib Touré, un sous-agent de Yopougon, me disait il y a trois mois. Pause 1 s.`,
    },
    {
      phase: 'felt',
      label: 'Felt · Exemple similaire · ton confident',
      text: `Beaucoup ont ressenti la même chose, en ${dialect.shortName}. Fatou à ${firstCity} m'a envoyé exactement ce message en octobre. Elle pensait aussi ne pas avoir le temps. Pause 0.5 s.`,
    },
    {
      phase: 'found',
      label: 'Found · Solution découverte · ton signature',
      text: `Et pourtant, elle a découvert que RezoFlow prend seulement 30 min par jour, automatise les relances WhatsApp et lui a rapporté 75 000 FCFA en 14 jours. On regarde ça ensemble ce soir en vocal à 19 h ?`,
    },
  ];
}

export async function POST(req: NextRequest): Promise<Response> {
  const ctx = makeRequestContext(req.headers);
  return withRequestContext(ctx, async () => {
    const auth = await requireMlmUserAndOrg(req);
    if (auth instanceof NextResponse) return auth;

    const body = await req.json().catch(() => null);
    const parsed = AskSchema.safeParse(body);
    if (!parsed.success) return jsonError('VALIDATION_FAILED', 400);

    const dialect = DIALECTS.find((d) => d.id === parsed.data.dialectId) ?? DIALECTS[0]!;
    const voice = VOICES.find((v) => v.id === parsed.data.voiceId) ?? VOICES[0]!;

    const script = buildScript(parsed.data.objection, dialect, voice);

    const response: AskAiResponse = {
      ok: true,
      dialect,
      voice,
      script,
      generatedAt: new Date().toISOString(),
    };
    return NextResponse.json(response);
  });
}
