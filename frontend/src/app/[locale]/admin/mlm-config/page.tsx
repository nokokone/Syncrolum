/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import {
  Share2,
  CheckCircle2,
  Save,
  RotateCcw,
  Sliders,
  DollarSign,
  KeyRound,
  ShieldCheck,
  Award,
  Layers,
  ArrowRight,
  AlertCircle,
  HelpCircle,
  Sparkles,
} from 'lucide-react';

export default function AdminMlmConfigPage() {
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Commission levels
  const [commissions, setCommissions] = useState({
    level1: 20,
    level2: 10,
    level3: 5,
    level4: 3,
    level5: 2,
  });

  // PV/GV Settings
  const [pvRatio, setPvRatio] = useState(1.0); // 1 EUR = 1.0 PV
  const [dynamicCompression, setDynamicCompression] = useState(true);
  const [personalVolumeThreshold, setPersonalVolumeThreshold] = useState(100);

  // Payout Settings
  const [payoutSettings, setPayoutSettings] = useState({
    minWithdrawal: 50,
    pinRequired: true,
    frequency: 'weekly', // instant, weekly, monthly
    payoutFeePercent: 0,
    kycRequiredAbove: 500,
  });

  // Qualification Ranks
  const ranks = [
    {
      name: 'Bronze',
      requiredPv: 100,
      requiredGv: 500,
      activeDirects: 2,
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
    },
    {
      name: 'Silver',
      requiredPv: 150,
      requiredGv: 2500,
      activeDirects: 3,
      badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
    },
    {
      name: 'Gold',
      requiredPv: 200,
      requiredGv: 10000,
      activeDirects: 5,
      badgeColor: 'bg-amber-200 text-amber-900 border-amber-400',
    },
    {
      name: 'Platinum',
      requiredPv: 300,
      requiredGv: 30000,
      activeDirects: 8,
      badgeColor: 'bg-teal-100 text-teal-800 border-teal-300',
    },
    {
      name: 'Diamond',
      requiredPv: 500,
      requiredGv: 100000,
      activeDirects: 10,
      badgeColor: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    },
  ];

  const totalCommission =
    commissions.level1 +
    commissions.level2 +
    commissions.level3 +
    commissions.level4 +
    commissions.level5;

  const handleSave = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Configuration Réseau MLM & Plan de Rémunération
            </h1>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 border border-teal-200">
              Module 32
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Paramétrage des commissions multi-niveaux, volumes PV/GV et règles de retraits sécurisés
            · Syncrolum™ V1
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/app/network-marketing"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Share2 className="h-3.5 w-3.5 text-teal-600" />
            <span>Voir l'Espace MLM</span>
          </Link>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Enregistrer le barème</span>
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <div className="text-xs font-medium">
            Configuration MLM enregistrée avec succès. Les calculs de commissions en temps réel
            prendront effet dès la prochaine commande.
          </div>
        </div>
      )}

      {/* 2. Top Metrics & Total Payout Budget */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Payout Global Distribué</span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                totalCommission <= 50
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {totalCommission <= 50 ? 'Équilibré' : 'Attention Marge'}
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {totalCommission}%
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Somme des 5 niveaux de commissions unilevel
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Ratio Point Volume (PV)</span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
              1:1 EUR
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {pvRatio.toFixed(1)} PV / €
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Taux de conversion des ventes HT en volume
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Sécurité des Retraits</span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              PIN 4 Chiffres Actif
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="h-6 w-6 text-teal-600" />
            <span>PIN + 2FA</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Validation stricte requise pour tout virement
          </p>
        </div>
      </div>

      {/* 3. Section: 5 Levels Commission Scheme */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="h-4 w-4 text-teal-600" />
            Plan de Commissions Unilevel (5 Niveaux)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Définissez le pourcentage de commission versé aux sponsors ascendants pour chaque vente
            de produit ou abonnement.
          </p>
        </div>

        <div className="mt-4 space-y-4">
          {[
            {
              level: 1,
              key: 'level1' as const,
              label: 'Niveau 1 (Sponsor Direct)',
              desc: 'Rémunération directe sur les ventes des filleuls immédiats',
            },
            {
              level: 2,
              key: 'level2' as const,
              label: 'Niveau 2 (2ème Génération)',
              desc: 'Commission d’encadrement sur les filleuls de 2ème niveau',
            },
            {
              level: 3,
              key: 'level3' as const,
              label: 'Niveau 3 (3ème Génération)',
              desc: 'Bonus d’expansion sur la profondeur du réseau',
            },
            {
              level: 4,
              key: 'level4' as const,
              label: 'Niveau 4 (4ème Génération)',
              desc: 'Participation au volume d’équipe intermédiaire',
            },
            {
              level: 5,
              key: 'level5' as const,
              label: 'Niveau 5 (5ème Génération)',
              desc: 'Prime de leadership grand réseau',
            },
          ].map((item) => (
            <div
              key={item.level}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3 rounded-xl bg-slate-50/70 border border-slate-100"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-[10px] font-bold text-white">
                    {item.level}
                  </span>
                  <span className="text-xs font-bold text-slate-900">{item.label}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 ml-7">{item.desc}</p>
              </div>

              <div className="flex items-center gap-4 sm:w-64">
                <input
                  type="range"
                  min="0"
                  max="40"
                  step="1"
                  value={commissions[item.key]}
                  onChange={(e) =>
                    setCommissions({ ...commissions, [item.key]: Number(e.target.value) })
                  }
                  className="flex-1 accent-teal-600"
                />
                <div className="flex items-center gap-1 w-16 justify-end">
                  <span className="text-sm font-bold text-teal-800 tabular-nums">
                    {commissions[item.key]}
                  </span>
                  <span className="text-xs font-medium text-slate-400">%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Section: Qualification Ranks & Volumes */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Award className="h-4 w-4 text-teal-600" />
            Paliers de Rangs & Conditions de Volume (PV / GV)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Critères mensuels pour atteindre chaque rang et débloquer les niveaux de commissions
            correspondants.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-600">
                <th className="py-2.5 px-3">Rang</th>
                <th className="py-2.5 px-3">Volume Personnel (PV)</th>
                <th className="py-2.5 px-3">Volume de Groupe (GV)</th>
                <th className="py-2.5 px-3">Filleuls Actifs Requis</th>
                <th className="py-2.5 px-3 text-right">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ranks.map((rank) => (
                <tr key={rank.name} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${rank.badgeColor}`}
                    >
                      {rank.name}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 tabular-nums">
                    {rank.requiredPv} PV
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 tabular-nums">
                    {rank.requiredGv.toLocaleString()} GV
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 tabular-nums">
                    {rank.activeDirects} directs
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      Actif
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Section: Payouts & PIN Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-teal-600" />
              Politique de Retrait des Gains
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Seuils minimaux et cadence des règlements
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-700">
                Seuil minimum de retrait (€)
              </label>
              <input
                type="number"
                value={payoutSettings.minWithdrawal}
                onChange={(e) =>
                  setPayoutSettings({ ...payoutSettings, minWithdrawal: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700">
                Fréquence des règlements automatiques
              </label>
              <select
                value={payoutSettings.frequency}
                onChange={(e) =>
                  setPayoutSettings({ ...payoutSettings, frequency: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:outline-none"
              >
                <option value="instant">Instantané (dès validation manuelle)</option>
                <option value="weekly">Hebdomadaire (tous les lundis à 08h00 UTC)</option>
                <option value="monthly">Mensuel (le 1er du mois)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700">
                Seuil de validation KYC obligatoire (€)
              </label>
              <input
                type="number"
                value={payoutSettings.kycRequiredAbove}
                onChange={(e) =>
                  setPayoutSettings({ ...payoutSettings, kycRequiredAbove: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              Règles Anti-Fraude & Sécurité PIN
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Conformité réglementaire et compression dynamique
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  Validation par Code PIN à 4 chiffres
                </div>
                <div className="text-[11px] text-slate-500">
                  Exige la saisie du PIN secret à chaque demande de retrait
                </div>
              </div>
              <input
                type="checkbox"
                checked={payoutSettings.pinRequired}
                onChange={(e) =>
                  setPayoutSettings({ ...payoutSettings, pinRequired: e.target.checked })
                }
                className="h-4 w-4 accent-teal-600 rounded"
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  Compression Dynamique (Dynamic Compression)
                </div>
                <div className="text-[11px] text-slate-500">
                  Ignore les distributeurs inactifs pour faire remonter le niveau
                </div>
              </div>
              <input
                type="checkbox"
                checked={dynamicCompression}
                onChange={(e) => setDynamicCompression(e.target.checked)}
                className="h-4 w-4 accent-teal-600 rounded"
              />
            </div>

            <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-200 text-teal-900 text-[11px]">
              <div className="font-semibold text-teal-950">
                Conformité Vente Directe & Anti-Pyramide
              </div>
              <p className="mt-0.5 text-teal-800">
                La règle des 70% de ventes à des clients finaux est vérifiée automatiquement. Aucun
                bonus n'est versé sur le simple recrutement.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
