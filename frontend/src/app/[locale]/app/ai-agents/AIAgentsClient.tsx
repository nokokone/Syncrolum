'use client';

// Library of ready-to-use AI prompts, grouped by business workflow. The MVP
// does NOT call an AI provider itself (no Anthropic/OpenAI key assumed) -
// each prompt is a template the user fills in and copies to the assistant
// of their choice (ChatGPT, Claude, Gemini, etc.). This keeps the feature
// usable even on the free tier and avoids billing surprises.

import { useMemo, useState } from 'react';
import AIAgentSettings from '@/components/ai/AIAgentSettings';
import KnowledgeBase from '@/components/ai/KnowledgeBase';
import AgentStudio from '@/components/ai/AgentStudio';
import AgentPlayground from '@/components/ai/AgentPlayground';
import {
  Sparkles,
  Bot,
  BrainCircuit,
  FlaskConical,
  Copy,
  Check,
  Search,
  MessageSquare,
  Mail,
  TrendingUp,
  Users,
  Megaphone,
  BookOpen,
  Target,
  FileText,
} from 'lucide-react';

type PromptCategory = 'sales' | 'marketing' | 'support' | 'content' | 'crm' | 'strategy';

type PromptTemplate = {
  id: string;
  category: PromptCategory;
  title: string;
  description: string;
  // {{placeholders}} get highlighted in the preview so the user knows what
  // to replace before copying.
  prompt: string;
};

const CATEGORY_META: Record<
  PromptCategory,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  sales: { label: 'Ventes', icon: TrendingUp, color: 'bg-emerald-100 text-emerald-700' },
  marketing: { label: 'Marketing', icon: Megaphone, color: 'bg-purple-100 text-purple-700' },
  support: { label: 'Support', icon: MessageSquare, color: 'bg-sky-100 text-sky-700' },
  content: { label: 'Contenu', icon: FileText, color: 'bg-amber-100 text-amber-700' },
  crm: { label: 'CRM', icon: Users, color: 'bg-indigo-100 text-indigo-700' },
  strategy: { label: 'Stratégie', icon: Target, color: 'bg-rose-100 text-rose-700' },
};

