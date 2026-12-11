'use client';

import { useState } from 'react';
import {
  Target,
  Plus,
  BarChart3,
  TrendingUp,
  DollarSign,
  Users,
  Settings,
  Power,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  X,
  Loader2,
} from 'lucide-react';

interface AdCampaign {
  id: string;
  name: string;
  platform: 'META' | 'GOOGLE';
  dailyBudgetXof: number;
  spentXof: number;
  leadsCount: number;
  cplXof: number;
  conversionsCount: number;
  roas: number;
  status: 'ACTIVE' | 'PAUSED';
}

const INITIAL_CAMPAIGNS: AdCampaign[] = [
  {
    id: 'camp-1',
    name: 'Génération Prospects - Masterclass Immobilière Abidjan',
    platform: 'META',
    dailyBudgetXof: 15000,
    spentXof: 245000,
    leadsCount: 142,
    cplXof: 1725,
    conversionsCount: 18,
    roas: 4.2,
    status: 'ACTIVE',
  },
  {
    id: 'camp-2',
    name: 'Google Search - Logiciel CRM PME Côte d’Ivoire',
    platform: 'GOOGLE',
    dailyBudgetXof: 20000,
    spentXof: 310000,
    leadsCount: 89,
    cplXof: 3483,
    conversionsCount: 14,
    roas: 3.8,
    status: 'ACTIVE',
  },
  {
    id: 'camp-3',
    name: 'Retargeting Instagram - Visiteurs Panier Abandonné',
    platform: 'META',
    dailyBudgetXof: 8000,
    spentXof: 96000,
    leadsCount: 47,
    cplXof: 2042,
    conversionsCount: 12,
    roas: 5.6,
    status: 'ACTIVE',
  },
];

