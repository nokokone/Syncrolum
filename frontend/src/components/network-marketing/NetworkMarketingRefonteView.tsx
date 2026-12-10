'use client';

import React, { useEffect, useState } from 'react';
import { Users, Network, GitFork, Wallet, Layers, Copy, Share2, Check, Plus } from 'lucide-react';
import { BrandButton } from '@/components/brand/BrandButton';
import { CardSkeleton, TableSkeleton } from '@/components/ui/IvorySkeletons';

type NetworkTab = 'overview' | 'genealogy' | 'duplication' | 'commissions' | 'funnels';

export function NetworkMarketingRefonteView() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<NetworkTab>('overview');
  const [copiedLink, setCopiedLink] = useState(false);
  const [dupCodeInput, setDupCodeInput] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [shareCodes, setShareCodes] = useState<
    Array<{ code: string; label: string; clones: number }>
  >([]);

  const referralLink = 'https://syncrolum.com/join/SYN-0001';

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 250);
    return () => clearTimeout(timer);
  }, []);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
    } catch {
      // Fallback silencieux si le presse-papiers est restreint
    }
    setCopiedLink(true);
    setStatusBanner('Lien de parrainage officiel copié dans le presse-papiers.');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(
      `Rejoins l'espace et démarre avec notre système : ${referralLink}`,
    );
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const handleCreateShareCode = () => {
    const nextCode = `SYNC-TEAM-${String(shareCodes.length + 101)}`;
    setShareCodes((prev) => [
      { code: nextCode, label: 'Pack Duplication Tunnels & Scripts', clones: 0 },
      ...prev,
    ]);
    setStatusBanner(`Code de duplication Leader généré : ${nextCode}`);
  };

  const handleImportSystem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = dupCodeInput.trim().toUpperCase();
    if (!cleaned) return;
    setStatusBanner(
      `Système associé au code « ${cleaned} » importé dans votre espace sans modifier vos contacts ou soldes existants.`,
    );
    setDupCodeInput('');
  };

  const handleCloneFunnel = (code: string, title: string) => {
    setStatusBanner(`Tunnel « ${title} » (${code}) cloné avec succès.`);
  };

  const tabs: Array<{
    id: NetworkTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: "Vue d'ensemble & Rangs", icon: Users },
    { id: 'genealogy', label: 'Arbre & Généalogie Réseau', icon: Network },
    { id: 'duplication', label: 'Duplication MLM (Tunnels & IA)', icon: GitFork },
    { id: 'commissions', label: 'Commissions & Primes', icon: Wallet },
    { id: 'funnels', label: "Tunnels & Outils d'Équipe", icon: Layers },
  ];

  return (
    <div className="space-y-6">
      {/* En-tête principal (sans bouton "Vue classique") */}
      <div className="bg-[#FFFFFF] border border-[#E3DDD2] rounded-[16px] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight text-[#0E1512]">
                Marketing de Réseau
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1FD67A]/15 text-[#0B5D35] border border-[#1FD67A]/35">
                Directeur Rubis
              </span>
            </div>
            <p className="text-xs text-[#4A5550]">
              Pilotez votre réseau, votre duplication automatisée, vos volumes d&apos;équipe et vos
              commissions.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <BrandButton variant="secondary" size="sm" onClick={handleCopyLink}>
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-[#0B5D35]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedLink ? 'Lien copié' : 'Copier mon lien'}</span>
            </BrandButton>

            <BrandButton variant="primary" size="sm" onClick={handleShareWhatsApp}>
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </BrandButton>
          </div>
        </div>

        {/* Barre d'onglets de la refonte */}
        <div className="flex items-center gap-2 border-t border-[#E3DDD2] pt-3 overflow-x-auto text-xs">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-[10px] inline-flex items-center gap-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#1FD67A]/15 text-[#0B5D35] font-semibold border border-[#1FD67A]/40'
                    : 'text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512] font-medium border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {statusBanner && (
        <div className="px-4 py-3 rounded-[12px] bg-[#1FD67A]/15 border border-[#1FD67A]/40 text-xs text-[#0E1512] flex items-center justify-between gap-3">
          <span className="font-medium">{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="font-semibold text-[#0B5D35]"
          >
            Fermer
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CardSkeleton lines={3} />
          <CardSkeleton lines={3} />
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  { label: 'TOTAL ÉQUIPE', value: '148', sub: 'Membres actifs et distributeurs' },
                  { label: 'FILLEULS ACTIFS', value: '112', sub: "76% de taux d'activité" },
                  {
                    label: 'NOUVEAUX CE MOIS',
                    value: '+23',
                    sub: 'Inscrits sur les 30 derniers jours',
                  },
                  {
                    label: 'VOLUME BV GROUPE',
                    value: '45 200 BV',
                    sub: 'G : 24 800 BV | D : 20 400 BV',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-[#FFFFFF] border border-[#E3DDD2] rounded-[16px] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-1.5"
                  >
                    <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#6E7A74]">
                      {kpi.label}
                    </span>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#0E1512]">
                      {kpi.value}
                    </div>
                    <p className="text-xs text-[#4A5550]">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E3DDD2] rounded-[16px] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-[#0E1512]">
                        Progression vers le rang Diamant Noir
                      </h2>
                      <p className="text-[11px] text-[#6E7A74]">Rang actuel : Directeur Rubis</p>
                    </div>
                    <span className="font-mono font-bold text-[#0B5D35]">78%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#F4F1EA] overflow-hidden">
                    <div className="h-full w-[78%] bg-[#1FD67A] rounded-full" />
                  </div>
                  <div className="space-y-2 pt-1">
                    <div className="p-3 rounded-[10px] bg-[#FAF8F4] flex justify-between">
                      <span>Volume Personnel (PV requis)</span>
                      <span className="font-mono font-semibold text-[#0B5D35]">
                        350 / 500 PV (Atteint)
                      </span>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[#FAF8F4] flex justify-between">
                      <span>Volume Branche Faible (BV requis)</span>
                      <span className="font-mono font-semibold text-[#0E1512]">
                        20 400 / 25 000 BV (82%)
                      </span>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[#FAF8F4] flex justify-between">
                      <span>Filleuls Directs Qualifiés</span>
                      <span className="font-mono font-semibold text-[#0E1512]">3 / 4 (Validé)</span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E3DDD2] rounded-[16px] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] flex flex-col justify-between gap-4 text-xs">
                  <div className="space-y-2">
                    <h2 className="text-sm font-bold text-[#0E1512]">
                      Lien de Parrainage Officiel
                    </h2>
                    <p className="text-[#4A5550]">
                      Partagez votre lien exclusif pour inscrire de nouveaux filleuls dans votre
                      équipe.
                    </p>
                    <div className="p-3 rounded-[10px] bg-[#FAF8F4] border border-[#E3DDD2] font-mono text-[11px] text-[#0E1512] truncate">
                      {referralLink}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <BrandButton
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                      onClick={handleCopyLink}
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copier le lien</span>
                    </BrandButton>
                    <BrandButton
                      variant="primary"
                      size="sm"
                      className="flex-1"
                      onClick={handleShareWhatsApp}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </BrandButton>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'duplication' && (
            <div className="space-y-5">
              {/* Bloc Duplication d'Équipe (Effet Viral MLM) */}
              <div className="bg-[#FFFFFF] border border-[#E3DDD2] rounded-[16px] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#0E1512]">
                      Duplication d&apos;Équipe (Effet Viral MLM)
                    </h2>
                    <p className="text-xs text-[#4A5550]">
                      Dupliquez en 1 clic l&apos;intégralité des tunnels, assistants et formations
                      de votre Leader, ou partagez votre propre système à vos filleuls.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <BrandButton
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setStatusBanner(
                          'Mode Filleul actif : entrez un code de duplication ci-dessous pour importer un système.',
                        )
                      }
                    >
                      <span>Importer un Système (Filleul)</span>
                    </BrandButton>
                    <BrandButton variant="primary" size="sm" onClick={handleCreateShareCode}>
                      <span>Partager mon Système (Leader)</span>
                    </BrandButton>
                  </div>
                </div>

                {/* Carte sombre stratégique Import Filleul */}
                <form
                  onSubmit={handleImportSystem}
                  className="rounded-[16px] bg-[#0E1512] text-[#F4F1EA] border border-[#1F2B26] p-6 space-y-4"
                >
                  <span className="inline-block px-3 py-1 rounded-full bg-[#151F1B] border border-[#1F2B26] text-[#1FD67A] font-mono text-[11px] font-semibold">
                    Duplication Instantanée 1-Clic
                  </span>
                  <h3 className="text-lg font-bold text-[#FFFFFF]">
                    Installez la machine de vente de votre Parrain en 10 secondes.
                  </h3>
                  <p className="text-xs text-[#9AA6A0] max-w-3xl">
                    Entrez le code de duplication fourni par votre Leader pour cloner ses tunnels,
                    assistants et modules de formation sans écraser vos données existantes.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <input
                      type="text"
                      value={dupCodeInput}
                      onChange={(e) => setDupCodeInput(e.target.value)}
                      placeholder="EX : SYNC-ABOU-48H"
                      className="flex-1 h-10 px-3.5 rounded-[10px] bg-[#151F1B] border border-[#1F2B26] font-mono text-xs text-[#FFFFFF] placeholder:text-[#6E7A74] focus:outline-none focus:border-[#1FD67A]"
                    />
                    <BrandButton variant="primary" size="md" type="submit">
                      <span>Dupliquer le système en 1 clic</span>
                    </BrandButton>
                  </div>
                </form>

                {/* Codes de duplication Leader */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0E1512]">
                      Mes Codes de Duplication Actifs
                    </h3>
                    <BrandButton variant="primary" size="sm" onClick={handleCreateShareCode}>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nouveau Code de Duplication</span>
                    </BrandButton>
                  </div>

                  {shareCodes.length === 0 ? (
                    <div className="p-6 rounded-[12px] bg-[#FAF8F4] border border-[#E3DDD2] text-center space-y-2 text-xs">
                      <p className="font-semibold text-[#0E1512]">Aucun code de duplication créé</p>
                      <p className="text-[#4A5550]">
                        Créez votre premier code Snapshot pour permettre à votre réseau de cloner
                        votre système en 1 clic.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E3DDD2] border border-[#E3DDD2] rounded-[12px] bg-[#FAF8F4] text-xs">
                      {shareCodes.map((item) => (
                        <div
                          key={item.code}
                          className="p-3.5 flex items-center justify-between gap-3"
                        >
                          <div>
                            <span className="font-mono font-bold text-[#0E1512]">{item.code}</span>
                            <p className="text-[#4A5550]">{item.label}</p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#1FD67A]/15 text-[#0B5D35] font-mono font-semibold">
                            {item.clones} clones
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'funnels' && (
            <div className="bg-[#FFFFFF] border border-[#E3DDD2] rounded-[16px] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#0E1512]">
                  Tunnels de Recrutement Prêts à Cloner (Share Funnels)
                </h2>
                <p className="text-xs text-[#4A5550]">
                  Clonez immédiatement un modèle de tunnel dans votre espace de travail.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {[
                  {
                    code: 'SYN-MLM-48H',
                    tag: 'RECRUTEMENT & ADHÉSION',
                    title: 'Tunnel Recrutement MLM 48h',
                    desc: 'Page de capture avec vidéo de présentation, témoignages et formulaire d’inscription directe.',
                    conv: '14.8%',
                  },
                  {
                    code: 'SYN-DETOX-BIO',
                    tag: 'VENTE PRODUITS',
                    title: 'Tunnel Détox & Bien-Être Bio',
                    desc: 'Présentation de gamme avec panier rapide et paiement Mobile Money intégré.',
                    conv: '18.2%',
                  },
                  {
                    code: 'SYN-WEBINAR-EVG',
                    tag: 'WEBINAIRE AUTOMATIQUE',
                    title: 'Webinaire Evergreen Opportunité',
                    desc: 'Session continue 24/7 avec offre flash et chat simulé pour convertir les prospects froids.',
                    conv: '11.5%',
                  },
                ].map((funnel) => (
                  <div
                    key={funnel.code}
                    className="p-4 rounded-[12px] bg-[#FAF8F4] border border-[#E3DDD2] flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#0B5D35]">
                        {funnel.tag}
                      </span>
                      <h3 className="text-sm font-bold text-[#0E1512]">{funnel.title}</h3>
                      <p className="text-[#4A5550]">{funnel.desc}</p>
                      <p className="font-mono text-[11px] font-semibold text-[#0E1512]">
                        Conversion : {funnel.conv}
                      </p>
                    </div>
                    <BrandButton
                      variant="primary"
                      size="sm"
                      className="w-full"
                      onClick={() => handleCloneFunnel(funnel.code, funnel.title)}
                    >
                      <span>Cloner ({funnel.code})</span>
                    </BrandButton>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(activeTab === 'genealogy' || activeTab === 'commissions') && <TableSkeleton rows={4} />}
        </>
      )}
    </div>
  );
}