const PROMPTS: PromptTemplate[] = [
  {
    id: 'cold-email',
    category: 'sales',
    title: 'Email de prospection à froid',
    description: 'Un cold email court, personnalisé, qui demande 15 min.',
    prompt:
      'Tu es un expert de la prospection B2B. Écris-moi un email de prospection à froid pour {{secteur_cible}}, en français, qui :\n- fait moins de 120 mots\n- commence par une observation concrète sur leur entreprise (pas une flatterie générique)\n- présente notre produit {{produit}} en 1 phrase (bénéfice, pas features)\n- demande 15 minutes mardi ou jeudi\n- se termine par une signature courte\nÉvite les mots "parfait", "ravi", "n\'hésitez pas". Garde un ton humain, pas commercial.',
  },
  {
    id: 'followup',
    category: 'sales',
    title: "Relance d'un prospect silencieux",
    description: 'Relance après plusieurs jours sans réponse, sans être lourd.',
    prompt:
      'Je dois relancer {{nom_prospect}} de {{entreprise}} qui n\'a pas répondu depuis {{nombre_jours}} jours. Mon dernier message portait sur {{sujet_dernier_echange}}.\n\nÉcris une relance en français :\n- 3 lignes max\n- sans "petit up", "simple relance" ou "ping"\n- apporte une info nouvelle (une ressource, un cas client, une actu)\n- se termine par une question fermée (oui/non) ou propose explicitement d\'enterrer le dossier',
  },
  {
    id: 'objection',
    category: 'sales',
    title: 'Réponse à une objection "trop cher"',
    description: 'Argumentaire structuré face au prix.',
    prompt:
      "Un prospect me dit que notre produit {{produit}} est trop cher par rapport à {{concurrent}}. Notre prix est {{prix}}, le leur {{prix_concurrent}}.\n\nAide-moi à préparer une réponse écrite qui :\n- reconnaît l'objection sans la minimiser\n- compare la valeur, pas le prix (3 points différenciants concrets)\n- se termine par une question qui remet la conversation sur les besoins",
  },
  {
    id: 'launch-email',
    category: 'marketing',
    title: "Email d'annonce de nouveauté",
    description: 'Annonce engageante à envoyer à ta base email.',
    prompt:
      "Rédige un email d'annonce en français pour le lancement de {{nouveaute}}. Public cible : {{persona}}.\n\n- Objet : 2 versions, moins de 50 caractères chacune\n- Corps : 150 mots max, ton direct, bénéfice avant feature\n- 1 CTA unique vers {{url}}\n- Pas de \"nous avons le plaisir\", pas d'emoji feux d'artifice",
  },
  {
    id: 'social-posts',
    category: 'marketing',
    title: 'Série de 5 posts LinkedIn',
    description: '5 angles différents sur ton offre, prêts à poster.',
    prompt:
      'Je vends {{produit_ou_service}} à {{cible}}.\n\nGénère 5 posts LinkedIn en français, un par jour pendant une semaine. Chaque post :\n- commence par un hook accrocheur (1 ligne qui coupe le scroll)\n- raconte une histoire ou donne un conseil pratique\n- fait moins de 1300 caractères\n- se termine par une question ouverte\n- un seul CTA léger, pas de vente dure\n\nVarie les angles : témoignage client, échec appris, conseil contre-intuitif, mini étude de cas, question provocante.',
  },
  {
    id: 'ad-headlines',
    category: 'marketing',
    title: '10 variantes de titres publicitaires',
    description: 'Titres Meta/Google Ads à tester en A/B.',
    prompt:
      'Génère 10 titres publicitaires en français pour {{produit}}, cible {{persona}}, bénéfice principal : {{benefice}}.\n\n- Chaque titre : moins de 60 caractères\n- Alterne angles : urgence, curiosité, bénéfice chiffré, question, preuve sociale\n- Classe-les du plus prometteur au moins prometteur',
  },
  {
    id: 'support-reply',
    category: 'support',
    title: 'Réponse à un client mécontent',
    description: 'Réponse empathique et constructive.',
    prompt:
      'Un client m\'écrit, mécontent. Voici son message :\n\n"""\n{{message_client}}\n"""\n\nRédige ma réponse en français :\n- commence par reconnaître ce qu\'il ressent (pas une excuse plate)\n- rappelle factuellement ce qui s\'est passé\n- propose une action concrète maintenant\n- propose une mesure pour éviter que ça se reproduise\n- ton humain, pas corporate',
  },
  {
    id: 'faq-draft',
    category: 'support',
    title: "Brouillon d'article FAQ",
    description: 'Article clair sur une question fréquente.',
    prompt:
      'Rédige un article FAQ en français qui répond à : "{{question}}".\n\nStructure :\n- Réponse courte en 2 lignes au tout début\n- Détails en sections courtes avec des sous-titres (H3)\n- 1 exemple concret\n- "Pour aller plus loin" avec 2-3 liens à placer (je mettrai les URLs)\n\nMax 500 mots. Ton pédagogique.',
  },
  {
    id: 'blog-outline',
    category: 'content',
    title: "Plan détaillé d'article de blog",
    description: 'Plan SEO-friendly pour un article de 1500 mots.',
    prompt:
      'Je veux écrire un article de blog en français sur "{{sujet}}". Cible : {{persona}}. Mot-clé principal : {{motcle}}.\n\nGénère un plan détaillé :\n- Titre (3 variantes, un seul mot-clé par titre)\n- Meta description (155 caractères)\n- Introduction (2 angles possibles)\n- 5 à 7 sections H2 avec 2-3 H3 chacun\n- Conclusion avec CTA\n- 5 questions à mettre en FAQ en bas de page',
  },
  {
    id: 'video-script',
    category: 'content',
    title: 'Script de vidéo courte (90 secondes)',
    description: 'Script découpé par plan pour Reels / Shorts.',
    prompt:
      "Écris un script de vidéo verticale de 90 secondes en français sur {{sujet}}. Cible : {{persona}}.\n\nFormat :\n- Hook (0-3s) : ce qu'on dit face caméra\n- Développement (3-70s) : découpé en 4-5 plans, chaque plan a sa phrase et une indication visuelle\n- CTA (70-90s)\n- Caption Instagram/TikTok sous la vidéo (3 lignes + 10 hashtags pertinents)",
  },
  {
    id: 'contact-summary',
    category: 'crm',
    title: 'Résumer un fil de discussion client',
    description: 'Synthèse rapide des échanges avec un prospect.',
    prompt:
      'Voici tous les échanges email avec le prospect {{nom}} de {{entreprise}} depuis {{date_debut}} :\n\n"""\n{{coller_les_emails}}\n"""\n\nFais-moi une synthèse en 10 lignes max :\n- Besoin principal\n- Budget / timing si mentionnés\n- Objections identifiées\n- Prochaine action à faire de mon côté',
  },
  {
    id: 'lead-score',
    category: 'crm',
    title: 'Scorer un lead entrant',
    description: "Évaluation rapide de la qualité d'un prospect.",
    prompt:
      'Un lead vient d\'arriver via mon formulaire. Infos :\n- Entreprise : {{entreprise}}\n- Secteur : {{secteur}}\n- Taille : {{taille}}\n- Pays : {{pays}}\n- Message laissé : "{{message}}"\n\nMon ICP (profil client idéal) : {{description_ICP}}.\n\nDonne-moi :\n- Un score sur 10 (justifié en 2 lignes)\n- 3 questions clés à poser lors du premier appel\n- Ma meilleure accroche d\'intro pour ce profil',
  },
  {
    id: 'swot',
    category: 'strategy',
    title: 'Analyse SWOT express',
    description: 'Forces/Faiblesses/Opportunités/Menaces structurées.',
    prompt:
      'Fais une analyse SWOT de mon entreprise {{nom_entreprise}} qui fait {{activite}} sur le marché {{marche_geo}}.\n\nContexte :\n{{contexte_libre}}\n\nFormat : tableau 4 colonnes (Forces, Faiblesses, Opportunités, Menaces), 4 à 5 points par colonne, factuel et actionnable (pas de "l\'équipe est passionnée").',
  },
  {
    id: 'pitch-deck',
    category: 'strategy',
    title: 'Structure de pitch deck (10 slides)',
    description: 'Plan de deck investisseurs ou commercial.',
    prompt:
      'Je prépare un pitch deck pour {{objectif_du_pitch}} (ex: levée de fonds, partenariat, vente B2B). Mon entreprise : {{description_courte}}.\n\nDonne-moi la structure de 10 slides avec :\n- Le titre de chaque slide\n- Les 3 bullet points clés à mettre dedans\n- 1 statistique ou visuel à inclure si pertinent\n\nStyle : punchy, concret, orienté résultats.',
  },
  {
    id: 'competitor-breakdown',
    category: 'strategy',
    title: "Analyse d'un concurrent",
    description: 'Décortique un concurrent et trouve les angles pour te différencier.',
    prompt:
      "Mon concurrent principal est {{concurrent}} ({{url_concurrent}}). Je vends {{mon_produit}}.\n\nFais-moi :\n- Positionnement perçu du concurrent (en 3 lignes)\n- Son offre : ce qu'il met en avant / ce qu'il cache\n- Son public cible probable\n- 3 angles concrets sur lesquels je peux me différencier\n- 3 messages marketing que je peux reprendre immédiatement",
  },
];

