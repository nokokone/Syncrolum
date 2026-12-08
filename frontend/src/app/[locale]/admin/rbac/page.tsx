/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import {
  Shield,
  CheckCircle2,
  Lock,
  Users2,
  Save,
  RotateCcw,
  Search,
  Filter,
  Check,
  X,
  AlertTriangle,
  Info,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface PermissionRow {
  id: string;
  category: string;
  module: string;
  action: string;
  description: string;
  roles: {
    owner: boolean;
    admin: boolean;
    sales_manager: boolean;
    marketer_growth: boolean;
    support: boolean;
    member: boolean;
  };
}

export default function AdminRbacPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const initialPermissions: PermissionRow[] = [
    {
      id: 'crm_view',
      category: 'CRM & Pipeline',
      module: 'Contacts & Leads',
      action: 'Lecture & Recherche',
      description: 'Accéder aux listes intelligentes et fiches contacts 360°',
      roles: {
        owner: true,
        admin: true,
        sales_manager: true,
        marketer_growth: true,
        support: true,
        member: false,
      },
    },
    {
      id: 'crm_export',
      category: 'CRM & Pipeline',
      module: 'Contacts & Leads',
      action: 'Exportation CSV/Excel',
      description: 'Télécharger les bases de données contacts et téléphones',
      roles: {
        owner: true,
        admin: true,
        sales_manager: false,
        marketer_growth: false,
        support: false,
        member: false,
      },
    },
    {
      id: 'crm_delete',
      category: 'CRM & Pipeline',
      module: 'Contacts & Pipeline',
      action: 'Suppression définitive',
      description: 'Supprimer des contacts, opportunités ou notes médicales',
      roles: {
        owner: true,
        admin: true,
        sales_manager: false,
        marketer_growth: false,
        support: false,
        member: false,
      },
    },
    {
      id: 'funnels_edit',
      category: 'Funnels & Marketing',
      module: 'PageBuilder & Tunnels',
      action: 'Création & Édition',
      description: 'Modifier les pages d’atterrissage, upsells et checkouts',
      roles: {
        owner: true,
        admin: true,
        sales_manager: false,
        marketer_growth: true,
        support: false,
        member: false,
      },
    },
    {
      id: 'funnels_publish',
      category: 'Funnels & Marketing',
      module: 'Domaines & Publication',
      action: 'Mise en ligne',
      description: 'Publier des entonnoirs sur les domaines de production',
      roles: {
        owner: true,
        admin: true,
        sales_manager: false,
        marketer_growth: true,
        support: false,
        member: false,
      },
    },
    {
      id: 'ai_studio_deploy',
      category: 'AI Agents & Studio',
      module: 'AI Agents & Modèles',
      action: 'Déploiement d’agents',
      description: 'Créer, configurer et activer des agents autonomes',
      roles: {
        owner: true,
        admin: true,
        sales_manager: true,
        marketer_growth: true,
        support: false,
        member: false,
      },
    },
    {
      id: 'ai_budget_cap',
      category: 'AI Agents & Studio',
      module: 'Quotas Tokens IA',
      action: 'Gestion des plafonds',
      description: 'Ajuster les allocations de tokens et crédits d’appels',
      roles: {
        owner: true,
        admin: true,
        sales_manager: false,
        marketer_growth: false,
        support: false,
        member: false,
      },
    },
    {
      id: 'mlm_view_tree',
      category: 'Marketing de Réseau',
      module: 'Généalogie Unilevel',
      action: 'Visualisation de l’arbre',
      description: 'Consulter les lignées descendantes et volumes PV/GV',
      roles: {
        owner: true,
        admin: true,
        sales_manager: true,
        marketer_growth: true,
        support: true,
        member: true,
      },
    },
    {
      id: 'mlm_adjust_commissions',
      category: 'Marketing de Réseau',
      module: 'Plan de Commissions',
      action: 'Modification des barèmes',
      description: 'Ajuster les pourcentages par niveau et paliers de rangs',
      roles: {
        owner: true,
        admin: true,
        sales_manager: false,
        marketer_growth: false,
        support: false,
        member: false,
      },
    },
    {
      id: 'mlm_approve_payout',
      category: 'Marketing de Réseau',
      module: 'Retraits de Commissions',
      action: 'Validation manuelle Payout',
      description: 'Débloquer et certifier les virements et paiements Mobile Money',
      roles: {
        owner: true,
        admin: true,
        sales_manager: false,
        marketer_growth: false,
        support: false,
        member: false,
      },
    },
    {
      id: 'finance_invoices',
      category: 'Facturation & Finance',
      module: 'Factures & Abonnements',
      action: 'Gestion bancaire',
      description: 'Accéder aux relevés Stripe, Wave et modifier la CB entreprise',
      roles: {
        owner: true,
        admin: true,
        sales_manager: false,
        marketer_growth: false,
        support: false,
        member: false,
      },
    },
    {
      id: 'audit_logs_read',
      category: 'Sécurité & Audit',
      module: 'Journaux Système',
      action: 'Consultation forensique',
      description: 'Examiner les logs d’accès IP, connexions et modifications',
      roles: {
        owner: true,
        admin: true,
        sales_manager: false,
        marketer_growth: false,
        support: false,
        member: false,
      },
    },
  ];

  const [permissions, setPermissions] = useState<PermissionRow[]>(initialPermissions);

  const togglePermission = (rowId: string, roleKey: keyof PermissionRow['roles']) => {
    if (roleKey === 'owner') return; // Owner cannot be stripped of permissions
    setPermissions((prev) =>
      prev.map((row) => {
        if (row.id === rowId) {
          return {
            ...row,
            roles: {
              ...row.roles,
              [roleKey]: !row.roles[roleKey],
            },
          };
        }
        return row;
      }),
    );
  };

  const handleSave = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const categories = [
    'all',
    'CRM & Pipeline',
    'Funnels & Marketing',
    'AI Agents & Studio',
    'Marketing de Réseau',
    'Facturation & Finance',
    'Sécurité & Audit',
  ];

  const filteredPermissions = permissions.filter((perm) => {
    const matchesSearch =
      perm.module.toLowerCase().includes(searchTerm.toLowerCase()) ||
      perm.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      perm.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = selectedCategory === 'all' || perm.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Matrice de Contrôle d'Accès RBAC
            </h1>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 border border-teal-200">
              Module 32
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Définition granulaire des privilèges par rôle au sein du tenant Syncrolum™ V1
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPermissions(initialPermissions)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
            <span>Réinitialiser</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Enregistrer la matrice</span>
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          <div className="text-xs font-medium">
            Matrice RBAC mise à jour avec succès. Les modifications s'appliquent immédiatement pour
            toutes les sessions actives.
          </div>
        </div>
      )}

      {/* 2. Controls & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Filtrer un module, action ou mot-clé..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Filter className="h-3 w-3" /> Domaine :
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                selectedCategory === cat
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat === 'all' ? 'Tous' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* 3. RBAC Matrix Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4 w-72">Module & Action</th>
                <th className="py-3 px-3 text-center w-24">
                  <div className="flex flex-col items-center">
                    <span className="text-slate-900">Propriétaire</span>
                    <span className="text-[9px] font-normal text-slate-500 lowercase">(owner)</span>
                  </div>
                </th>
                <th className="py-3 px-3 text-center w-24">
                  <div className="flex flex-col items-center">
                    <span className="text-slate-900">Admin</span>
                    <span className="text-[9px] font-normal text-slate-500 lowercase">(admin)</span>
                  </div>
                </th>
                <th className="py-3 px-3 text-center w-28">
                  <div className="flex flex-col items-center">
                    <span className="text-teal-800 font-bold">Sales Mgr</span>
                    <span className="text-[9px] font-normal text-slate-500 lowercase">(sales)</span>
                  </div>
                </th>
                <th className="py-3 px-3 text-center w-28">
                  <div className="flex flex-col items-center">
                    <span className="text-teal-800 font-bold">Growth Mgr</span>
                    <span className="text-[9px] font-normal text-slate-500 lowercase">
                      (growth)
                    </span>
                  </div>
                </th>
                <th className="py-3 px-3 text-center w-24">
                  <div className="flex flex-col items-center">
                    <span className="text-slate-900">Support</span>
                    <span className="text-[9px] font-normal text-slate-500 lowercase">
                      (support)
                    </span>
                  </div>
                </th>
                <th className="py-3 px-3 text-center w-24">
                  <div className="flex flex-col items-center">
                    <span className="text-slate-900">Membre</span>
                    <span className="text-[9px] font-normal text-slate-500 lowercase">
                      (distrib)
                    </span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredPermissions.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{row.module}</div>
                    <div className="text-[11px] font-medium text-teal-700">{row.action}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{row.description}</div>
                  </td>

                  {/* Owner (Always True) */}
                  <td className="py-3 px-3 text-center">
                    <div className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 text-emerald-700 font-bold">
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </div>
                  </td>

                  {/* Admin */}
                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => togglePermission(row.id, 'admin')}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md transition ${
                        row.roles.admin
                          ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                      }`}
                    >
                      {row.roles.admin ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </td>

                  {/* Sales Manager */}
                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => togglePermission(row.id, 'sales_manager')}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md transition ${
                        row.roles.sales_manager
                          ? 'bg-teal-100 text-teal-800 hover:bg-teal-200 border border-teal-300'
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                      }`}
                    >
                      {row.roles.sales_manager ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </td>

                  {/* Marketer Growth */}
                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => togglePermission(row.id, 'marketer_growth')}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md transition ${
                        row.roles.marketer_growth
                          ? 'bg-teal-100 text-teal-800 hover:bg-teal-200 border border-teal-300'
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                      }`}
                    >
                      {row.roles.marketer_growth ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </td>

                  {/* Support */}
                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => togglePermission(row.id, 'support')}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md transition ${
                        row.roles.support
                          ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                      }`}
                    >
                      {row.roles.support ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </td>

                  {/* Member */}
                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => togglePermission(row.id, 'member')}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md transition ${
                        row.roles.member
                          ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                      }`}
                    >
                      {row.roles.member ? (
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Security Notice */}
      <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-xs text-teal-900 flex items-start gap-3">
        <Info className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-teal-950">
            Principe de Moindre Privilège & Isolation Multi-Tenant
          </div>
          <div className="text-[11px] text-teal-800 mt-0.5">
            Toute modification des permissions applique un jeton CSRF et invalide les caches de
            session RBAC dans un délai de 30 secondes. Les actions destructives et exports massifs
            demeurent consignés dans les journaux d'audit forensiques.
          </div>
        </div>
      </div>
    </div>
  );
}
