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
  Globe,
  PlugZap,
  Target,
  Search,
  Settings,
  Tag,
  Key,
  FlaskConical,
  FormInput,
  Variable,
  MessageSquare,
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
      title: 'MON ENTREPRISE (MY BUSINESS)',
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
          id: 'staff',
          name: 'Mon Équipe (My Staff)',
          href: `/${locale}/app/settings/staff`,
          icon: Users2,
        },
        {
          id: 'billing',
          name: 'Facturation & Portefeuille (Billing)',
          href: `/${locale}/app/settings/billing`,
          icon: CreditCard,
        },
      ],
    },
    {
      title: 'PARAMÈTRES SYSTÈME & CRM (SYSTEM & CRM)',
      items: [
        {
          id: 'pipelines',
          name: 'Pipelines & Étapes',
          href: `/${locale}/app/settings/pipelines`,
          icon: Kanban,
        },
        {
          id: 'custom-fields',
          name: 'Champs personnalisés (Custom Fields)',
          href: `/${locale}/app/settings/custom-fields`,
          icon: FormInput,
        },
        {
          id: 'custom-values',
          name: 'Valeurs personnalisées (Custom Values)',
          href: `/${locale}/app/settings/custom-values`,
          icon: Variable,
        },
        {
          id: 'calendars',
          name: 'Calendriers (Calendars)',
          href: `/${locale}/app/settings/calendars`,
          icon: Calendar,
        },
        {
          id: 'domains',
          name: 'Domaines & Redirections URL',
          href: `/${locale}/app/settings/domains`,
          icon: Globe,
        },
        {
          id: 'tags',
          name: 'Tags & Labels',
          href: `/${locale}/app/settings/tags`,
          icon: Tag,
        },
        {
          id: 'scoring',
          name: 'Gestion du Scoring',
          href: `/${locale}/app/settings/scoring`,
          icon: Target,
        },
      ],
    },
    {
      title: 'INTÉGRATIONS & CANAUX (INTEGRATIONS & CHANNELS)',
      items: [
        {
          id: 'integrations',
          name: 'Intégrations',
          href: `/${locale}/app/settings/integrations`,
          icon: PlugZap,
        },
        {
          id: 'email',
          name: 'Services Email',
          href: `/${locale}/app/settings/email`,
          icon: Mail,
        },
        {
          id: 'whatsapp',
          name: 'SMS & WhatsApp',
          href: `/${locale}/app/settings/whatsapp`,
          icon: MessageSquare,
        },
        {
          id: 'phone-numbers',
          name: 'Numéros de téléphone & Appels',
          href: `/${locale}/app/settings/phone-numbers`,
          icon: PhoneCall,
        },
        {
          id: 'api-keys',
          name: 'Clés API & Webhooks',
          href: `/${locale}/app/settings/api-keys`,
          icon: Key,
        },
        {
          id: 'labs',
          name: 'Labs (Fonctionnalités Expérimentales)',
          href: `/${locale}/app/settings/labs`,
          icon: FlaskConical,
          badge: 'Bêta',
        },
      ],
    },
  ];

  const filteredGroups = groups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => item.name.toLowerCase().includes(search.toLowerCase())),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <aside className="w-64 flex-shrink-0 border-r border-[#E3DDD2] bg-white flex flex-col h-[calc(100vh-4rem)]">
      {/* Top Back Header */}
      <div className="p-4 border-b border-[#E3DDD2] flex items-center justify-between">
        <Link
          href={`/${locale}/app`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#0E1512] hover:text-[#0B5D35] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>← Retour vers le sous-compte</span>
        </Link>
      </div>

      {/* Title & Quick Filter */}
      <div className="p-4 pb-2">
        <div className="flex items-center gap-2 text-[#0E1512] font-bold text-base mb-3">
          <div className="w-7 h-7 rounded-lg bg-[#1FD67A]/15 text-[#0B5D35] flex items-center justify-center">
            <Settings className="w-4 h-4" />
          </div>
          <span>Paramètres</span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6E7A74]" />
          <input
            type="text"
            placeholder="Filtrer les paramètres..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF8F4] border border-[#E3DDD2] rounded-[10px] text-[#0E1512] placeholder-[#6E7A74] focus:outline-none focus:border-[#0E1512] transition"
          />
        </div>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        {filteredGroups.map((group) => (
          <div key={group.title}>
            <div className="px-2.5 mb-1.5 text-[10px] font-mono font-bold tracking-wider text-[#6E7A74] uppercase">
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
                    className={`flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-[10px] transition-colors ${
                      isActive
                        ? 'bg-[#0E1512] text-[#1FD67A] font-semibold'
                        : 'text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#1FD67A]' : 'text-[#6E7A74]'}`} />
                    <span className="truncate flex-1">{item.name}</span>
                    {item.badge && (
                      <span className="text-[10px] font-mono bg-[#1FD67A]/15 text-[#0B5D35] px-1.5 py-0.5 rounded-full font-semibold">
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
