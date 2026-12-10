'use client';

/* =======================================================================
   V23 — Barre d'onglets structurels du Marketing de Réseau.

   5 onglets qui couvrent le brief projet élargi :
   1. Vue d'ensemble & Rangs → /network-marketing (NetworkMarketingHub)
   2. Arbre & Généalogie Réseau → /network-marketing/tree (NetworkTree V3)
   3. Duplication MLM (Tunnels & IA) → /duplication (DuplicationClient)
   4. Commissions & Primes → /network-marketing/commissions (V23)
   5. Tunnels & Outils d'Équipe → /network-marketing/tools (V23)

   L'onglet actif est détecté automatiquement via usePathname : chaque
   page de la refonte monte simplement <MlmStructuralTabs locale={locale}/>
   et la barre résout l'actif à partir de son propre chemin — pas de
   prop active à propager.

   Chaque onglet est un <Link> — pas de switch client-side qui remonte
   tout le DOM. Préserve le SSR + la deep linking + la restauration de
   scroll de Next.js App Router.
   ======================================================================= */

import { Link } from '@/i18n/navigation';
import { usePathname } from 'next/navigation';
import { GitBranch, Layers, LineChart, Share2, Trophy, type LucideIcon } from 'lucide-react';

interface MlmStructuralTabsProps {
  locale: string;
}

type StructuralTab = {
  key: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  href: string;
  matchPrefix: string;
};

function buildTabs(locale: string): readonly StructuralTab[] {
  return [
    {
      key: 'overview',
      label: "Vue d'ensemble & Rangs",
      shortLabel: "Vue d'ensemble",
      icon: Trophy,
      href: `/${locale}/app/network-marketing`,
      matchPrefix: `/${locale}/app/network-marketing`,
    },
    {
      key: 'tree',
      label: 'Arbre & Généalogie Réseau',
      shortLabel: 'Arbre',
      icon: GitBranch,
      href: `/${locale}/app/network-marketing/tree`,
      matchPrefix: `/${locale}/app/network-marketing/tree`,
    },
    {
      key: 'duplication',
      label: 'Duplication MLM (Tunnels & IA)',
      shortLabel: 'Duplication',
      icon: Share2,
      href: `/${locale}/app/duplication`,
      matchPrefix: `/${locale}/app/duplication`,
    },
    {
      key: 'commissions',
      label: 'Commissions & Primes',
      shortLabel: 'Commissions',
      icon: LineChart,
      href: `/${locale}/app/network-marketing/commissions`,
      matchPrefix: `/${locale}/app/network-marketing/commissions`,
    },
    {
      key: 'tools',
      label: "Tunnels & Outils d'Équipe",
      shortLabel: 'Outils',
      icon: Layers,
      href: `/${locale}/app/network-marketing/tools`,
      matchPrefix: `/${locale}/app/network-marketing/tools`,
    },
  ] as const;
}

/**
 * Détermine l'onglet actif à partir du pathname courant. L'onglet "Vue
 * d'ensemble" ne doit matcher que l'URL racine du module — sinon il
 * s'activerait aussi sur /tree, /commissions, etc. (tous préfixés par
 * /network-marketing). Les 4 autres onglets matchent leur préfixe.
 */
function resolveActiveKey(pathname: string, tabs: readonly StructuralTab[]): string | null {
  // Ordre important : les préfixes les plus spécifiques gagnent.
  const sortedByLength = [...tabs].sort((a, b) => b.matchPrefix.length - a.matchPrefix.length);
  for (const t of sortedByLength) {
    if (pathname === t.matchPrefix || pathname.startsWith(`${t.matchPrefix}/`)) {
      return t.key;
    }
  }
  return null;
}

export function MlmStructuralTabs({ locale }: MlmStructuralTabsProps) {
  const pathname = usePathname() ?? '';
  const tabs = buildTabs(locale);
  const activeKey = resolveActiveKey(pathname, tabs);

  return (
    <nav
      aria-label="Navigation structurelle du module Marketing de réseau"
      className="overflow-hidden rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex overflow-x-auto">
        {tabs.map(({ key, label, shortLabel, icon: Icon, href }) => {
          const isActive = key === activeKey;
          return (
            <Link
              key={key}
              href={href}
              prefetch={false}
              aria-current={isActive ? 'page' : undefined}
              className={`group inline-flex min-w-fit flex-1 items-center justify-center gap-2 border-b-2 px-4 py-4 whitespace-nowrap text-sm font-semibold transition-colors ${
                isActive
                  ? 'border-[#1FD67A] bg-[#1FD67A]/10 text-[#0B5D35]'
                  : 'border-transparent text-[#4A5550] hover:border-[#1FD67A] hover:bg-[#1FD67A]/5 hover:text-[#0B5D35]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{shortLabel}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
