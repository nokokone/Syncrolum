'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  User,
  CreditCard,
  Users2,
  Kanban,
  Calendar,
  Mail,
  PhoneCall,
  Star,
  Boxes,
  FormInput,
  Variable,
  Globe,
  PlugZap,
  Target,
  Search,
  Settings,
} from 'lucide-react';

interface NavItem {
  id: string;
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export function SettingsSidebar({ locale }: { locale: string }) {
  const pathname = usePathname();
  const [search, setSearch] = useState('');

  const groups: NavGroup[] = [
    {
      title: 'MON ENTREPRISE',
      items: [
        {
          id: 'business-profile',
          name: "Profil d'entreprise",
          href: `/${locale}/app/settings/business-profile`,
          icon: Building2,
        },
        {
          id: 'profile',
          name: 'Mon Profil',
          href: `/${locale}/app/settings/profile`,
          icon: User,
        },
        {
          id: 'billing',
          name: 'Facturation',
          href: `/${locale}/app/settings/billing`,
          icon: CreditCard,
        },
        {
          id: 'staff',
          name: 'Mon Équipe (My Staff)',
          href: `/${locale}/app/settings/staff`,
          icon: Users2,
        },
        {
          id: 'pipelines',
          name: 'Opportunités & Pipelines',
          href: `/${locale}/app/settings/pipelines`,
          icon: Kanban,
        },
      ],
    },
    {
      title: 'SERVICES MÉTIER',
      items: [
        {
          id: 'calendars',
          name: 'Calendriers',
          href: `/${locale}/app/settings/calendars`,
          icon: Calendar,
        },
        {
          id: 'email',
          name: 'Services Email',
          href: `/${locale}/app/settings/email`,
          icon: Mail,
        },
        {
          id: 'phone-numbers',
          name: 'Numéros de téléphone',
          href: `/${locale}/app/settings/phone-numbers`,
          icon: PhoneCall,
        },
        {
          id: 'whatsapp',
          name: 'WhatsApp & SMS',
          href: `/${locale}/app/settings/whatsapp`,
          icon: PlugZap,
        },
        {
          id: 'reputation',
          name: 'Réputation',
          href: `/${locale}/app/settings/reputation`,
          icon: Star,
        },
      ],
    },
    {
      title: 'AUTRES PARAMÈTRES',
      items: [
        {
          id: 'objects',
          name: 'Objets',
          href: `/${locale}/app/settings/objects`,
          icon: Boxes,
        },
        {
          id: 'custom-fields',
          name: 'Champs personnalisés',
          href: `/${locale}/app/settings/custom-fields`,
          icon: FormInput,
        },
        {
          id: 'custom-values',
          name: 'Valeurs personnalisées',
          href: `/${locale}/app/settings/custom-values`,
          icon: Variable,
        },
        {
          id: 'domains',
          name: 'Domaines & Redirections',
          href: `/${locale}/app/settings/domains`,
          icon: Globe,
        },
        {
          id: 'integrations',
          name: 'Intégrations',
          href: `/${locale}/app/settings/integrations`,
          icon: PlugZap,
        },
        {
          id: 'scoring',
          name: 'Gestion du Scoring',
          href: `/${locale}/app/settings/scoring`,
          icon: Target,
        },
      ],
    },
  ];

  const filteredGroups = groups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) =>
        item.name.toLowerCase().includes(search.toLowerCase()),
      ),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <aside className="w-64 flex-shrink-0 border-r border-slate-200 bg-white flex flex-col h-[calc(100vh-4rem)]">
      {/* Top Back Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between">
        <Link
          href={`/${locale}/app`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-teal-700 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Retour au tableau de bord</span>
        </Link>
      </div>

      {/* Title & Quick Filter */}
      <div className="p-4 pb-2">
        <div className="flex items-center gap-2 text-slate-900 font-bold text-base mb-3">
          <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
            <Settings className="w-4 h-4" />
          </div>
          <span>Paramètres</span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Filtrer les paramètres..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 transition"
          />
        </div>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        {filteredGroups.map((group) => (
          <div key={group.title}>
            <div className="px-2.5 mb-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              {group.title}
            </div>
            <nav className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-lg transition-colors ${
                      isActive
                        ? 'bg-teal-50 text-teal-800 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? 'text-teal-700' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate flex-1">{item.name}</span>
                    {item.badge && (
                      <span className="text-[10px] bg-teal-100 text-teal-700 px-1.5 py-0.5 rounded-full font-semibold">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>
    </aside>
  );
}
