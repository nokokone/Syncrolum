'use client';

import { useState, useEffect } from 'react';
import {
  Zap,
  Plus,
  Check,
  Copy,
  Sliders,
  DollarSign,
  Shield,
  Layers,
  Sparkles,
  X,
  Loader2,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';

export default function AgencySaasConfiguratorPage() {
  const [activeTab, setActiveTab] = useState<'PLANS' | 'SETTINGS' | 'SECURITY'>('PLANS');
  const [plans, setPlans] = useState<any[]>([]);
  const [snapshots, setSnapshots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 6-step Wizard Modal
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: 'Plan Standard Agence',
    description: 'Solution complète CRM, messagerie multicanale et automatisations.',
    category: 'Standard',
    monthlyPriceCents: 49000,
    annualPriceCents: 490000,
    currency: 'XOF',
    userLimit: 5,
    contactLimit: 10000,
    snapshotId: '',
    trialDays: 14,
    complimentaryCreditsCents: 5000,
    creditMode: 'ONE_TIME',
    rolloverCredits: true,
  });

  async function loadData() {
    setLoading(true);
    try {
      const [plansRes, snapsRes] = await Promise.all([
        fetch('/api/syncrolum/agency/saas-plans'),
        fetch('/api/syncrolum/agency/snapshots'),
      ]);
      if (plansRes.ok) {
        const json = await plansRes.json();
        setPlans(json.plans || []);
      }
      if (snapsRes.ok) {
        const json = await snapsRes.json();
        setSnapshots(json.snapshots || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreatePlan() {
    setSaving(true);
    try {
      const res = await fetch('/api/syncrolum/agency/saas-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          features: {
            crm: true,
            conversations: true,
            calendars: true,
            pipelines: true,
            marketing: true,
            automations: true,
          },
        }),
      });

      if (res.ok) {
        setWizardOpen(false);
        setStep(1);
        loadData();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  function copySaleLink(slug: string, id: string) {
    const url = `${window.location.origin}/fr/checkout/saas/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Configurateur SaaS & Offres Récurrentes
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Définissez vos plans d’abonnement, vos quotas et vos marges sur la refacturation d’API.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setWizardOpen(true);
            setStep(1);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition"
        >
          <Plus className="h-4 w-4" />
          + Créer un Plan SaaS
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-1 text-xs">
        {[
          { key: 'PLANS', label: 'Plans & Tarifs' },
          { key: 'SETTINGS', label: 'Paramètres Avancés' },
          { key: 'SECURITY', label: 'Sécurité & Essai' },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-4 py-2 font-medium border-b-2 transition ${
                isActive
                  ? 'border-teal-600 text-teal-700 font-bold bg-teal-50/50 rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Plans List */}
      {loading ? (
        <div className="flex h-64 items-center justify-center text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-teal-600 mr-2" />
          <span className="text-xs">Chargement des forfaits...</span>
        </div>
      ) : plans.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-12 text-center space-y-3">
          <Zap className="h-10 w-10 text-teal-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900">Aucun forfait SaaS configuré</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Créez votre première formule d’abonnement pour commencer à vendre votre logiciel en automatique.
          </p>
          <button
            type="button"
            onClick={() => setWizardOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <Plus className="h-3.5 w-3.5" /> Créer mon premier plan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-teal-400 hover:shadow-md transition"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
                    {plan.category}
                  </span>
                  {plan.isDefault && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      Par défaut
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-slate-900 mt-2">{plan.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{plan.description}</p>

                {/* Price Display */}
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-slate-900">
                      {plan.monthlyPriceCents.toLocaleString('fr-FR')}
                    </span>
                    <span className="text-xs text-slate-500">FCFA / mois</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    ou {plan.annualPriceCents.toLocaleString('fr-FR')} FCFA / an
                  </p>
                </div>

                {/* Features & Quotas */}
                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-teal-600" />
                    <span>Jusqu’à {plan.userLimit || 'Illimités'} utilisateurs</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-teal-600" />
                    <span>{plan.contactLimit?.toLocaleString('fr-FR') || '10 000'} contacts CRM</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-teal-600" />
                    <span>{plan.trialDays} jours d’essai offerts</span>
                  </div>
                  {plan.snapshot && (
                    <div className="flex items-center gap-2 text-teal-700 font-medium">
                      <Layers className="h-3.5 w-3.5 text-teal-600" />
                      <span>Snapshot auto-déployé : {plan.snapshot.name}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copySaleLink(plan.saleLinkSlug, plan.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-100 border border-teal-200 transition"
                >
                  {copiedId === plan.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Lien copié !</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copier lien de vente</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 6-Step Wizard Modal */}
      {wizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Assistant de Création de Plan SaaS ({step}/6)
                </h2>
                <p className="text-[11px] text-slate-500">
                  {step === 1 && '1. Détails & Nom du plan'}
                  {step === 2 && '2. Catégorie & Positionnement'}
                  {step === 3 && '3. Tarifs mensuel/annuel & Quotas'}
                  {step === 4 && '4. Modèle Snapshot attaché'}
                  {step === 5 && '5. Période d’essai & Crédits offerts'}
                  {step === 6 && '6. Simulation de marge & Finalisation'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWizardOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {step === 1 && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nom du plan *
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Description pour vos clients
                    </label>
                    <textarea
                      rows={2}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-slate-700">
                    Catégorie du plan :
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['Starter', 'Standard', 'Pro / Unlimited'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setForm({ ...form, category: cat })}
                        className={`rounded-lg border p-3 text-center text-xs font-semibold transition ${
                          form.category === cat
                            ? 'border-teal-500 bg-teal-50 text-teal-800'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Prix Mensuel (FCFA)
                    </label>
                    <input
                      type="number"
                      value={form.monthlyPriceCents}
                      onChange={(e) =>
                        setForm({ ...form, monthlyPriceCents: parseInt(e.target.value, 10) })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Prix Annuel (FCFA)
                    </label>
                    <input
                      type="number"
                      value={form.annualPriceCents}
                      onChange={(e) =>
                        setForm({ ...form, annualPriceCents: parseInt(e.target.value, 10) })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Utilisateurs inclus
                    </label>
                    <input
                      type="number"
                      value={form.userLimit}
                      onChange={(e) =>
                        setForm({ ...form, userLimit: parseInt(e.target.value, 10) })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contacts CRM inclus
                    </label>
                    <input
                      type="number"
                      value={form.contactLimit}
                      onChange={(e) =>
                        setForm({ ...form, contactLimit: parseInt(e.target.value, 10) })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-slate-700">
                    Déployer automatiquement un Snapshot à l'inscription :
                  </label>
                  <select
                    value={form.snapshotId}
                    onChange={(e) => setForm({ ...form, snapshotId: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  >
                    <option value="">Aucun (sous-compte vierge)</option>
                    {snapshots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.industry})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Jours d’essai gratuit
                      </label>
                      <input
                        type="number"
                        value={form.trialDays}
                        onChange={(e) =>
                          setForm({ ...form, trialDays: parseInt(e.target.value, 10) })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Crédits offerts (FCFA)
                      </label>
                      <input
                        type="number"
                        value={form.complimentaryCreditsCents}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            complimentaryCreditsCents: parseInt(e.target.value, 10),
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-2">
                    <input
                      type="checkbox"
                      checked={form.rolloverCredits}
                      onChange={(e) => setForm({ ...form, rolloverCredits: e.target.checked })}
                      className="rounded text-teal-600"
                    />
                    <span>Reporter les crédits non consommés au mois suivant (Rollover)</span>
                  </label>
                </div>
              )}

              {step === 6 && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 space-y-2">
                    <h4 className="text-xs font-bold text-teal-900">Synthèse du Forfait</h4>
                    <p className="text-xs text-teal-800">
                      <strong>{form.name}</strong> • {form.monthlyPriceCents.toLocaleString('fr-FR')} FCFA/mois
                    </p>
                    <p className="text-[11px] text-teal-700">
                      {form.trialDays}j d’essai • {form.userLimit} utilisateurs •{' '}
                      {form.contactLimit.toLocaleString('fr-FR')} contacts
                    </p>
                  </div>
                </div>
              )}

              {/* Wizard Footer Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s - 1) as any)}
                    className="text-xs text-slate-600 hover:underline"
                  >
                    ← Précédent
                  </button>
                ) : (
                  <div />
                )}

                {step < 6 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s + 1) as any)}
                    className="rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    Suivant →
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleCreatePlan}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                  >
                    {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Publier le Plan SaaS
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
