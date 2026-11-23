'use client';

import { useState } from 'react';
import {
  Globe,
  BookOpen,
  Users,
  Award,
  ShoppingBag,
  ChevronDown,
  LayoutDashboard,
  Settings,
  Smartphone,
  Tag,
  BarChart2,
  FolderKanban,
} from 'lucide-react';
import { ClientPortalView, type PortalConfigData } from './ClientPortalView';
import { CoursesProductsView, type CourseProductItem } from './CoursesProductsView';
import { CourseOffersView, type CourseOfferItem } from './CourseOffersView';
import { CommunitiesView, type CommunityGroupItem } from './CommunitiesView';
import { CredentialsView, type CredentialTemplateItem, type IssuedCredentialItem } from './CredentialsView';
import { MarketplaceView } from './MarketplaceView';

export interface MembershipsHubClientProps {
  portalConfig: PortalConfigData;
  stats: {
    totalMembers: number;
    activeMembers: number;
    coursesCount: number;
    communitiesCount: number;
    certificatesCount: number;
  };
  recentMembers: Array<{
    id: string;
    email: string;
    fullName: string | null;
    status: string;
    createdAt: string;
  }>;
  products: CourseProductItem[];
  offers: CourseOfferItem[];
  communities: CommunityGroupItem[];
  templates: CredentialTemplateItem[];
  issued: IssuedCredentialItem[];
}

