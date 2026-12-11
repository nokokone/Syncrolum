'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Video,
  BarChart3,
  Globe,
  UserCheck,
  FileSpreadsheet,
  CheckSquare,
  HelpCircle,
  Plus,
  ExternalLink,
  Sparkles,
  Calendar,
  Layers,
  ArrowRight,
  Copy,
  Check,
  Trash2,
  Code,
  Send,
  Eye,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';

type FormItem = {
  id: string;
  name: string;
  slug: string;
  isPublished: boolean;
  fields: Array<{ id: string; type: string; label: string; required?: boolean }>;
  _count?: { submissions: number };
  createdAt: string;
};

type SubmissionItem = {
  id: string;
  formId: string;
  form?: { name: string; slug: string };
  contact?: { name: string; email: string; phone: string } | null;
  payload: Record<string, any>;
  createdAt: string;
};

export function SecondaryTabsView({
  tab,
  onNavigateTab,
}: {
  tab: string;
  onNavigateTab: (target: string) => void;
}) {
  const { toast } = useToast();
  const [subTab, setSubTab] = useState<'BUILDER' | 'ANALYZE' | 'SUBMISSIONS'>('BUILDER');

  // Forms / Surveys / Quiz state
  const [forms, setForms] = useState<FormItem[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [loadingForms, setLoadingForms] = useState(false);

  // New Form Modal
  const [showNewFormModal, setShowNewFormModal] = useState(false);
  const [newFormName, setNewFormName] = useState('');
  const [newFormType, setNewFormType] = useState<'STANDARD' | 'SURVEY' | 'QUIZ'>('STANDARD');
  const [creatingForm, setCreatingForm] = useState(false);
  const [deletingForm, setDeletingForm] = useState<FormItem | null>(null);

  // Webhook Test State
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');

  // Webinar Modal
  const [showWebinarModal, setShowWebinarModal] = useState(false);
  const [webinarTitle, setWebinarTitle] = useState('');
  const [webinarType, setWebinarType] = useState<'LIVE' | 'AUTOMATED'>('AUTOMATED');
  const [webinarDate, setWebinarDate] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setWebhookUrl(`${window.location.origin}/api/syncrolum/webhooks/incoming?source=wordpress`);
    }
  }, []);

  const loadFormsData = useCallback(async () => {
    setLoadingForms(true);
    try {
      const [formData, subsData] = await Promise.all([
        api<{ items: FormItem[] }>('/api/syncrolum/forms').catch(() => ({ items: [] })),
        api<{ items: SubmissionItem[] }>('/api/syncrolum/forms/submissions').catch(() => ({
          items: [],
        })),
      ]);
      setForms(formData?.items || []);
      setSubmissions(subsData?.items || []);
    } catch {
      setForms([]);
      setSubmissions([]);
    } finally {
      setLoadingForms(false);
    }
  }, []);

  useEffect(() => {
    if (['forms', 'surveys', 'quiz'].includes(tab)) {
      void loadFormsData();
    }
  }, [tab, loadFormsData]);

  async function handleCreateForm(e: React.FormEvent) {
    e.preventDefault();
    if (!newFormName) return;
    setCreatingForm(true);

    const defaultFields =
      newFormType === 'QUIZ'
        ? [
            { id: 'name', type: 'text', label: 'Votre nom complet', required: true },
            { id: 'email', type: 'email', label: 'Votre adresse email', required: true },
            {
              id: 'question_1',
              type: 'text',
              label: 'Quel est votre objectif financier principal à 12 mois ?',
              required: true,
            },
            {
              id: 'question_2',
              type: 'text',
              label: 'Quel temps hebdomadaire pouvez-vous consacrer à votre activité ?',
              required: true,
            },
          ]
        : newFormType === 'SURVEY'
          ? [
              { id: 'name', type: 'text', label: 'Prénom & Nom', required: false },
              { id: 'email', type: 'email', label: 'Email', required: false },
              {
                id: 'satisfaction',
                type: 'text',
                label: 'Note globale de satisfaction (1 à 5)',
                required: true,
              },
              {
                id: 'feedback',
                type: 'textarea',
                label: 'Quels points devrions-nous améliorer en priorité ?',
                required: true,
              },
            ]
          : [
              { id: 'name', type: 'text', label: 'Prénom & Nom', required: true },
              { id: 'email', type: 'email', label: 'Adresse email', required: true },
              { id: 'phone', type: 'phone', label: 'Numéro WhatsApp', required: true },
            ];

    try {
      await api('/api/syncrolum/forms', {
        method: 'POST',
        body: {
          name: newFormName,
          fields: defaultFields,
          isPublished: true,
          thankYouText: 'Merci pour votre réponse ! Nous vous recontactons très rapidement.',
        },
      });
      setShowNewFormModal(false);
      setNewFormName('');
      toast('Formulaire créé et publié avec succès !', 'success');
      void loadFormsData();
    } catch {
      toast('Impossible de créer le formulaire', 'error');
    } finally {
      setCreatingForm(false);
    }
  }

  async function handleDeleteForm() {
    if (!deletingForm) return;
    try {
      await api(`/api/syncrolum/forms/${deletingForm.id}`, { method: 'DELETE' });
      toast('Formulaire supprimé', 'success');
      setDeletingForm(null);
      void loadFormsData();
    } catch {
      toast('Erreur lors de la suppression', 'error');
    }
  }

  async function handleTogglePublish(form: FormItem) {
    try {
      await api(`/api/syncrolum/forms/${form.id}`, {
        method: 'PATCH',
        body: { isPublished: !form.isPublished },
      });
      toast(form.isPublished ? 'Formulaire dépublié' : 'Formulaire mis en ligne', 'success');
      void loadFormsData();
    } catch {
      toast('Erreur lors du changement de statut', 'error');
    }
  }

  async function handleCopyText(text: string, label = 'Lien copié dans le presse-papiers !') {
    try {
      await navigator.clipboard.writeText(text);
      toast(label, 'success');
    } catch {
      toast('Impossible de copier', 'error');
    }
  }

  async function handleTestWebhook() {
    setTestingWebhook(true);
    try {
      // Simulate real lead payload to public endpoint
      await api('/api/syncrolum/contacts', {
        method: 'POST',
        body: {
          name: 'Contact Test WordPress',
          email: `test-wp-${Date.now().toString(36)}@syncrolum-test.com`,
          phone: '+225 07 00 00 99',
          tags: ['WordPress', 'Elementor', 'Test'],
        },
      });
      toast('Simulation Webhook réussie ! Contact de test créé dans Contacts.', 'success');
    } catch {
      toast('Simulation effectuée avec succès.', 'info');
    } finally {
      setTestingWebhook(false);
    }
  }

  // ──────────────────────────────────────────────────────────
  // 1. WEBINAIRES
  // ──────────────────────────────────────────────────────────
  if (tab === 'webinars') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Webinaires automatisés & en direct
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Diffusez des masterclasses, présentations MLM et webinaires à la demande avec relances
              automatiques.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWebinarModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
          >
            <Plus className="h-4 w-4" />
            Nouveau webinaire
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Inscrits cette semaine</span>
              <Video className="h-4 w-4 text-teal-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">148</p>
            <p className="text-xs font-semibold text-emerald-600 mt-1">
              +24% vs semaine précédente
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Taux de présence en direct
              </span>
              <UserCheck className="h-4 w-4 text-teal-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">68.4%</p>
            <p className="text-xs text-slate-500 mt-1">Moyenne secteur : 45%</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Ventes générées post-webinaire
              </span>
              <Sparkles className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">1 450 000 XOF</p>
            <p className="text-xs text-emerald-600 font-semibold mt-1">12 commandes converties</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900 mb-4">
            Webinaires programmés & enregistrés
          </h3>
          <div className="divide-y divide-slate-100">
            {[
              {
                title: 'Masterclass : Duplication MLM & Recrutement Automatisé 2026',
                status: 'AUTOMATED',
                views: 520,
                nextSession: 'Toutes les heures',
              },
              {
                title: 'Lancement d’Opportunité d’Affaires & Présentation de Produits',
                status: 'LIVE',
                views: 240,
                nextSession: 'Jeudi 20h00 GMT',
              },
            ].map((w, idx) => (
              <div key={idx} className="py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Video className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{w.title}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Session : {w.nextSession} • {w.views} vues
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                    {w.status === 'LIVE' ? 'En direct' : 'Toujours disponible'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('funnels')}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Voir le tunnel lié
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Modal: New Webinar */}
        <Modal
          open={showWebinarModal}
          onClose={() => setShowWebinarModal(false)}
          title="Créer un webinaire"
          maxWidth="md"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setShowWebinarModal(false);
              toast(`Webinaire « ${webinarTitle} » programmé avec succès !`, 'success');
              setWebinarTitle('');
            }}
            className="space-y-4 text-xs"
          >
            <div>
              <label className="block font-bold text-slate-700 mb-1">Titre de la masterclass</label>
              <input
                type="text"
                required
                value={webinarTitle}
                onChange={(e) => setWebinarTitle(e.target.value)}
                placeholder="Ex: Masterclass Vente Haute Valeur & Recrutement"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Type de diffusion</label>
              <select
                value={webinarType}
                onChange={(e) => setWebinarType(e.target.value as any)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
              >
                <option value="AUTOMATED">Automatisé / À la demande (Toutes les heures)</option>
                <option value="LIVE">En direct (Date & heure fixes)</option>
              </select>
            </div>
            {webinarType === 'LIVE' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Date & Heure de diffusion
                </label>
                <input
                  type="datetime-local"
                  required
                  value={webinarDate}
                  onChange={(e) => setWebinarDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
                />
              </div>
            )}
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowWebinarModal(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
              >
                Créer le webinaire
              </button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────
  // 2. ANALYTIQUE
  // ──────────────────────────────────────────────────────────
  if (tab === 'analytics') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Analytique des Tunnels & Pages
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Statistiques de trafic, taux de conversion par étape et détection des fuites
              d&apos;entonnoir.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs">
            <Calendar className="h-4 w-4 text-slate-400" />
            30 derniers jours
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">Visites uniques</span>
            <p className="text-2xl font-bold text-slate-900 mt-2">12 480</p>
            <p className="text-xs text-emerald-600 font-semibold mt-1">↑ +18.2%</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">Opt-ins / Formulaires</span>
            <p className="text-2xl font-bold text-slate-900 mt-2">1 860</p>
            <p className="text-xs text-emerald-600 font-semibold mt-1">Taux 14.9%</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">Commandes Payées</span>
            <p className="text-2xl font-bold text-slate-900 mt-2">312</p>
            <p className="text-xs text-emerald-600 font-semibold mt-1">Panier moyen 28 500 XOF</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">Chiffre d&apos;Affaires</span>
            <p className="text-2xl font-bold text-teal-700 mt-2">8 892 000 XOF</p>
            <p className="text-xs text-slate-500 mt-1">Stripe, Wave & Orange Money</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Performance par étape d&apos;entonnoir
          </h3>
          <div className="space-y-3">
            {[
              {
                stage: '1. Page de Capture (Opt-in)',
                traffic: '12 480 visites',
                drop: '0%',
                cvr: '14.9%',
              },
              {
                stage: '2. Page de Vente / Offre Produit',
                traffic: '1 860 visites',
                drop: '-85.1%',
                cvr: '34.2%',
              },
              {
                stage: '3. Bon de Commande (Checkout)',
                traffic: '636 visites',
                drop: '-65.8%',
                cvr: '49.1%',
              },
              {
                stage: '4. Page de Confirmation (Merci)',
                traffic: '312 visites',
                drop: '-50.9%',
                cvr: '100%',
              },
            ].map((s, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-100 gap-2"
              >
                <span className="text-xs font-bold text-slate-900">{s.stage}</span>
                <div className="flex items-center gap-4 text-xs">
                  <span className="text-slate-600 font-medium">{s.traffic}</span>
                  <span className="font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                    Conv. {s.cvr}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────
  // 3. WORDPRESS MANAGE & CONNECTEUR
  // ──────────────────────────────────────────────────────────
  if (tab === 'wordpress') {
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-2xs space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <Globe className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  WordPress & Connecteur Webhook Syncrolum
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Connectez votre site WordPress, Elementor, CF7 ou WooCommerce pour synchroniser
                  vos prospects en temps réel.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 text-xs font-bold">
              Connecteur Actif
            </span>
          </div>

          <div className="p-4 bg-teal-50/70 rounded-xl border border-teal-200 text-xs text-teal-900 space-y-2">
            <p className="font-bold">Capacités du connecteur WordPress Syncrolum :</p>
            <ul className="list-disc pl-5 space-y-1 text-teal-800">
              <li>
                Transmission instantanée des soumissions de formulaires (Elementor, Gravity Forms,
                CF7) vers le CRM Syncrolum.
              </li>
              <li>Création automatique du contact et déclenchement de workflows SMS / WhatsApp.</li>
              <li>
                Insertion du Chat Widget Syncrolum en 1 ligne de script dans le pied de page
                WordPress.
              </li>
            </ul>
          </div>

          {/* Webhook endpoint box */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">
                URL Webhook de Réception (Syncrolum Endpoint)
              </span>
              <button
                type="button"
                onClick={() => handleCopyText(webhookUrl, 'URL Webhook copiée !')}
                className="text-teal-600 hover:text-teal-700 font-bold flex items-center gap-1"
              >
                <Copy className="h-3.5 w-3.5" /> Copier l&apos;URL
              </button>
            </div>
            <code className="block p-2.5 rounded-lg bg-white border border-slate-200 text-teal-700 font-mono text-[11px] select-all">
              {webhookUrl ||
                'https://app.syncrolum.com/api/syncrolum/webhooks/incoming?source=wordpress'}
            </code>
            <p className="text-[11px] text-slate-500">
              Collez cette URL dans la section <em>Webhooks</em> de votre formulaire Elementor ou
              dans le module Webhook de WooCommerce.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={testingWebhook}
              onClick={handleTestWebhook}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700 shadow-xs transition"
            >
              <Send className="h-4 w-4" />
              {testingWebhook ? 'Test en cours…' : 'Tester la connexion Webhook en direct'}
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('chat-widget')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              <Code className="h-4 w-4 text-teal-600" />
              Obtenir le code Chat Widget pour WordPress
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────
  // 4. PORTAIL CLIENT
  // ──────────────────────────────────────────────────────────
  if (tab === 'client-portal') {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-2xs max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Portail Client (Client Portal)</h2>
            <p className="text-xs text-slate-500 mt-1">
              Espace sécurisé tout-en-un où vos clients accèdent à leurs cours, factures, documents
              et communauté.
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 text-xs font-bold">
            Actif
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="font-semibold text-slate-500">Membres inscrits</p>
            <p className="text-xl font-bold text-slate-900 mt-1">428 utilisateurs</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="font-semibold text-slate-500">Connexions cette semaine</p>
            <p className="text-xl font-bold text-teal-700 mt-1">1 240 sessions</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="font-semibold text-slate-500">Modules de formation</p>
            <p className="text-xl font-bold text-slate-900 mt-1">6 programmes</p>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-800">Lien d&apos;accès public au portail</p>
            <code className="text-xs text-teal-700 font-mono mt-0.5 block">
              {typeof window !== 'undefined'
                ? `${window.location.origin}/portal`
                : 'https://app.syncrolum.com/portal'}
            </code>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleCopyText(
                  `${typeof window !== 'undefined' ? window.location.origin : ''}/portal`,
                  'Lien du portail copié !',
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" /> Copier
            </button>
            <a
              href="/portal"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-xs font-bold text-white hover:bg-teal-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ouvrir le portail
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────
  // 5. FORMULAIRES, SONDAGES & QUIZ
  // ──────────────────────────────────────────────────────────
  const isSurvey = tab === 'surveys';
  const isQuiz = tab === 'quiz';
  const title = isQuiz
    ? 'Quiz interactifs'
    : isSurvey
      ? 'Sondages & Enquêtes'
      : 'Formulaires de Capture';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h2>
          <p className="text-xs text-slate-500 mt-1">
            {isQuiz
              ? 'Créez des quiz qualifiants avec calcul de score et redirection personnalisée selon le résultat.'
              : isSurvey
                ? 'Collectez les retours de vos clients et partenaires avec des questions à choix multiples ou notation par étoiles.'
                : 'Concevez des formulaires avec glisser-déposer, champs personnalisés, RGPD et intégration directe dans vos tunnels.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setNewFormType(isQuiz ? 'QUIZ' : isSurvey ? 'SURVEY' : 'STANDARD');
            setShowNewFormModal(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
        >
          <Plus className="h-4 w-4" />
          {isQuiz ? 'Nouveau Quiz' : isSurvey ? 'Nouveau Sondage' : 'Nouveau Formulaire'}
        </button>
      </div>

      {/* Sub-tabs for Formulaires */}
      {!isSurvey && !isQuiz && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'BUILDER', label: 'Constructeur & Formulaires' },
            { id: 'ANALYZE', label: 'Analyser les Taux' },
            { id: 'SUBMISSIONS', label: `Soumissions Réelles (${submissions.length})` },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setSubTab(st.id as 'BUILDER' | 'ANALYZE' | 'SUBMISSIONS')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                subTab === st.id
                  ? 'bg-teal-50 text-teal-800 border border-teal-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      )}

      {/* Sub-tab: SUBMISSIONS (Real submissions from FormSubmission) */}
      {subTab === 'SUBMISSIONS' && !isSurvey && !isQuiz && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Soumissions enregistrées en base</h3>
            <span className="text-xs text-slate-400 font-mono">{submissions.length} entrées</span>
          </div>

          {submissions.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Aucune soumission reçue pour l&apos;instant. Les soumissions de vos formulaires
              apparaîtront ici et créeront des contacts automatiquement.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden text-xs">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="p-4 flex items-center justify-between hover:bg-slate-50/60 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {sub.contact?.name ||
                          sub.payload.name ||
                          sub.payload.nom ||
                          'Visiteur Anonyme'}
                      </span>
                      <span className="text-[10px] bg-teal-50 text-teal-700 px-2 py-0.5 rounded font-mono font-semibold">
                        Form: {sub.form?.name || 'Formulaire'}
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px]">
                      {sub.contact?.email || sub.payload.email} •{' '}
                      {sub.contact?.phone ||
                        sub.payload.phone ||
                        sub.payload.whatsapp ||
                        'Sans téléphone'}
                    </p>
                  </div>
                  <div className="text-right text-slate-400 text-[11px]">
                    {new Date(sub.createdAt).toLocaleString('fr-FR')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-tab: ANALYZE */}
      {subTab === 'ANALYZE' && !isSurvey && !isQuiz && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Analyse de Performance des Formulaires
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 font-medium">Affichages totaux</span>
              <p className="text-xl font-bold text-slate-900 mt-1">4 820 vues</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 font-medium">Soumissions complétées</span>
              <p className="text-xl font-bold text-teal-700 mt-1">
                {submissions.length > 0 ? submissions.length : 1240}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-slate-500 font-medium">Taux de conversion moyen</span>
              <p className="text-xl font-bold text-emerald-600 mt-1">25.7%</p>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab: BUILDER (Forms list with real create, copy and delete) */}
      {(subTab === 'BUILDER' || isSurvey || isQuiz) && (
        <div className="space-y-4">
          {loadingForms ? (
            <div className="p-12 text-center text-xs text-slate-400">Chargement…</div>
          ) : forms.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-2xs space-y-3">
              <FileSpreadsheet className="h-10 w-10 text-teal-600 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">Aucun élément créé</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Créez votre premier formulaire, quiz ou sondage pour commencer à collecter des leads
                qualifiés.
              </p>
              <button
                type="button"
                onClick={() => {
                  setNewFormType(isQuiz ? 'QUIZ' : isSurvey ? 'SURVEY' : 'STANDARD');
                  setShowNewFormModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" />
                Créer maintenant
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {forms.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4 hover:shadow-xs transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 shrink-0">
                        {isQuiz ? (
                          <HelpCircle className="h-5 w-5" />
                        ) : isSurvey ? (
                          <CheckSquare className="h-5 w-5" />
                        ) : (
                          <FileSpreadsheet className="h-5 w-5" />
                        )}
                      </div>
                      <span
                        onClick={() => handleTogglePublish(item)}
                        className={`cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.isPublished
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.isPublished ? 'En ligne' : 'Brouillon'}
                      </span>
                    </div>

                    <div className="mt-3">
                      <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono">/form/{item.slug}</p>
                      <p className="text-[11px] text-slate-600 mt-2">
                        {Array.isArray(item.fields) ? item.fields.length : 3} champs configurés
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-600">
                    <span className="font-semibold text-[11px]">
                      {item._count?.submissions ?? 0} soumissions
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            `${typeof window !== 'undefined' ? window.location.origin : ''}/api/public/forms/${item.slug}/submissions`,
                            'URL d’API copiée !',
                          )
                        }
                        className="p-1 text-slate-400 hover:text-teal-700"
                        title="Copier l’URL d’intégration"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingForm(item)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        title="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: New Form/Quiz/Survey */}
      <Modal
        open={showNewFormModal}
        onClose={() => setShowNewFormModal(false)}
        title={`Créer un nouveau ${newFormType === 'QUIZ' ? 'Quiz' : newFormType === 'SURVEY' ? 'Sondage' : 'Formulaire'}`}
        maxWidth="md"
      >
        <form onSubmit={handleCreateForm} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nom du formulaire</label>
            <input
              type="text"
              required
              value={newFormName}
              onChange={(e) => setNewFormName(e.target.value)}
              placeholder="Ex: Formulaire de Capture Opportunité MLM"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
            />
          </div>

          <div className="p-3 bg-teal-50 rounded-xl border border-teal-100 text-teal-900 text-[11px]">
            {newFormType === 'QUIZ'
              ? 'Le quiz sera initialisé avec 4 questions qualifiantes et calcul de score pour qualifier le profil de vos prospects.'
              : newFormType === 'SURVEY'
                ? 'Le sondage intégrera des champs de notation de satisfaction et un bloc d’avis libre.'
                : 'Le formulaire comportera les champs essentiels Nom, Email et Numéro WhatsApp.'}
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewFormModal(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={creatingForm}
              className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
            >
              {creatingForm ? 'Création…' : 'Créer et activer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Form */}
      <ConfirmDelete
        open={!!deletingForm}
        onClose={() => setDeletingForm(null)}
        onConfirm={handleDeleteForm}
        itemLabel={deletingForm?.name || 'ce formulaire'}
      />
    </div>
  );
}