export function AIAgentsClient() {
  const [activeTab, setActiveTab] = useState<'knowledge' | 'studio' | 'playground' | 'library'>('knowledge');
  const [category, setCategory] = useState<PromptCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PROMPTS.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.prompt.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  async function copyPrompt(p: PromptTemplate) {
    try {
      await navigator.clipboard.writeText(p.prompt);
      setCopiedId(p.id);
      window.setTimeout(() => setCopiedId((id) => (id === p.id ? null : id)), 1800);
    } catch {
      /* silent */
    }
  }

  const categories: Array<PromptCategory | 'all'> = [
    'all',
    ...(Object.keys(CATEGORY_META) as PromptCategory[]),
  ];

  return (
    <div className="p-4 sm:p-8 space-y-6">
      {/* Navigation Onglets : 3 Espaces V2 + Bibliothèque de Prompts */}
      <div className="flex border-b border-gray-200 gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('knowledge')}
          className={`flex items-center gap-2 px-4 py-3 font-bold text-sm border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'knowledge'
              ? 'border-purple-600 text-purple-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <BrainCircuit size={18} /> 1. Base de Connaissances (RAG Multi-Sources)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('studio')}
          className={`flex items-center gap-2 px-4 py-3 font-bold text-sm border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'studio'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Bot size={18} /> 2. Studio d'Agents IA
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('playground')}
          className={`flex items-center gap-2 px-4 py-3 font-bold text-sm border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'playground'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <FlaskConical size={18} /> 3. Laboratoire &amp; Supervision (Playground)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('library')}
          className={`flex items-center gap-2 px-4 py-3 font-bold text-sm border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'library'
              ? 'border-amber-600 text-amber-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Sparkles size={18} /> 4. Bibliothèque de Prompts ({PROMPTS.length})
        </button>
      </div>

      {activeTab === 'knowledge' && <KnowledgeBase embedded />}

      {activeTab === 'studio' && <AgentStudio embedded />}

      {activeTab === 'playground' && <AgentPlayground embedded />}

      {activeTab === 'library' && (
        <div className="space-y-6">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-purple-700 text-white shadow-lg">
          <Sparkles className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Agents IA — Bibliothèque de prompts</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-600">
            15 prompts prêts à l'emploi pour vos tâches commerciales, marketing et support.
            Remplacez les{' '}
            <code className="rounded bg-ink-100 px-1 py-0.5 text-xs">{'{{placeholders}}'}</code>,
            copiez, et collez dans ChatGPT, Claude ou l'IA de votre choix.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            type="text"
            className="w-full rounded-xl border border-ink-200 bg-white py-2 pl-10 pr-4 text-sm text-ink-900 placeholder:text-ink-400 placeholder:opacity-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            placeholder="Rechercher un prompt..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {categories.map((c) => {
          const meta = c === 'all' ? null : CATEGORY_META[c];
          const label = c === 'all' ? `Tout (${PROMPTS.length})` : meta?.label;
          const Icon = meta?.icon ?? BookOpen;
          const sel = category === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                sel
                  ? 'bg-ink-900 text-white'
                  : 'bg-white text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-ink-300 bg-ink-50 p-10 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-ink-400" />
          <p className="mt-4 text-sm font-medium text-ink-900">Aucun prompt trouvé</p>
          <p className="mt-1 text-sm text-ink-600">
            Essayez un autre mot-clé ou changez de catégorie.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">
          {filtered.map((p) => {
            const meta = CATEGORY_META[p.category];
            const CatIcon = meta.icon;
            return (
              <li key={p.id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.color}`}
                      >
                        <CatIcon className="h-3 w-3" />
                        {meta.label}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-ink-900">{p.title}</h3>
                    <p className="mt-1 text-sm text-ink-600">{p.description}</p>
                  </div>
                </div>
                <pre className="mt-4 max-h-56 flex-1 overflow-y-auto rounded-lg bg-ink-50 p-3 text-xs text-ink-800 whitespace-pre-wrap font-mono">
                  {highlightPlaceholders(p.prompt)}
                </pre>
                <button
                  type="button"
                  onClick={() => copyPrompt(p)}
                  className="btn btn-secondary mt-3 self-start"
                >
                  {copiedId === p.id ? (
                    <>
                      <Check className="h-4 w-4 text-success" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copier le prompt
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-10 rounded-xl border border-brand-200 bg-brand-50/60 p-5 text-sm text-ink-700">
        <p className="font-semibold text-ink-900">
          <Mail className="mr-1 inline h-4 w-4 align-text-bottom text-brand-700" />
          Astuce pour utiliser ces prompts
        </p>
        <p className="mt-2">
          Collez le prompt dans l'IA de votre choix (ChatGPT, Claude, Gemini…), remplacez les{' '}
          <code className="rounded bg-white px-1 py-0.5 text-xs">{'{{...}}'}</code> par vos infos,
          et affinez par itérations : "fais plus court", "ton plus direct", "ajoute une
          statistique"…
        </p>
          </div>
        </div>
      )}
    </div>
  );
}

// Render the prompt with {{placeholders}} wrapped in a distinct span so the
// user visually sees what to replace. We split-and-rejoin instead of
// dangerouslySetInnerHTML to keep this safe.
function highlightPlaceholders(prompt: string): React.ReactNode {
  const parts = prompt.split(/(\{\{[^}]+\}\})/g);
  return parts.map((part, i) =>
    /^\{\{[^}]+\}\}$/.test(part) ? (
      <span key={i} className="rounded bg-brand-100 px-1 py-0.5 text-brand-800">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}
