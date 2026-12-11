'use client';

import { useState } from 'react';
import {
  Sparkles,
  Link as LinkIcon,
  Mail,
  MessageSquare,
  Smartphone,
  QrCode,
  ShieldAlert,
  Puzzle,
  Copy,
  Check,
  ExternalLink,
  Download,
  Printer,
  Save,
  Loader2,
  AlertCircle,
  Clock,
  RotateCw,
} from 'lucide-react';
import { api } from '@/lib/api';

interface SettingsData {
  invitesMonthlyGoal: number;
  reviewLinkSlug: string;
  externalReviewUrl: string | null;
  emailEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  sendDelay: 'IMMEDIATELY' | '1_HOUR' | '24_HOURS' | '3_DAYS';
  repeatInterval: 'NONE' | '3_DAYS' | '7_DAYS' | '14_DAYS';
  maxRetries: number;
  reviewsAiMode: 'OFF' | 'SUGGESTIVE' | 'AUTO_PILOT';
  reviewsAiTone: 'PROFESSIONAL' | 'FRIENDLY' | 'CONCISE';
  spamFilterEnabled: boolean;
  gbpConnected: boolean;
}

interface TemplateItem {
  id: string;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  name: string;
  subject: string | null;
  bodyHtml: string;
  isDefault: boolean;
}

interface Props {
  settings: SettingsData;
  templates: TemplateItem[];
  organizationName: string;
  loading: boolean;
  onReload: () => void;
}

