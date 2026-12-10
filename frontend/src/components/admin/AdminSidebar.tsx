/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import { Link, usePathname } from '@/i18n/navigation';
import { Logo } from '@/components/ui/Logo';
import {
  LayoutDashboard,
  Building2,
  Users2,
  Shield,
  Share2,
  Boxes,
  Zap,
  PlugZap,
  PhoneCall,
  Globe,
  FileSpreadsheet,
  CreditCard,
  Gauge,
  Bell,
  Lock,
  BarChart3,
  HelpCircle,
  History,
  Activity,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';

export function AdminSidebar({ locale = 'fr' }: { locale?: string }) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const categories = [
    { label: "Vue d'ensemble & Setup", href: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Mon Entreprise', href: '/admin/business', icon: Building2 },
    { label: 'Utilisateurs & Équipe', href: '/admin/team', icon: Users2 },
    { label: 'Rôles & Permissions RBAC', href: '/admin/rbac', icon: Shield },
    { label: 'Configuration Réseau MLM', href: '/admin/mlm-config', icon: Share2 },
    { label: 'Modules & Applications', href: '/admin/modules', icon: Boxes },
    { label: 'Automatisations & Workflows', href: '/admin/automations', icon: Zap },
    { label: 'Intégrations & API', href: '/admin/integrations', icon: PlugZap },
    { label: 'Communication & Téléphonie', href: '/admin/communication', icon: PhoneCall },
    { label: 'Domaines & Branding', href: '/admin/branding', icon: Globe },
    { label: 'Données & Importation', href: '/admin/data-import', icon: FileSpreadsheet },
    { label: 'Abonnement & Facturation', href: '/admin/billing', icon: CreditCard },
    { label: 'Ops Paiements', href: '/admin/payments/overview', icon: Activity },
    { label: 'Consommation & Crédits', href: '/admin/usage', icon: Gauge },
    { label: 'Notifications & Alertes', href: '/admin/notifications', icon: Bell },
    { label: 'Sécurité & Conformité', href: '/admin/security', icon: Lock },
    { label: 'Statistiques & Rapports', href: '/admin/reports', icon: BarChart3 },
    { label: 'Support & Assistance', href: '/admin/support', icon: HelpCircle },
    { label: "Journal d'Activité & Audit", href: '/admin/audit-logs', icon: History },
  ];

  const isActive = (href: string) => {
    if (pathname === href || pathname.startsWith(`${href}/`)) return true;
    if (href === '/admin/dashboard' && pathname === '/admin') return true;
    return false;
  };

  return (
    <aside
      className={`relative flex h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 z-30 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Collapse Toggle */}
      <button
        type="button"
        onClick={() => setIsCollapsed(!isCollapsed)}
        title={isCollapsed ? 'Déplier le menu' : 'Replier le menu'}
        className="absolute -right-3.5 top-1/2 z-40 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-teal-300 bg-teal-600 text-white shadow-md transition hover:bg-teal-700 hover:scale-105"
      >
        {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>

      {/* Brand Header */}
      <div className="border-b border-slate-200 p-4">
        <Link href="/admin/dashboard" className="block">
          <div className="flex items-center gap-2">
            <Logo />
          </div>
        </Link>
        {!isCollapsed && (
          <div className="mt-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 border border-teal-200/60 uppercase tracking-wider">
              <Shield className="h-3 w-3 text-teal-600" />
              ESPACE ADMIN
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Locataire</span>
          </div>
        )}
      </div>

      {/* Switch to Sous-Compte Banner */}
      {!isCollapsed && (
        <div className="p-3 border-b border-slate-100 bg-slate-50/60">
          <Link
            href="/app/dashboard"
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-400 hover:text-teal-800 shadow-2xs transition"
          >
            <div className="flex items-center gap-2">
              <ArrowLeft className="h-3.5 w-3.5 text-teal-600" />
              <span>Mode Sous-Compte</span>
            </div>
            <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-mono">
              Opérations
            </span>
          </Link>
        </div>
      )}

      {/* Navigation (18 Catégories de Gouvernance Locataire) */}
      <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {!isCollapsed && (
          <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Gouvernance d'Entreprise
          </p>
        )}
        {categories.map((cat) => {
          const Icon = cat.icon;
          const active = isActive(cat.href);
          return (
            <Link
              key={cat.href}
              href={cat.href}
              title={isCollapsed ? cat.label : undefined}
              className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                active
                  ? 'bg-teal-50 text-teal-900 font-bold border-s-2 border-teal-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              } ${isCollapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${active ? 'text-teal-600' : 'text-slate-400'}`}
                strokeWidth={1.5}
              />
              {!isCollapsed && <span className="truncate">{cat.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-slate-200 p-3 bg-slate-50/50">
        <Link
          href="/platform/dashboard"
          className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition ${
            isCollapsed ? 'justify-center' : ''
          }`}
          title="Console Super Admin"
        >
          <Sparkles className="h-3.5 w-3.5 text-teal-600 shrink-0" />
          {!isCollapsed && <span className="truncate">Super Admin Platform</span>}
        </Link>
      </div>
    </aside>
  );
}
