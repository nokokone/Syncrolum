'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  Check,
  ShieldCheck,
  Star,
  ExternalLink,
  Loader2,
  Grid,
  Sparkles,
  Layers,
  ChevronLeft,
  ChevronRight,
  Download,
  CheckCircle2,
  Package,
} from 'lucide-react';

export const MARKETPLACE_CATEGORIES = [
  { key: 'ALL', label: 'Toutes les catégories' },
  { key: 'ACCOUNTING_PAYMENTS', label: 'Comptabilité & Paiements' },
  { key: 'ADVERTISING', label: 'Publicité & Ads' },
  { key: 'ANALYTICS_DATA', label: 'Analytics & Données' },
  { key: 'CALLING', label: 'Téléphonie & Appels' },
  { key: 'CMS', label: 'CMS & Sites' },
  { key: 'CRM', label: 'CRM & Contacts' },
  { key: 'CUSTOMER_SUCCESS', label: 'Support & Succès Client' },
  { key: 'DATA_MANAGEMENT', label: 'Gestion des données' },
  { key: 'ECOMMERCE', label: 'E-Commerce' },
  { key: 'EMAIL', label: 'Email Marketing' },
  { key: 'LEAD_GENERATION', label: 'Génération de Leads' },
  { key: 'MARKETING_AUTOMATION', label: 'Automatisation Marketing' },
];

interface AppItem {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  developerName: string;
  distributionType: string;
  pricingType: string;
  priceCents: number;
  whiteLabelVerified: boolean;
  rating: number;
  reviewsCount: number;
  isInstalled: boolean;
  iconUrl?: string | null;
}

interface AppMarketplaceCatalogProps {
  basePath: string; // e.g. '/fr/agency/app-marketplace' or '/fr/app/app-marketplace'
  locale: string;
  mode?: 'AGENCY' | 'SUBACCOUNT';
}

export function AppMarketplaceCatalog({
  basePath,
  locale,
  mode = 'AGENCY',
}: AppMarketplaceCatalogProps) {
  const [tab, setTab] = useState<'ALL' | 'INSTALLED'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [apps, setApps] = useState<AppItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [installedCount, setInstalledCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApps();
  }, [tab, selectedCategory, search, page]);

  const fetchApps = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        tab,
        page: page.toString(),
        limit: '12',
      });
      if (selectedCategory !== 'ALL') params.set('category', selectedCategory);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`/api/syncrolum/marketplace/apps?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setApps(json.apps || []);
        setTotalCount(json.pagination?.total || 0);
        setTotalPages(json.pagination?.totalPages || 1);
        if (json.counts) {
          setInstalledCount(json.counts.installed || 0);
        }
      }
    } catch (err) {
      console.error('Failed to load apps:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 font-sans">
      {/* Top Banner / Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-600/20">
              {mode === 'AGENCY' ? 'App Marketplace Agence' : 'Marketplace Sous-Compte'}
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-medium text-slate-500">
              Applications & Connecteurs certifiés
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Applications Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Découvrez et installez des applications et passerelles pour enrichir votre écosystème
            Syncrolum.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => {
              setTab('ALL');
              setPage(1);
            }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === 'ALL'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Toutes les apps
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('INSTALLED');
              setPage(1);
            }}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === 'INSTALLED'
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Apps installées</span>
            {installedCount > 0 && (
              <span className="rounded-full bg-teal-100 px-1.5 py-0.2 text-[10px] font-bold text-teal-800">
                {installedCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Grid: Categories (Left 25%) + Apps Grid (Right 75%) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Categories Filter */}
        <div className="lg:col-span-3">
          <div className="sticky top-6 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 px-2">
              Catégories
            </h3>

            <div className="space-y-1">
              {MARKETPLACE_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.key);
                      setPage(1);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-left transition ${
                      isSelected
                        ? 'bg-teal-50 text-teal-800 font-bold border-l-2 border-teal-600'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Search + Counter + Apps Grid */}
        <div className="lg:col-span-9 space-y-6">
          {/* Search bar & Apps Count Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Rechercher une application, une passerelle..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-9.5 pr-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
            </div>

            <div className="text-xs font-semibold text-slate-500">
              {totalCount} application{totalCount > 1 ? 's' : ''} disponible
              {totalCount > 1 ? 's' : ''}
            </div>
          </div>

          {/* Cards Grid */}
          {loading ? (
            <div className="flex h-72 items-center justify-center">
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
                <p className="text-xs text-slate-500 font-medium">Chargement du catalogue...</p>
              </div>
            </div>
          ) : apps.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-xs">
              <Package className="mx-auto h-12 w-12 text-slate-300" />
              <h3 className="mt-3 text-sm font-bold text-slate-900">Aucune application trouvée</h3>
              <p className="mt-1 text-xs text-slate-500">
                Essayez d'ajuster votre recherche ou sélectionnez une autre catégorie.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {apps.map((app) => (
                <Link
                  key={app.id}
                  href={`${basePath}/${app.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-400 hover:shadow-md"
                >
                  <div>
                    {/* Header: Logo + Badges */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white font-bold text-sm shadow-xs group-hover:scale-105 transition">
                        {app.name.slice(0, 2).toUpperCase()}
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        {app.isInstalled ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                            <Check className="h-3 w-3" />
                            Installée
                          </span>
                        ) : app.pricingType === 'FREE' ? (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            Gratuit
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                            {(app.priceCents / 100).toFixed(0)} $/mois
                          </span>
                        )}

                        {app.whiteLabelVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800 border border-teal-200">
                            <ShieldCheck className="h-3 w-3 text-teal-600" />
                            Marque Blanche
                          </span>
                        )}
                      </div>
                    </div>

                    {/* App Title & Tagline */}
                    <div className="mt-3.5">
                      <h4 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition">
                        {app.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                        Par {app.developerName}
                      </p>
                      <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {app.tagline}
                      </p>
                    </div>
                  </div>

                  {/* Card Footer: Rating & Action */}
                  <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-bold text-slate-800">{app.rating.toFixed(1)}</span>
                      <span className="text-[11px] text-slate-400">({app.reviewsCount})</span>
                    </div>

                    <span className="font-semibold text-teal-700 group-hover:underline">
                      Voir la fiche →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Précédent
              </button>

              <span className="text-xs text-slate-500">
                Page <span className="font-bold text-slate-800">{page}</span> sur{' '}
                <span className="font-bold text-slate-800">{totalPages}</span>
              </span>

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Suivant
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