export function SettingsTab({ settings, templates, organizationName, loading, onReload }: Props) {
  const [activeSection, setActiveSection] = useState<
    'ai' | 'link' | 'email' | 'whatsapp' | 'sms' | 'qrcode' | 'spam' | 'integrations'
  >('ai');

  // Form states
  const [form, setForm] = useState<SettingsData>({ ...settings });
  const [copiedLink, setCopiedLink] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successToast, setSuccessToast] = useState(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  // QR Code data
  const [qrPngUrl, setQrPngUrl] = useState<string>('');

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://app.syncrolum.com';
  const publicReviewUrl = `${origin}/t/${form.reviewLinkSlug}`;

  async function handleSaveSettings(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setSaving(true);
    setErrorToast(null);
    try {
      await api('/api/syncrolum/reputation/settings', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      setSuccessToast(true);
      setTimeout(() => setSuccessToast(false), 3000);
      onReload();
    } catch (err: unknown) {
      setErrorToast(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  }

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  const sections = [
    { id: 'ai', label: 'Avis IA', icon: Sparkles },
    { id: 'link', label: 'Lien d’avis & Collecte', icon: LinkIcon },
    { id: 'email', label: 'Demandes Email', icon: Mail },
    { id: 'whatsapp', label: 'Demandes WhatsApp', icon: MessageSquare },
    { id: 'sms', label: 'Demandes SMS', icon: Smartphone },
    { id: 'qrcode', label: 'QR Code d’avis', icon: QrCode },
    { id: 'spam', label: 'Avis indésirables', icon: ShieldAlert },
    { id: 'integrations', label: 'Intégrations', icon: Puzzle },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
      {/* Menu Latéral Interne (8 sections) */}
      <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200 p-2 shadow-sm space-y-1">
        <div className="px-3 py-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
          Paramètres de réputation
        </div>
        {sections.map((sec) => {
          const Icon = sec.icon;
          const isActive = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id as typeof activeSection)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-teal-50 text-teal-800 border border-teal-200 shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* Panneau de Contenu de la section active */}
      <div className="md:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
        {errorToast && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorToast}</span>
          </div>
        )}
        {successToast && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
            <Check className="w-4 h-4 flex-shrink-0 text-emerald-600" />
            <span>Paramètres enregistrés avec succès.</span>
          </div>
        )}

        {/* 1. Avis IA */}
        {activeSection === 'ai' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Intelligence Artificielle & Avis IA
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatisez l'analyse de sentiment et la génération de réponses personnalisées aux
                avis de vos clients.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Mode de fonctionnement IA
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'SUGGESTIVE',
                      title: 'Suggestif (Recommandé)',
                      desc: 'L’IA propose une réponse que vous validez d’un clic.',
                    },
                    {
                      id: 'AUTO_PILOT',
                      title: 'Pilote automatique',
                      desc: 'Publication automatique des réponses aux avis 5 étoiles.',
                    },
                    {
                      id: 'OFF',
                      title: 'Désactivé',
                      desc: 'Toutes les réponses sont rédigées 100% manuellement.',
                    },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setForm({ ...form, reviewsAiMode: m.id as SettingsData['reviewsAiMode'] })
                      }
                      className={`p-3.5 rounded-xl border text-left transition-all ${
                        form.reviewsAiMode === m.id
                          ? 'border-teal-600 bg-teal-50/60 ring-1 ring-teal-600 text-teal-950'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="font-bold text-xs">{m.title}</div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{m.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Ton rédactionnel des réponses
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'PROFESSIONAL', label: 'Professionnel & Soigné' },
                    { id: 'FRIENDLY', label: 'Chaleureux & Amical' },
                    { id: 'CONCISE', label: 'Concis & Direct' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setForm({ ...form, reviewsAiTone: t.id as SettingsData['reviewsAiTone'] })
                      }
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                        form.reviewsAiTone === t.id
                          ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. Lien d'avis */}
        {activeSection === 'link' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Lien d'avis & Page de collecte publique
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Votre lien exclusif Syncrolum permet à vos clients de déposer un avis en 30 secondes
                sans inscription préalable.
              </p>
            </div>

            {/* Carte Préservation de l'existant Syncrolum /t/[slug] */}
            <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/60 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-teal-900 uppercase tracking-wider">
                  Votre page de collecte publique Syncrolum
                </span>
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                  Active & Accessible
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={publicReviewUrl}
                  className="flex-1 px-3 py-2 text-xs font-mono rounded-lg border border-teal-200 bg-white text-teal-950 select-all"
                />
                <button
                  type="button"
                  onClick={() => copy(publicReviewUrl)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-colors"
                >
                  {copiedLink ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedLink ? 'Copié' : 'Copier'}
                </button>
                <a
                  href={publicReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-teal-700 hover:bg-teal-100 rounded-lg transition-colors"
                  title="Ouvrir dans un nouvel onglet"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Identifiant personnalisé (Slug du lien)
                </label>
                <div className="flex items-center">
                  <span className="px-3 py-2 text-xs bg-slate-100 border border-r-0 border-slate-300 rounded-l-lg text-slate-500 font-mono">
                    {origin}/t/
                  </span>
                  <input
                    type="text"
                    value={form.reviewLinkSlug}
                    onChange={(e) => setForm({ ...form, reviewLinkSlug: e.target.value })}
                    className="flex-1 px-3 py-2 text-xs font-mono rounded-r-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Redirection externe optionnelle (ex. Fiche Google Business directe)
                </label>
                <input
                  type="url"
                  value={form.externalReviewUrl || ''}
                  onChange={(e) => setForm({ ...form, externalReviewUrl: e.target.value })}
                  placeholder="https://g.page/r/..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Si renseigné, vos invitations redirigeront vos clients vers ce lien au lieu du
                  formulaire Syncrolum.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Objectif mensuel d'invitations
                </label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={form.invitesMonthlyGoal}
                  onChange={(e) =>
                    setForm({ ...form, invitesMonthlyGoal: parseInt(e.target.value, 10) || 20 })
                  }
                  className="w-32 px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* 3. Demandes Email */}
        {activeSection === 'email' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Demandes d'avis par Email</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Expédition via Resend avec taux de délivrabilité optimisé et entêtes
                  List-Unsubscribe conformes.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.emailEnabled}
                  onChange={(e) => setForm({ ...form, emailEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600" />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Délai d'envoi après prestation
                </label>
                <select
                  value={form.sendDelay}
                  onChange={(e) =>
                    setForm({ ...form, sendDelay: e.target.value as SettingsData['sendDelay'] })
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-teal-500"
                >
                  <option value="IMMEDIATELY">Immédiatement</option>
                  <option value="1_HOUR">1 heure après</option>
                  <option value="24_HOURS">24 heures après (Recommandé)</option>
                  <option value="3_DAYS">3 jours après</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Relance automatique si non cliqué
                </label>
                <select
                  value={form.repeatInterval}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      repeatInterval: e.target.value as SettingsData['repeatInterval'],
                    })
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:ring-2 focus:ring-teal-500"
                >
                  <option value="NONE">Aucune relance</option>
                  <option value="3_DAYS">Relancer après 3 jours</option>
                  <option value="7_DAYS">Relancer après 7 jours (Recommandé)</option>
                  <option value="14_DAYS">Relancer après 14 jours</option>
                </select>
              </div>
            </div>

            {/* Modèle Email par défaut */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Variables dynamiques disponibles dans vos modèles :
              </span>
              <div className="flex flex-wrap gap-2 text-[11px] font-mono text-teal-800">
                <span className="bg-white border border-teal-200 px-2 py-0.5 rounded">
                  {'{{contact.name}}'}
                </span>
                <span className="bg-white border border-teal-200 px-2 py-0.5 rounded">
                  {'{{location.name}}'}
                </span>
                <span className="bg-white border border-teal-200 px-2 py-0.5 rounded">
                  {'{{review.url}}'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 4. Demandes WhatsApp */}
        {activeSection === 'whatsapp' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Demandes d'avis par WhatsApp</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Le canal avec le plus fort taux d'ouverture (jusqu'à 98% d'ouverture en moins de
                  10 minutes).
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.whatsappEnabled}
                  onChange={(e) => setForm({ ...form, whatsappEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
              </label>
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
              <span className="text-xs font-bold text-emerald-950">
                Statut du connecteur WhatsApp
              </span>
              <p className="text-xs text-emerald-900 leading-relaxed">
                Connecté via la passerelle WaSender de votre sous-compte. Les messages sont expédiés
                automatiquement avec votre numéro professionnel.
              </p>
            </div>
          </div>
        )}

        {/* 5. Demandes SMS */}
        {activeSection === 'sms' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Demandes d'avis par SMS</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Envoi direct sur le mobile de vos clients avec lien court traqué.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.smsEnabled}
                  onChange={(e) => setForm({ ...form, smsEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600" />
              </label>
            </div>
          </div>
        )}

        {/* 6. QR Code d'avis */}
        {activeSection === 'qrcode' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                QR Code d'avis pour comptoir & flyers
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Placez ce QR code sur vos comptoirs, tables, factures ou vitrines pour récolter des
                avis en direct.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 p-6 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="w-48 h-48 bg-white rounded-2xl border border-slate-200 p-3 shadow-md flex items-center justify-center">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(
                    publicReviewUrl,
                  )}&size=300x300&color=0d9488&bgcolor=ffffff`}
                  alt="QR Code d'avis"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="space-y-3 text-center sm:text-left">
                <h4 className="font-bold text-sm text-slate-900">Scannez pour laisser un avis</h4>
                <p className="text-xs text-slate-500 max-w-sm">
                  Pointe vers : <span className="font-mono text-teal-700">{publicReviewUrl}</span>
                </p>

                <div className="flex flex-wrap gap-2 pt-2 justify-center sm:justify-start">
                  <a
                    href={`https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(
                      publicReviewUrl,
                    )}&size=600x600&color=0d9488&bgcolor=ffffff&format=png`}
                    download="qrcode-avis-syncrolum.png"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Télécharger en PNG (HD)
                  </a>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Imprimer chevalet
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 7. Avis indésirables */}
        {activeSection === 'spam' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Filtre anti-spam & avis indésirables
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Bloquez automatiquement les soumissions suspectes, robots et contenus offensants.
              </p>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200">
              <div>
                <div className="font-bold text-xs text-slate-900">
                  Filtrage strict par IP & mots-clés
                </div>
                <div className="text-[11px] text-slate-500">
                  Limite à 5 soumissions par heure par visiteur et bloque les propos injurieux.
                </div>
              </div>
              <input
                type="checkbox"
                checked={form.spamFilterEnabled}
                onChange={(e) => setForm({ ...form, spamFilterEnabled: e.target.checked })}
                className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
              />
            </div>
          </div>
        )}

        {/* 8. Intégrations */}
        {activeSection === 'integrations' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">Intégrations de l'écosystème</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Reliez vos avis à vos tunnels de vente, automatisations marketing et formulaires.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Sites & Tunnels de vente Syncrolum
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Insérez le bloc Témoignages natif dans vos pages en 1 clic.
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                  Actif
                </span>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Automatisations & Workflows
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Déclenchez une demande d'avis automatique après conclusion d'une opportunité.
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-teal-800 bg-teal-100 px-2 py-0.5 rounded-full">
                  Disponible
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Bouton d'enregistrement global des paramètres */}
        <div className="pt-6 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={() => void handleSaveSettings()}
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-colors disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Enregistrement...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Enregistrer les paramètres
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