export function AdManagerView() {
  const [campaigns, setCampaigns] = useState<AdCampaign[]>(INITIAL_CAMPAIGNS);
  const [platformFilter, setPlatformFilter] = useState<'ALL' | 'META' | 'GOOGLE'>('ALL');

  // Modales
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [isNewCampaignModalOpen, setIsNewCampaignModalOpen] = useState(false);
  const [isEnvDrawerOpen, setIsEnvDrawerOpen] = useState(false);

  // Form New Campaign
  const [newCampName, setNewCampName] = useState('');
  const [newCampPlatform, setNewCampPlatform] = useState<'META' | 'GOOGLE'>('META');
  const [newCampBudget, setNewCampBudget] = useState(15000);

  const toggleCampaignStatus = (id: string) => {
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status: c.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE' } : c,
      ),
    );
  };

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampName.trim()) return;

    const newCamp: AdCampaign = {
      id: `camp-${Date.now()}`,
      name: newCampName,
      platform: newCampPlatform,
      dailyBudgetXof: Number(newCampBudget),
      spentXof: 0,
      leadsCount: 0,
      cplXof: 0,
      conversionsCount: 0,
      roas: 0,
      status: 'ACTIVE',
    };

    setCampaigns((prev) => [newCamp, ...prev]);
    setIsNewCampaignModalOpen(false);
    setNewCampName('');
    setNewCampBudget(15000);
  };

  const filteredCampaigns = campaigns.filter(
    (c) => platformFilter === 'ALL' || c.platform === platformFilter,
  );

  const totalSpentXof = campaigns.reduce((acc, c) => acc + c.spentXof, 0);
  const totalLeads = campaigns.reduce((acc, c) => acc + c.leadsCount, 0);
  const avgCplXof = totalLeads > 0 ? Math.round(totalSpentXof / totalLeads) : 0;
  const avgRoas = (campaigns.reduce((acc, c) => acc + c.roas, 0) / (campaigns.length || 1)).toFixed(
    1,
  );

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <Target className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Ad Manager (Meta Ads & Google Ads)</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pilotez vos dépenses publicitaires multi-plateformes. Corrélez vos coûts par lead (CPL)
            avec vos deals réels et commandes encaissées dans le CRM.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsConnectModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-500" />
            <span>Comptes Publicitaires</span>
          </button>
          <button
            onClick={() => setIsNewCampaignModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Nouvelle Campagne</span>
          </button>
        </div>
      </div>

      {/* Cartes Métriques */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Dépenses publicitaires</div>
          <div className="text-2xl font-bold text-slate-900">
            {totalSpentXof.toLocaleString('fr-FR')} XOF
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            ≈ {Math.round(totalSpentXof / 655.957).toLocaleString('fr-FR')} EUR
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Prospects / Leads générés</div>
          <div className="text-2xl font-bold text-teal-700">{totalLeads}</div>
          <div className="text-[11px] text-teal-600 font-medium mt-1">Synchronisés au CRM</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">Coût par Lead moyen (CPL)</div>
          <div className="text-2xl font-bold text-slate-900">
            {avgCplXof.toLocaleString('fr-FR')} XOF
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            ≈ {(avgCplXof / 655.957).toFixed(2)} EUR / lead
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-medium text-slate-500 mb-1">ROAS Moyen Estimé</div>
          <div className="text-2xl font-bold text-emerald-600">{avgRoas}x</div>
          <div className="text-[11px] text-emerald-700 font-medium mt-1">
            Retour sur investissement
          </div>
        </div>
      </div>

      {/* Barre de filtres */}
      <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPlatformFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              platformFilter === 'ALL'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Toutes les plateformes
          </button>
          <button
            onClick={() => setPlatformFilter('META')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              platformFilter === 'META'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Meta Ads (FB & Insta)
          </button>
          <button
            onClick={() => setPlatformFilter('GOOGLE')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              platformFilter === 'GOOGLE'
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Google Ads
          </button>
        </div>
      </div>

      {/* Tableau des Campagnes */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3 px-4">Campagne Publicitaire</th>
              <th className="py-3 px-4">Plateforme</th>
              <th className="py-3 px-4">Budget / jour</th>
              <th className="py-3 px-4">Dépensé</th>
              <th className="py-3 px-4 text-center">Leads</th>
              <th className="py-3 px-4 text-center">CPL</th>
              <th className="py-3 px-4 text-center">ROAS</th>
              <th className="py-3 px-4 text-right">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {filteredCampaigns.map((camp) => (
              <tr key={camp.id} className="hover:bg-slate-50/80 transition">
                <td className="py-3.5 px-4">
                  <div className="font-bold text-slate-900">{camp.name}</div>
                  <div className="text-[10px] text-slate-400">ID: {camp.id}</div>
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      camp.platform === 'META'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {camp.platform === 'META' ? 'Meta Ads' : 'Google Ads'}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-slate-700 font-bold">
                  {camp.dailyBudgetXof.toLocaleString('fr-FR')} XOF
                </td>
                <td className="py-3.5 px-4 text-slate-700">
                  {camp.spentXof.toLocaleString('fr-FR')} XOF
                </td>
                <td className="py-3.5 px-4 text-center font-bold text-slate-900">
                  {camp.leadsCount}
                </td>
                <td className="py-3.5 px-4 text-center text-teal-700 font-bold">
                  {camp.cplXof > 0 ? `${camp.cplXof.toLocaleString('fr-FR')} XOF` : '-'}
                </td>
                <td className="py-3.5 px-4 text-center font-bold text-emerald-600">
                  {camp.roas > 0 ? `${camp.roas}x` : '-'}
                </td>
                <td className="py-3.5 px-4 text-right">
                  <button
                    onClick={() => toggleCampaignStatus(camp.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition ${
                      camp.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Power className="w-3 h-3" />
                    <span>{camp.status === 'ACTIVE' ? 'Actif' : 'En pause'}</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tiroir Configuration & Variables d'environnement */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <button
          onClick={() => setIsEnvDrawerOpen((v) => !v)}
          className="w-full p-4 text-left font-bold text-sm text-slate-800 flex items-center justify-between hover:bg-slate-50 transition cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-teal-600" />
            <span>Guide d&apos;Intégration API Meta Marketing & Google Ads</span>
          </div>
          {isEnvDrawerOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {isEnvDrawerOpen && (
          <div className="p-5 pt-0 border-t border-slate-100 text-xs text-slate-600 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Meta Marketing API</span>
                  <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-bold border border-blue-200">
                    Facebook & Instagram
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Renseignez vos clés dans le fichier d&apos;environnement pour synchroniser vos
                  audiences et vos conversions :
                </p>
                <div className="font-mono text-[10px] bg-white p-2.5 rounded-lg border border-slate-200 text-slate-700 space-y-1">
                  <div>META_ACCESS_TOKEN=&quot;EAA...&quot;</div>
                  <div>META_AD_ACCOUNT_ID=&quot;act_XXXXXXXXXX&quot;</div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Google Ads API</span>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold border border-emerald-200">
                    Search & Youtube
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Permet de suivre les clics d&apos;annonces et les objectifs de conversion CRM :
                </p>
                <div className="font-mono text-[10px] bg-white p-2.5 rounded-lg border border-slate-200 text-slate-700 space-y-1">
                  <div>GOOGLE_ADS_CUSTOMER_ID=&quot;123-456-7890&quot;</div>
                  <div>GOOGLE_ADS_DEVELOPER_TOKEN=&quot;...&quot;</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modale Connecter un compte */}
      {isConnectModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Connecter un compte publicitaire</h3>
              <button
                onClick={() => setIsConnectModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">Meta Ads (Facebook / Instagram)</div>
                  <div className="text-[11px] text-slate-500">Pixel & API Conversions</div>
                </div>
                <button
                  onClick={() => {
                    alert('Connexion OAuth Meta Ads en cours de validation.');
                    setIsConnectModalOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  Connecter
                </button>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900">Google Ads</div>
                  <div className="text-[11px] text-slate-500">Campagnes Search & Shopping</div>
                </div>
                <button
                  onClick={() => {
                    alert('Connexion OAuth Google Ads en cours de validation.');
                    setIsConnectModalOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  Connecter
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsConnectModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modale Nouvelle Campagne */}
      {isNewCampaignModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Ajouter une campagne publicitaire
              </h3>
              <button
                onClick={() => setIsNewCampaignModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nom de la campagne *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Vente Black Friday - E-commerce"
                  value={newCampName}
                  onChange={(e) => setNewCampName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Plateforme</label>
                <select
                  value={newCampPlatform}
                  onChange={(e) => setNewCampPlatform(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                >
                  <option value="META">Meta Ads (Facebook & Instagram)</option>
                  <option value="GOOGLE">Google Ads</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Budget quotidien (XOF) *
                </label>
                <input
                  type="number"
                  min="1000"
                  step="1000"
                  required
                  value={newCampBudget}
                  onChange={(e) => setNewCampBudget(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-bold"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewCampaignModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition cursor-pointer"
                >
                  Enregistrer la campagne
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
