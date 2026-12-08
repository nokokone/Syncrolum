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
  ShieldCheck,
  CreditCard,
  MessageSquare,
} from 'lucide-react';
import { ClientPortalView, type PortalConfigData } from './ClientPortalView';
import { CoursesProductsView, type CourseProductItem } from './CoursesProductsView';
import { CourseOffersView, type CourseOfferItem } from './CourseOffersView';
import { CommunitiesView, type CommunityGroupItem } from './CommunitiesView';
import {
  CredentialsView,
  type CredentialTemplateItem,
  type IssuedCredentialItem,
} from './CredentialsView';
import { MarketplaceView } from './MarketplaceView';
import { MembershipsHubView } from '@/components/part6/memberships/MembershipsHubView';
import { CoursePricingAndDunning } from '@/components/lms/CoursePricingAndDunning';
import { CommunityAndReminderHub } from '@/components/lms/CommunityAndReminderHub';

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
  // Navigation 6 onglets principaux
  const [mainTab, setMainTab] = useState<
    'portal' | 'courses' | 'communities' | 'credentials' | 'marketplace' | 'part6-certifying'
  >('portal');

  // Sous-onglets
  const [portalSubTab, setPortalSubTab] = useState<'dashboard' | 'settings' | 'mobile'>(
    'dashboard',
  );
  const [coursesSubTab, setCoursesSubTab] = useState<
    'dashboard' | 'products' | 'offers' | 'pricing-dunning' | 'analytics' | 'settings'
  >('products');
  const [communitiesSubTab, setCommunitiesSubTab] = useState<
    'groups' | 'community-hub' | 'settings' | 'mobile'
  >('groups');

  // Menus déroulants
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  function handleSelectSub(
    main: 'portal' | 'courses' | 'communities',
    sub:
      | 'dashboard'
      | 'settings'
      | 'mobile'
      | 'products'
      | 'offers'
      | 'pricing-dunning'
      | 'analytics'
      | 'groups'
      | 'community-hub',
  ) {
    setMainTab(main);
    if (main === 'portal') setPortalSubTab(sub as 'dashboard' | 'settings' | 'mobile');
    if (main === 'courses')
      setCoursesSubTab(
        sub as 'dashboard' | 'products' | 'offers' | 'pricing-dunning' | 'analytics' | 'settings',
      );
    if (main === 'communities')
      setCommunitiesSubTab(sub as 'groups' | 'community-hub' | 'settings' | 'mobile');
    setOpenDropdown(null);
  }

  return (
    <div className="space-y-6">
      {/* HEADER SUPÉRIEUR DU MODULE FORMATIONS & LMS */}
      <div className="bg-white border-b border-[#E3DDD2] px-6 py-5 -mx-6 -mt-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[#E3DDD2]/60">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1FD67A]"></span>
              <h1 className="text-xl font-bold text-[#0E1512] tracking-tight">
                Formations & Académie (Memberships)
              </h1>
            </div>
            <p className="text-xs text-[#4A5550] mt-0.5">
              Pilotez votre portail apprenant, vos cours en ligne, vos offres d’accès, communautés
              et certificats officiels.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#6E7A74]">
              Portail :{' '}
              <strong className="text-[#0E1512] font-semibold">
                /portal/{portalConfig.portalSlug}
              </strong>
            </span>
          </div>
        </div>

        {/* BARRE DE NAVIGATION SUPÉRIEURE AVEC MENUS DÉROULANTS (Standard Contacts "Super") */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-2 relative z-30 pt-1">
          {/* ONGLET 1 : PORTAIL CLIENT ▾ */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (mainTab !== 'portal') setMainTab('portal');
                setOpenDropdown(openDropdown === 'portal' ? null : 'portal');
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
                mainTab === 'portal'
                  ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                  : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
              }`}
            >
              <Globe
                className={`w-4 h-4 ${mainTab === 'portal' ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
              />
              <span>Portail Client</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  openDropdown === 'portal' ? 'rotate-180 text-[#0E1512]' : 'text-[#6E7A74]'
                }`}
              />
            </button>

            {openDropdown === 'portal' && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setOpenDropdown(null)} />
                <div className="absolute top-full left-0 mt-2 w-64 rounded-[14px] bg-white border border-[#E3DDD2] shadow-2xl py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3.5 py-1.5 text-[10px] font-bold text-[#6E7A74] uppercase tracking-wider border-b border-[#E3DDD2]/60 mb-1">
                    Espace Portail Apprenant
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectSub('portal', 'dashboard')}
                    className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center gap-2.5 text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5 text-[#6E7A74]" />
                    <span>Tableau de bord</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSub('portal', 'settings')}
                    className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center gap-2.5 text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#6E7A74]" />
                    <span>Paramètres (6 cartes)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSub('portal', 'mobile')}
                    className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center gap-2.5 text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-[#6E7A74]" />
                    <span>Application mobile (PWA)</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* ONGLET 2 : COURS ▾ */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (mainTab !== 'courses') setMainTab('courses');
                setOpenDropdown(openDropdown === 'courses' ? null : 'courses');
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
                mainTab === 'courses'
                  ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                  : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
              }`}
            >
              <BookOpen
                className={`w-4 h-4 ${mainTab === 'courses' ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
              />
              <span>Cours</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  openDropdown === 'courses' ? 'rotate-180 text-[#0E1512]' : 'text-[#6E7A74]'
                }`}
              />
            </button>

            {openDropdown === 'courses' && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setOpenDropdown(null)} />
                <div className="absolute top-full left-0 mt-2 w-64 rounded-[14px] bg-white border border-[#E3DDD2] shadow-2xl py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3.5 py-1.5 text-[10px] font-bold text-[#6E7A74] uppercase tracking-wider border-b border-[#E3DDD2]/60 mb-1">
                    Gestion des Cours & Formations
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectSub('courses', 'products')}
                    className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center gap-2.5 text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <FolderKanban className="w-3.5 h-3.5 text-[#6E7A74]" />
                    <span>Produits & Formations</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSub('courses', 'offers')}
                    className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center gap-2.5 text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <Tag className="w-3.5 h-3.5 text-[#6E7A74]" />
                    <span>Offres & Checkout</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSub('courses', 'pricing-dunning')}
                    className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center gap-2.5 text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-[#6E7A74]" />
                    <span>Tarification, Dunning & DGI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSub('courses', 'analytics')}
                    className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center gap-2.5 text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <BarChart2 className="w-3.5 h-3.5 text-[#6E7A74]" />
                    <span>Analytique des cours</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* ONGLET 3 : COMMUNAUTÉS ▾ */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (mainTab !== 'communities') setMainTab('communities');
                setOpenDropdown(openDropdown === 'communities' ? null : 'communities');
              }}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
                mainTab === 'communities'
                  ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                  : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
              }`}
            >
              <Users
                className={`w-4 h-4 ${mainTab === 'communities' ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
              />
              <span>Communautés</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  openDropdown === 'communities' ? 'rotate-180 text-[#0E1512]' : 'text-[#6E7A74]'
                }`}
              />
            </button>

            {openDropdown === 'communities' && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setOpenDropdown(null)} />
                <div className="absolute top-full left-0 mt-2 w-64 rounded-[14px] bg-white border border-[#E3DDD2] shadow-2xl py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3.5 py-1.5 text-[10px] font-bold text-[#6E7A74] uppercase tracking-wider border-b border-[#E3DDD2]/60 mb-1">
                    Groupes & Communautés
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectSub('communities', 'groups')}
                    className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center gap-2.5 text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[#6E7A74]" />
                    <span>Groupes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSub('communities', 'community-hub')}
                    className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center gap-2.5 text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#6E7A74]" />
                    <span>Salons & Rappels WhatsApp (J+2)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSub('communities', 'mobile')}
                    className="w-full text-left px-3.5 py-2.5 transition-colors flex items-center gap-2.5 text-[#0E1512] hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-[#6E7A74]" />
                    <span>Application mobile</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* ONGLET 4 : CERTIFICATS & BADGES (CREDENTIALS) */}
          <button
            type="button"
            onClick={() => {
              setMainTab('credentials');
              setOpenDropdown(null);
            }}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
              mainTab === 'credentials'
                ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
            }`}
          >
            <Award
              className={`w-4 h-4 ${mainTab === 'credentials' ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
            />
            <span>Certificats & Badges</span>
          </button>

          {/* ONGLET 5 : MARKETPLACE */}
          <button
            type="button"
            onClick={() => {
              setMainTab('marketplace');
              setOpenDropdown(null);
            }}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
              mainTab === 'marketplace'
                ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
            }`}
          >
            <ShoppingBag
              className={`w-4 h-4 ${mainTab === 'marketplace' ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
            />
            <span>Marketplace</span>
          </button>

          {/* ONGLET 6 : LMS CERTIFIANT V2 (PARTIE 6) */}
          <button
            type="button"
            onClick={() => {
              setMainTab('part6-certifying');
              setOpenDropdown(null);
            }}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap cursor-pointer ${
              mainTab === 'part6-certifying'
                ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
            }`}
          >
            <ShieldCheck
              className={`w-4 h-4 ${mainTab === 'part6-certifying' ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
            />
            <span>Académie eIDAS & DGI (V2)</span>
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

        {mainTab === 'courses' && coursesSubTab === 'pricing-dunning' && (
          <CoursePricingAndDunning />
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

        {mainTab === 'communities' && communitiesSubTab === 'community-hub' && (
          <CommunityAndReminderHub />
        )}

        {mainTab === 'communities' && communitiesSubTab !== 'community-hub' && (
          <CommunitiesView initialGroups={communities} portalSlug={portalConfig.portalSlug} />
        )}

        {mainTab === 'credentials' && (
          <CredentialsView
            initialTemplates={templates}
            initialIssued={issued}
            availableCourses={products.map((p) => ({ id: p.id, title: p.title }))}
          />
        )}

        {mainTab === 'marketplace' && <MarketplaceView />}

        {mainTab === 'part6-certifying' && <MembershipsHubView />}
      </div>
    </div>
  );
}