export function MembershipsHubClient({
  portalConfig,
  stats,
  recentMembers,
  products,
  offers,
  communities,
  templates,
  issued,
}: MembershipsHubClientProps) {
  // Navigation 5 onglets principaux
  const [mainTab, setMainTab] = useState<'portal' | 'courses' | 'communities' | 'credentials' | 'marketplace'>('portal');

  // Sous-onglets
  const [portalSubTab, setPortalSubTab] = useState<'dashboard' | 'settings' | 'mobile'>('dashboard');
  const [coursesSubTab, setCoursesSubTab] = useState<'dashboard' | 'products' | 'offers' | 'analytics' | 'settings'>('products');
  const [communitiesSubTab, setCommunitiesSubTab] = useState<'groups' | 'settings' | 'mobile'>('groups');

  // Menus déroulants
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  function handleSelectSub(
    main: 'portal' | 'courses' | 'communities',
    sub: 'dashboard' | 'settings' | 'mobile' | 'products' | 'offers' | 'analytics' | 'groups'
  ) {
    setMainTab(main);
    if (main === 'portal') setPortalSubTab(sub as 'dashboard' | 'settings' | 'mobile');
    if (main === 'courses') setCoursesSubTab(sub as 'dashboard' | 'products' | 'offers' | 'analytics' | 'settings');
    if (main === 'communities') setCommunitiesSubTab(sub as 'groups' | 'settings' | 'mobile');
    setOpenDropdown(null);
  }

  return (
    <div className="space-y-6">
      {/* HEADER SUPÉRIEUR DU MODULE FORMATIONS & LMS */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 -mx-6 -mt-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span>
              <h1 className="text-xl font-bold text-slate-900">Formations & Académie (Memberships)</h1>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilotez votre portail apprenant, vos cours en ligne, vos offres d’accès, communautés et certificats officiels.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">
              Portail : <strong className="text-teal-700">/portal/{portalConfig.portalSlug}</strong>
            </span>
          </div>
        </div>

        {/* BARRE DE NAVIGATION 5 ONGLETS SUPÉRIEURS AVEC MENUS DÉROULANTS */}
        <div className="flex items-center gap-1 pt-3 text-xs font-semibold overflow-x-visible relative">
          {/* ONGLET 1 : PORTAIL CLIENT ▾ */}
          <div className="relative">
            <button
              onClick={() => {
                if (mainTab !== 'portal') setMainTab('portal');
                setOpenDropdown(openDropdown === 'portal' ? null : 'portal');
              }}
              className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition ${
                mainTab === 'portal'
                  ? 'bg-teal-50 text-teal-700 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Portail Client
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {openDropdown === 'portal' && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40 text-xs font-medium text-slate-700">
                <button
                  onClick={() => handleSelectSub('portal', 'dashboard')}
                  className="w-full text-left px-3 py-1.5 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-slate-400" />
                  Tableau de bord
                </button>
                <button
                  onClick={() => handleSelectSub('portal', 'settings')}
                  className="w-full text-left px-3 py-1.5 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  Paramètres (6 cartes)
                </button>
                <button
                  onClick={() => handleSelectSub('portal', 'mobile')}
                  className="w-full text-left px-3 py-1.5 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
                >
                  <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                  Application mobile (PWA)
                </button>
              </div>
            )}
          </div>

          {/* ONGLET 2 : COURS ▾ */}
          <div className="relative">
            <button
              onClick={() => {
                if (mainTab !== 'courses') setMainTab('courses');
                setOpenDropdown(openDropdown === 'courses' ? null : 'courses');
              }}
              className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition ${
                mainTab === 'courses'
                  ? 'bg-teal-50 text-teal-700 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Cours
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {openDropdown === 'courses' && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40 text-xs font-medium text-slate-700">
                <button
                  onClick={() => handleSelectSub('courses', 'products')}
                  className="w-full text-left px-3 py-1.5 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
                >
                  <FolderKanban className="w-3.5 h-3.5 text-slate-400" />
                  Produits & Formations
                </button>
                <button
                  onClick={() => handleSelectSub('courses', 'offers')}
                  className="w-full text-left px-3 py-1.5 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
                >
                  <Tag className="w-3.5 h-3.5 text-slate-400" />
                  Offres & Checkout
                </button>
                <button
                  onClick={() => handleSelectSub('courses', 'analytics')}
                  className="w-full text-left px-3 py-1.5 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
                >
                  <BarChart2 className="w-3.5 h-3.5 text-slate-400" />
                  Analytique des cours
                </button>
              </div>
            )}
          </div>

          {/* ONGLET 3 : COMMUNAUTÉS ▾ */}
          <div className="relative">
            <button
              onClick={() => {
                if (mainTab !== 'communities') setMainTab('communities');
                setOpenDropdown(openDropdown === 'communities' ? null : 'communities');
              }}
              className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition ${
                mainTab === 'communities'
                  ? 'bg-teal-50 text-teal-700 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Communautés
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {openDropdown === 'communities' && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40 text-xs font-medium text-slate-700">
                <button
                  onClick={() => handleSelectSub('communities', 'groups')}
                  className="w-full text-left px-3 py-1.5 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
                >
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  Groupes
                </button>
                <button
                  onClick={() => handleSelectSub('communities', 'mobile')}
                  className="w-full text-left px-3 py-1.5 hover:bg-teal-50 hover:text-teal-700 flex items-center gap-2"
                >
                  <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                  Application mobile
                </button>
              </div>
            )}
          </div>

          {/* ONGLET 4 : CERTIFICATS & BADGES (CREDENTIALS) */}
          <button
            onClick={() => {
              setMainTab('credentials');
              setOpenDropdown(null);
            }}
            className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition ${
              mainTab === 'credentials'
                ? 'bg-teal-50 text-teal-700 font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Certificats & Badges (Credentials)
          </button>

          {/* ONGLET 5 : MARKETPLACE */}
          <button
            onClick={() => {
              setMainTab('marketplace');
              setOpenDropdown(null);
            }}
            className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition ${
              mainTab === 'marketplace'
                ? 'bg-teal-50 text-teal-700 font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Marketplace
          </button>
        </div>
      </div>

      {/* CONTENU PRINCIPAL SELON ONGLET ACTIF */}
      <div className="mt-4">
        {mainTab === 'portal' && (
          <ClientPortalView
            initialConfig={portalConfig}
            stats={stats}
            recentMembers={recentMembers}
            subTab={portalSubTab}
            onSubTabChange={(sub) => setPortalSubTab(sub)}
          />
        )}

        {mainTab === 'courses' && coursesSubTab === 'products' && (
          <CoursesProductsView
            initialProducts={products}
            portalSlug={portalConfig.portalSlug}
            communities={communities.map((c) => ({ id: c.id, name: c.name }))}
            credentialTemplates={templates.map((t) => ({ id: t.id, title: t.title }))}
          />
        )}

        {mainTab === 'courses' && coursesSubTab === 'offers' && (
          <CourseOffersView
            initialOffers={offers}
            availableCourses={products.map((p) => ({ id: p.id, title: p.title }))}
            portalSlug={portalConfig.portalSlug}
          />
        )}

        {mainTab === 'courses' && coursesSubTab === 'analytics' && (
          <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900">Analytique Globale des Cours</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-teal-50/50 border border-teal-100 rounded-lg">
                <span className="text-xs text-slate-500 font-medium">Taux d'achèvement moyen</span>
                <div className="text-2xl font-bold text-teal-700 mt-1">74%</div>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="text-xs text-slate-500 font-medium">Apprenants inscrits</span>
                <div className="text-2xl font-bold text-slate-900 mt-1">{stats.totalMembers}</div>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="text-xs text-slate-500 font-medium">Formations actives</span>
                <div className="text-2xl font-bold text-slate-900 mt-1">{products.length}</div>
              </div>
            </div>
          </div>
        )}

        {mainTab === 'communities' && (
          <CommunitiesView
            initialGroups={communities}
            portalSlug={portalConfig.portalSlug}
          />
        )}

        {mainTab === 'credentials' && (
          <CredentialsView
            initialTemplates={templates}
            initialIssued={issued}
            availableCourses={products.map((p) => ({ id: p.id, title: p.title }))}
          />
        )}

        {mainTab === 'marketplace' && (
          <MarketplaceView />
        )}
      </div>
    </div>
  );
}
