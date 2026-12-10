'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { SkeletonBlock } from '@/components/brand/IvorySkeletons';
import type { PackDTO, PacksCatalogueResponse } from '@/app/api/syncrolum/packs/catalogue/route';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  Eye,
  FileText,
  Flame,
  GraduationCap,
  Layers,
  Package,
  Pencil,
  Percent,
  Plus,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkle,
  Target,
  TrendingUp,
  Users,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import {
  BUTTON_CLASSES,
  INPUT_CLASSES,
  LABEL_CLASSES,
  PILL_CLASSES,
  cx,
} from '@/config/syncrolumDesignSystem';

/* =======================================================================
   Public API
   ======================================================================= */

export interface PacksLicensesHubProps {
  locale: string;
  userName: string;
  orgName: string;
}

export function PacksLicensesHub({ locale, userName, orgName }: PacksLicensesHubProps) {
  const { toast } = useToast();
  const [wizardOpen, setWizardOpen] = useState<boolean>(false);
  const [simVolume, setSimVolume] = useState<number>(42);
  const [serverPacks, setServerPacks] = useState<PackRow[] | null>(null);
  const [serverKpis, setServerKpis] = useState<PacksCatalogueResponse['kpis'] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [subscribePack, setSubscribePack] = useState<PackRow | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setError(null);
      try {
        const data = await api<PacksCatalogueResponse>('/api/syncrolum/packs/catalogue');
        if (cancelled) return;
        setServerPacks(data.packs.map(mapDtoToPackRow));
        setServerKpis(data.kpis);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 403) {
          setError('Module Marketing de réseau désactivé pour cet espace.');
        } else if (err instanceof ApiError) {
          setError(err.message || 'Impossible de charger le catalogue.');
        } else {
          setError('Impossible de charger le catalogue.');
        }
        setServerPacks([]);
        setServerKpis(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const copyPublicLink = useCallback(
    async (packId: string | null) => {
      const url = packId ? `https://rezoflow.com/packs/${packId}` : 'https://rezoflow.com/packs';
      try {
        await navigator.clipboard.writeText(url);
        toast('Lien copié dans le presse-papiers', 'success');
      } catch {
        toast('Impossible de copier · ' + url, 'error');
      }
    },
    [toast],
  );

  const submitSubscribe = useCallback(
    async (packId: string, payload: SubscribePayload) => {
      try {
        const res = await api<SubscribeResponseDTO>(
          '/api/syncrolum/network-marketing/packs/subscribe',
          { method: 'POST', body: { packId, ...payload } },
        );
        toast(res.message, 'success');
        setSubscribePack(null);
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message || 'Souscription impossible'
            : 'Souscription impossible — vérifiez votre connexion.';
        toast(msg, 'error');
      }
    },
    [toast],
  );

  const exportCatalogueCsv = useCallback(() => {
    const rows = [
      ['Pack', 'Prix FCFA', 'Commission %', 'Commission FCFA', 'Ventes 30j', 'Statut'],
      ...(serverPacks?.map((p) => [
        p.name,
        p.price,
        String(p.commissionPct),
        p.commissionAmount,
        String(p.sales),
        p.status,
      ]) ?? []),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `catalogue-packs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast(`Catalogue exporté · ${serverPacks?.length ?? 0} packs`, 'success');
  }, [serverPacks, toast]);

  const packs = useMemo<PackRow[]>(() => {
    if (serverPacks && serverPacks.length > 0) return serverPacks;
    return DEMO_PACKS;
  }, [serverPacks]);

  const hasRealData = Boolean(serverPacks && serverPacks.length > 0);
  const kpiActive = hasRealData && serverKpis ? String(serverKpis.activeCount) : '4';
  const kpiVolume =
    hasRealData && serverKpis ? serverKpis.grossVolumeFcfa.toLocaleString('fr-FR') : '12 450 000';
  const kpiSales = hasRealData && serverKpis ? String(serverKpis.totalSales) : '166';

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-8 lg:px-10 space-y-6">
        <PacksHeader
          locale={locale}
          userName={userName}
          orgName={orgName}
          onCreate={() => setWizardOpen(true)}
          onExport={exportCatalogueCsv}
          canExport={!loading && (serverPacks?.length ?? 0) > 0}
        />

        {error && (
          <section
            role="alert"
            className="rounded-[20px] border border-[#FCA5A5] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]"
          >
            <strong className="font-semibold">Chargement interrompu · </strong>
            {error}
          </section>
        )}

        <section
          aria-label="Indicateurs packs"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <PacksKpi
            icon={Package}
            label="Packs actifs"
            value={kpiActive}
            hint={
              hasRealData ? 'Catalogue serveur synchronisé' : 'Tous visibles sur la page publique'
            }
          />
          <PacksKpi
            icon={Activity}
            label="Volume des ventes · mois"
            value={kpiVolume}
            hint={hasRealData ? 'FCFA · dérivé du catalogue × ventes' : 'FCFA · +27% vs n-1'}
            valueTone="signature"
          />
          <PacksKpi
            icon={TrendingUp}
            label="Débit d'adhésion · 30 j"
            value={kpiSales}
            hint="Pack Pro représente 72 %"
          />
          <PacksKpi
            icon={ShieldCheck}
            label="Transactions MoMo validées"
            value="650"
            hint="Wave / Orange / MTN · dépôts scellés"
          />
        </section>

        <section className="grid grid-cols-1 gap-5 xl:grid-cols-[1.4fr_1fr]">
          <PacksTableCard
            locale={locale}
            packs={packs}
            loading={loading}
            onSubscribe={setSubscribePack}
            onCopyLink={copyPublicLink}
          />
          <ConversionByCountryCard />
        </section>

        <section>
          <CommissionSimulator volume={simVolume} setVolume={setSimVolume} />
        </section>

        <section>
          <TriggersCard />
        </section>

        {wizardOpen && (
          <section>
            <CreatePackWizard onClose={() => setWizardOpen(false)} />
          </section>
        )}

        <ComplianceStrip />
      </div>

      {subscribePack && (
        <SubscribeModal
          pack={subscribePack}
          onClose={() => setSubscribePack(null)}
          onSubmit={submitSubscribe}
        />
      )}
    </div>
  );
}

/* =======================================================================
   Header
   ======================================================================= */

function PacksHeader({
  locale,
  userName,
  orgName,
  onCreate,
  onExport,
  canExport,
}: {
  locale: string;
  userName: string;
  orgName: string;
  onCreate: () => void;
  onExport: () => void;
  canExport: boolean;
}) {
  return (
    <header
      className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 lg:p-7"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            href={`/${locale}/app/network-marketing`}
            prefetch={false}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6E7A74] transition hover:text-[#0E1512]"
          >
            <ArrowLeft className="h-3 w-3" />
            Portefeuille RezoFlow
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
              <Layers className="h-3 w-3" />
              Packs &amp; Licences · back-office
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
              <Target className="h-3 w-3 text-[#0B5D35]" />4 packs · 650 transactions scellées
            </span>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-tight text-[#0E1512] lg:text-[34px]">
            Gestion des Packs &amp; Licences de démarrage
          </h1>
          <p className="mt-1.5 max-w-[760px] text-sm text-[#4A5550]">
            Tableau de bord de <strong className="font-semibold text-[#0E1512]">{userName}</strong>
            {' · '}
            {orgName} · configurez vos offres d&apos;adhésion, le plan de répartition des
            commissions, les livrables et les déclencheurs post-achat WhatsApp.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#6E7A74]">
            <span className="uppercase tracking-widest">Catalogue</span>
            <span className="rounded-md border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-semibold text-[#0E1512]">
              rezoflow.com/packs
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExport}
              disabled={!canExport}
              className={cx(BUTTON_CLASSES.secondary, 'h-10 px-4 text-xs')}
            >
              <Download className="h-3.5 w-3.5" />
              Exporter catalogue
            </button>
            <button
              type="button"
              onClick={onCreate}
              className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}
            >
              <Plus className="h-3.5 w-3.5" />
              Créer un pack d&apos;adhésion
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

/* =======================================================================
   KPI
   ======================================================================= */

interface PacksKpiProps {
  icon: typeof Package;
  label: string;
  value: string;
  hint: string;
  valueTone?: 'default' | 'signature';
}

function PacksKpi({ icon: Icon, label, value, hint, valueTone }: PacksKpiProps) {
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <span className={LABEL_CLASSES.eyebrow}>{label}</span>
        <Icon className="h-4 w-4 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <span
          className={cx(
            'font-mono text-[28px] leading-none font-bold tabular-nums',
            valueTone === 'signature' ? 'text-[#0B5D35]' : 'text-[#0E1512]',
          )}
        >
          {value}
        </span>
        <p className="mt-2 text-[11px] text-[#4A5550]">{hint}</p>
      </div>
    </article>
  );
}

/* =======================================================================
   Packs table
   ======================================================================= */

function PacksTableCard({
  locale,
  packs,
  loading,
  onSubscribe,
  onCopyLink,
}: {
  locale: string;
  packs: PackRow[];
  loading: boolean;
  onSubscribe: (pack: PackRow) => void;
  onCopyLink: (packId: string | null) => void;
}) {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Offres &amp; packs d&apos;adhésion
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Modifiez prix, commissions et livrables sans redéploiement
          </p>
        </div>
        <Link
          href={`/${locale}/app/network-marketing/checkout`}
          prefetch={false}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#0E1512] transition hover:text-[#0B5D35]"
        >
          Voir le checkout
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-[#FAF8F4] text-[11px] uppercase tracking-widest text-[#6E7A74]">
            <tr>
              <th className="px-5 py-3 text-left font-mono font-semibold">Pack</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Prix</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Commission</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Ventes 30 j</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Statut</th>
              <th className="px-5 py-3 text-right font-mono font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DDD2]/70">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <tr key={`pack-skeleton-${i}`} aria-busy>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <SkeletonBlock className="h-10 w-10 rounded-[12px]" />
                        <div className="flex-1 space-y-1.5">
                          <SkeletonBlock className="h-3.5 w-40" />
                          <SkeletonBlock className="h-3 w-56" />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <SkeletonBlock className="h-4 w-16" />
                    </td>
                    <td className="px-5 py-3">
                      <SkeletonBlock className="h-4 w-20" />
                    </td>
                    <td className="px-5 py-3">
                      <SkeletonBlock className="h-4 w-8" />
                    </td>
                    <td className="px-5 py-3">
                      <SkeletonBlock className="h-5 w-20 rounded-full" />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <SkeletonBlock className="h-6 w-6 rounded-[10px]" />
                        <SkeletonBlock className="h-6 w-6 rounded-[10px]" />
                        <SkeletonBlock className="h-6 w-6 rounded-[10px]" />
                      </div>
                    </td>
                  </tr>
                ))
              : packs.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden
                          className={cx(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] font-mono text-[11px] font-bold',
                            p.tierClass,
                          )}
                        >
                          {p.monogram}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[#0E1512]">{p.name}</p>
                          <p className="mt-0.5 text-[11px] text-[#6E7A74]">{p.pitch}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono tabular-nums text-[#0E1512]">
                      <span className="text-sm font-semibold">{p.price}</span>
                      <span className="ml-1 text-[10px] text-[#6E7A74]">FCFA</span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-[#4A5550]">
                      <span className="rounded-full bg-[#1FD67A]/14 px-2 py-0.5 tabular-nums text-[#0B5D35]">
                        {p.commissionPct}%
                      </span>
                      <span className="ml-1 text-[10px]">· {p.commissionAmount} FCFA</span>
                    </td>
                    <td className="px-5 py-3 font-mono text-sm tabular-nums text-[#0E1512]">
                      {p.sales}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={cx(
                          'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest',
                          p.status === 'active'
                            ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
                            : p.status === 'draft'
                              ? 'border-[#D97706]/40 bg-[#FFFBEB] text-[#92400E]'
                              : 'border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550]',
                        )}
                      >
                        <span
                          className={cx(
                            'h-1.5 w-1.5 rounded-full',
                            p.status === 'active'
                              ? 'bg-[#1FD67A]'
                              : p.status === 'draft'
                                ? 'bg-[#D97706]'
                                : 'bg-[#6E7A74]',
                          )}
                        />
                        {p.status === 'active'
                          ? 'Actif'
                          : p.status === 'draft'
                            ? 'Brouillon'
                            : 'Archivé'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/${locale}/app/network-marketing/checkout?pack=${p.id}`}
                          prefetch={false}
                          aria-label={`Aperçu public ${p.name}`}
                          title="Aperçu public"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
                        >
                          <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Link>
                        <RowAction
                          icon={Copy}
                          label="Copier le lien de pack"
                          onClick={() => onCopyLink(p.id)}
                        />
                        {p.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => onSubscribe(p)}
                            className="inline-flex h-7 items-center gap-1 rounded-[8px] bg-[#1FD67A] px-2 font-mono text-[10px] font-semibold text-[#0E1512] transition hover:bg-[#19BE6B]"
                          >
                            <Send className="h-3 w-3" />
                            Souscrire
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3DDD2] bg-[#FAF8F4] px-5 py-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
          Lien public catalogue · rezoflow.com/packs
        </span>
        <button
          type="button"
          onClick={() => onCopyLink(null)}
          className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FFFFFF] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0E1512] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
        >
          <Copy className="h-3 w-3" />
          Copier le lien
        </button>
      </div>
    </article>
  );
}

/* =======================================================================
   SubscribeModal — POST /api/syncrolum/network-marketing/packs/subscribe
   ======================================================================= */

interface SubscribePayload {
  paymentMethod?: 'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'CARD';
  customerEmail?: string;
  customerPhone?: string;
  customerName?: string;
}

interface SubscribeResponseDTO {
  ok: true;
  order: {
    id: string;
    packId: string;
    packName: string;
    amount: number;
    currency: string;
    status: string;
    provider: string;
    paymentMethod: string | null;
    expiresAt: string;
    createdAt: string;
  };
  message: string;
}

function SubscribeModal({
  pack,
  onClose,
  onSubmit,
}: {
  pack: PackRow;
  onClose: () => void;
  onSubmit: (packId: string, payload: SubscribePayload) => Promise<void>;
}) {
  const [method, setMethod] = useState<'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'CARD'>('WAVE');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canSubmit =
    (method === 'CARD' || (phone.trim().length >= 6 && phone.trim().length <= 30)) &&
    fullName.trim().length >= 2 &&
    !submitting;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const payload: SubscribePayload = {
        paymentMethod: method,
        customerName: fullName.trim(),
      };
      if (phone.trim()) payload.customerPhone = phone.trim();
      await onSubmit(pack.id, payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscribe-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/40 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 space-y-4"
        style={{ boxShadow: '0 24px 48px -12px rgba(14,21,18,0.25)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
              <Send className="h-3 w-3" />
              Souscription pack
            </span>
            <h2
              id="subscribe-modal-title"
              className="mt-2 text-lg font-bold tracking-tight text-[#0E1512]"
            >
              {pack.name}
            </h2>
            <p className="mt-1 text-xs text-[#4A5550]">
              Prix · <strong className="font-semibold text-[#0E1512]">{pack.price} FCFA</strong> ·
              commission {pack.commissionPct}% ({pack.commissionAmount} FCFA)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] transition hover:bg-[#F4F1EA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Moyen de paiement</span>
          <div className="grid grid-cols-2 gap-1 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-0.5">
            {(['WAVE', 'ORANGE_MONEY', 'MTN_MOMO', 'CARD'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={cx(
                  'rounded-[10px] px-3 py-2 text-xs font-medium transition',
                  method === m
                    ? 'bg-[#FFFFFF] text-[#0E1512] shadow-sm'
                    : 'text-[#4A5550] hover:text-[#0E1512]',
                )}
              >
                {m === 'WAVE'
                  ? 'Wave'
                  : m === 'ORANGE_MONEY'
                    ? 'Orange'
                    : m === 'MTN_MOMO'
                      ? 'MTN'
                      : 'Carte'}
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Nom complet</span>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ibrahim Konaté"
            required
            minLength={2}
            maxLength={120}
            className={cx(INPUT_CLASSES.base, 'h-10')}
          />
        </label>

        {method !== 'CARD' && (
          <label className="block">
            <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Numéro mobile money</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+225 07 00 00 00"
              required
              minLength={6}
              maxLength={30}
              className={cx(INPUT_CLASSES.base, 'h-10')}
            />
          </label>
        )}

        <div className="flex items-start gap-2 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3 text-[11px] text-[#4A5550]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0B5D35]" />
          <span>
            Un ordre PENDING est créé (expire sous 24h). Finalisation via la passerelle marchand
            lors de la V10 Checkout.
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className={cx(BUTTON_CLASSES.ghost, 'h-10 px-4 text-xs')}
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className={cx(BUTTON_CLASSES.primary, 'h-10 px-5 text-xs')}
          >
            {submitting ? 'Souscription…' : `Payer ${pack.price} FCFA`}
          </button>
        </div>
      </form>
    </div>
  );
}

function RowAction({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Eye;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
    </button>
  );
}

/* =======================================================================
   Conversion by country
   ======================================================================= */

function ConversionByCountryCard() {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Débit d&apos;adhésion &amp; conversion par pays
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>30 derniers jours · UEMOA + CEMAC</p>
        </div>
      </div>
      <ul className="divide-y divide-[#E3DDD2]/70">
        {COUNTRIES.map((c) => (
          <li key={c.code} className="flex items-center gap-4 px-5 py-4">
            <span className="text-2xl leading-none" aria-hidden>
              {c.flag}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#0E1512]">{c.name}</p>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="font-mono tabular-nums text-[#4A5550]">{c.sales} ventes</span>
                  <span
                    className={cx(
                      'rounded-full px-2 py-0.5 font-mono text-[10px] tabular-nums',
                      c.conversionPct >= 30
                        ? 'bg-[#1FD67A]/14 text-[#0B5D35]'
                        : 'bg-[#FFFBEB] text-[#92400E]',
                    )}
                  >
                    {c.conversionPct}%
                  </span>
                </div>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F4F1EA]">
                <div
                  className={cx(
                    'h-full rounded-full',
                    c.conversionPct >= 30 ? 'bg-[#1FD67A]' : 'bg-[#D97706]',
                  )}
                  style={{ width: `${Math.min(100, c.conversionPct * 2)}%` }}
                />
              </div>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
                {c.topPack} · {c.channels}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* =======================================================================
   Commission simulator
   ======================================================================= */

function CommissionSimulator({
  volume,
  setVolume,
}: {
  volume: number;
  setVolume: (v: number) => void;
}) {
  const sim = useMemo(() => computeCommission(volume), [volume]);
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Simulateur de marges &amp; commissions
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Projetez vos marges nettes en fonction du volume mensuel du pack Pro
          </p>
        </div>
        <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
          <Sparkle className="h-3 w-3" />
          Pack Pro · 75 000 FCFA
        </span>
      </div>
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-4">
          <div>
            <label htmlFor="sim-volume" className={cx(LABEL_CLASSES.eyebrow, 'mb-2 block')}>
              Volume mensuel (nombre de packs)
            </label>
            <div className="flex items-center gap-3">
              <input
                id="sim-volume"
                type="range"
                min={1}
                max={300}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-[#F4F1EA] accent-[#1FD67A]"
              />
              <span className="min-w-[72px] rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-1 text-center font-mono text-sm font-bold text-[#0E1512] tabular-nums">
                {volume}
              </span>
            </div>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
              Pour comparaison · pack Pro moyen 42 / mois sur Abidjan
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <SimStat label="Volume brut" value={`${sim.gross.toLocaleString('fr-FR')} FCFA`} />
            <SimStat
              label="Commissions reversées"
              value={`${sim.payouts.toLocaleString('fr-FR')} FCFA`}
              tone="muted"
            />
            <SimStat
              label="Frais passerelle (1.5%)"
              value={`${sim.gatewayFees.toLocaleString('fr-FR')} FCFA`}
              tone="muted"
            />
            <SimStat
              label="Marge nette estimée"
              value={`${sim.net.toLocaleString('fr-FR')} FCFA`}
              tone="signature"
            />
          </div>
          <p className="rounded-[10px] bg-[#FAF8F4] p-3 text-[11px] text-[#4A5550]">
            Les commissions suivent le plan binaire RezoFlow (40 % Fast Start · 35 % Dual Team · 15
            % Matching · 10 % Pool). Les frais passerelle Saspay sont facturés au taux consolidé
            Mobile Money.
          </p>
        </div>

        <aside
          className="flex flex-col gap-4 rounded-[14px] border border-[#1F2B26] p-4 text-[#F4F1EA]"
          style={{
            background: '#0E1512',
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        >
          <div>
            <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>Répartition brute</span>
            <h3 className="mt-1 text-lg font-semibold text-[#F4F1EA]">Plan de payout binaire</h3>
          </div>
          <ul className="space-y-3">
            {PAYOUT_PLAN.map((p) => (
              <li key={p.id}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#F4F1EA]">{p.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#9AA6A0]">
                    {p.pct}% · {Math.round(sim.payouts * (p.pct / 100)).toLocaleString('fr-FR')}{' '}
                    FCFA
                  </span>
                </div>
                <div
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#1F2B26]"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={p.pct}
                >
                  <div
                    className="h-full rounded-full bg-[#1FD67A]"
                    style={{ width: `${p.pct}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-[12px] bg-[#1FD67A] text-xs font-semibold text-[#0E1512] transition hover:bg-[#19BE6B]"
          >
            <FileText className="h-3.5 w-3.5" />
            Exporter la simulation
          </button>
        </aside>
      </div>
    </article>
  );
}

function SimStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'muted' | 'signature';
}) {
  return (
    <div
      className={cx(
        'rounded-[12px] border p-3',
        tone === 'signature'
          ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14'
          : 'border-[#E3DDD2] bg-[#FAF8F4]',
      )}
    >
      <p className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">{label}</p>
      <p
        className={cx(
          'mt-1 font-mono text-sm font-bold tabular-nums',
          tone === 'signature' ? 'text-[#0B5D35]' : 'text-[#0E1512]',
          tone === 'muted' && 'text-[#4A5550]',
        )}
      >
        {value}
      </p>
    </div>
  );
}

/* =======================================================================
   Post-purchase triggers
   ======================================================================= */

function TriggersCard() {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Déclencheurs post-achat · livrables automatiques
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Actions immédiates dès confirmation du push Mobile Money
          </p>
        </div>
        <button type="button" className={cx(BUTTON_CLASSES.ghost, 'h-9 px-3 text-xs')}>
          <Plus className="h-3.5 w-3.5" />
          Ajouter un déclencheur
        </button>
      </div>
      <ul className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-4">
        {TRIGGERS.map((t) => (
          <li key={t.id}>
            <div className="flex h-full flex-col gap-3 rounded-[16px] border border-[#E3DDD2] bg-[#FFFFFF] p-4">
              <div className="flex items-start justify-between">
                <span
                  aria-hidden
                  className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#0E1512] text-[#1FD67A]"
                >
                  <t.icon className="h-4 w-4" strokeWidth={1.5} />
                </span>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input type="checkbox" defaultChecked={t.enabled} className="peer sr-only" />
                  <span className="h-5 w-9 rounded-full bg-[#E3DDD2] peer-checked:bg-[#1FD67A] transition" />
                  <span className="pointer-events-none absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-[#FFFFFF] shadow peer-checked:translate-x-4 transition" />
                </label>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0E1512]">{t.title}</p>
                <p className="mt-0.5 text-[11px] text-[#4A5550]">{t.desc}</p>
              </div>
              <span className="mt-auto inline-flex w-fit items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#4A5550]">
                <Zap className="h-3 w-3 text-[#0B5D35]" />
                {t.channel}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}

/* =======================================================================
   Create pack wizard
   ======================================================================= */

function CreatePackWizard({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#1FD67A]/40 bg-[#FFFFFF]"
      style={{ boxShadow: '0 12px 32px -12px rgba(31,214,122,0.32)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Créer un nouveau pack d&apos;adhésion
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Wizard 4 étapes · configuration complète en moins de 2 minutes
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className={cx(BUTTON_CLASSES.ghost, 'h-9 px-3 text-xs')}
        >
          Fermer
        </button>
      </div>
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-[220px_1fr]">
        <ol className="space-y-2">
          {WIZARD_STEPS.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setStep(s.id)}
                aria-pressed={step === s.id}
                className={cx(
                  'flex w-full items-start gap-2 rounded-[12px] border px-3 py-2 text-left transition',
                  step === s.id
                    ? 'border-[#0E1512]/80 bg-[#0E1512] text-[#F4F1EA]'
                    : s.id < step
                      ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
                      : 'border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] hover:border-[#0E1512]/30',
                )}
              >
                <span
                  className={cx(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold',
                    step === s.id
                      ? 'bg-[#1FD67A] text-[#0E1512]'
                      : s.id < step
                        ? 'bg-[#1FD67A] text-[#0E1512]'
                        : 'bg-[#E3DDD2] text-[#6E7A74]',
                  )}
                >
                  {s.id < step ? <CheckCircle2 className="h-3 w-3" /> : s.id}
                </span>
                <span>
                  <p className="text-xs font-semibold">{s.title}</p>
                  <p
                    className={cx(
                      'mt-0.5 text-[10px] leading-tight',
                      step === s.id ? 'text-[#9AA6A0]' : 'text-[#6E7A74]',
                    )}
                  >
                    {s.hint}
                  </p>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div className="space-y-5">
          {step === 1 && <WizardStep1 />}
          {step === 2 && <WizardStep2 />}
          {step === 3 && <WizardStep3 />}
          {step === 4 && <WizardStep4 />}
          <div className="flex items-center justify-between gap-2 border-t border-[#E3DDD2] pt-4">
            <button
              type="button"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
              disabled={step === 1}
              className={cx(
                BUTTON_CLASSES.secondary,
                'h-10 px-4 text-xs',
                step === 1 && 'cursor-not-allowed opacity-50',
              )}
            >
              Précédent
            </button>
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 2 | 3 | 4)}
                className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}
              >
                Étape suivante
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Publier le pack
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function WizardStep1() {
  return (
    <>
      <WizardFieldLabel>Nom du pack</WizardFieldLabel>
      <input
        defaultValue="Prix Spécial Rentrée"
        className={cx(INPUT_CLASSES.base, 'h-11 w-full')}
      />
      <WizardFieldLabel>Badge commercial · niveau</WizardFieldLabel>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {['Starter', 'Pro', 'Elite', 'Diamant'].map((b, i) => (
          <button
            key={b}
            type="button"
            className={cx(
              'rounded-[10px] border px-3 py-2 text-xs font-medium transition',
              i === 1
                ? 'border-[#1FD67A] bg-[#1FD67A]/14 text-[#0B5D35]'
                : 'border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] hover:border-[#0E1512]/30',
            )}
          >
            {b}
          </button>
        ))}
      </div>
      <WizardFieldLabel>Promesse de valeur</WizardFieldLabel>
      <textarea
        defaultValue="Pack complet pour démarrer son réseau RezoFlow : CRM Kanban, scripts IA 13 dialectes, retraits instant Wave / Orange / MTN."
        rows={3}
        className={cx(INPUT_CLASSES.textarea, 'w-full text-sm')}
      />
    </>
  );
}

function WizardStep2() {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <WizardFieldLabel>Prix de vente · FCFA entier</WizardFieldLabel>
          <input
            defaultValue="75000"
            className={cx(INPUT_CLASSES.base, 'h-11 w-full font-mono tabular-nums')}
          />
        </div>
        <div>
          <WizardFieldLabel>Prix barré (affichage)</WizardFieldLabel>
          <input
            defaultValue="150000"
            className={cx(INPUT_CLASSES.base, 'h-11 w-full font-mono tabular-nums')}
          />
        </div>
      </div>
      <WizardFieldLabel>Passerelles Mobile Money activées</WizardFieldLabel>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money'].map((m) => (
          <label
            key={m}
            className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-2 text-xs"
          >
            <input
              type="checkbox"
              defaultChecked
              className="h-3.5 w-3.5 cursor-pointer rounded border-[#4A5550] accent-[#1FD67A]"
            />
            <span className="font-medium text-[#0E1512]">{m}</span>
          </label>
        ))}
      </div>
      <p className="rounded-[10px] bg-[#FAF8F4] p-3 text-[11px] text-[#4A5550]">
        Les montants sont stockés en FCFA entier (zéro décimale, invariant payment). La conversion
        string décimale au moment de l&apos;appel Saspay softpay est faite à l&apos;adapter — vous
        n&apos;avez rien à convertir ici.
      </p>
    </>
  );
}

function WizardStep3() {
  return (
    <>
      <WizardFieldLabel>Plan de répartition des commissions</WizardFieldLabel>
      <ul className="space-y-2">
        {PAYOUT_PLAN.map((p) => (
          <li
            key={p.id}
            className="flex items-center gap-3 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-2"
          >
            <span className="text-xs font-semibold text-[#0E1512]">{p.label}</span>
            <input
              defaultValue={p.pct}
              type="number"
              min={0}
              max={100}
              className={cx(INPUT_CLASSES.base, 'ml-auto h-9 w-16 font-mono tabular-nums')}
            />
            <span className="font-mono text-xs text-[#6E7A74]">%</span>
          </li>
        ))}
      </ul>
      <p className="rounded-[10px] bg-[#FAF8F4] p-3 text-[11px] text-[#4A5550]">
        Somme actuelle : <strong className="font-semibold text-[#0E1512]">100 %</strong>. Les
        commissions sont libérées de manière idempotente via webhook Saspay HMAC-SHA256 — reserve
        PENDING insérée dans une transaction Serializable Postgres.
      </p>
    </>
  );
}

function WizardStep4() {
  return (
    <>
      <WizardFieldLabel>Livrables immédiats</WizardFieldLabel>
      <ul className="space-y-2">
        <WizardDeliverable
          icon={FileText}
          title="PDF Charte Ambassadeur RezoFlow"
          hint="12 pages · personnalisé au code parrain"
        />
        <WizardDeliverable
          icon={Video}
          title="Vidéo onboarding Serge Kouassi · 15 min"
          hint="Lien privé Mux expirable 365 j"
        />
        <WizardDeliverable
          icon={GraduationCap}
          title="Formation e-learning · 7 modules"
          hint="Accès cohorte WhatsApp · certificat final"
        />
      </ul>
      <WizardFieldLabel>Déclencheur IA WhatsApp post-achat</WizardFieldLabel>
      <div
        className="rounded-[14px] border border-[#1F2B26] p-3 text-[#F4F1EA]"
        style={{
          background: '#0E1512',
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <p className="font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
          Message WhatsApp Welcome RezoBrain · 0 min
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[#F4F1EA]">
          🔑 Ton code parrain officiel :{' '}
          <strong className="font-mono text-[#1FD67A]">RZ-24817</strong>. Bienvenue dans la famille
          RezoFlow {`{{prenom}}`} ! Je t&apos;envoie maintenant ta vidéo d&apos;onboarding et ta
          charte ambassadeur.
        </p>
      </div>
    </>
  );
}

function WizardFieldLabel({ children }: { children: React.ReactNode }) {
  return <span className={cx(LABEL_CLASSES.eyebrow, 'mb-2 mt-3 block')}>{children}</span>;
}

function WizardDeliverable({
  icon: Icon,
  title,
  hint,
}: {
  icon: typeof FileText;
  title: string;
  hint: string;
}) {
  return (
    <li className="flex items-center gap-3 rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-2">
      <span
        aria-hidden
        className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#0E1512] text-[#1FD67A]"
      >
        <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-[#0E1512]">{title}</p>
        <p className="mt-0.5 text-[10px] text-[#6E7A74]">{hint}</p>
      </div>
      <button
        type="button"
        className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-[#E3DDD2] bg-[#FFFFFF] px-2 font-mono text-[10px] uppercase tracking-widest text-[#0E1512] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
      >
        <Pencil className="h-3 w-3" />
        Éditer
      </button>
    </li>
  );
}

/* =======================================================================
   Compliance strip
   ======================================================================= */

function ComplianceStrip() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E3DDD2] bg-[#FAF8F4] px-5 py-3">
      <div className="flex items-center gap-2 text-[11px] text-[#6E7A74]">
        <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D35]" />
        <span className="font-mono uppercase tracking-widest">
          Montants FCFA entier · idempotency Saspay · plan binaire 40/35/15/10 · Postgres
          Serializable
        </span>
      </div>
      <span className="font-mono text-[11px] text-[#6E7A74]">Syncrolum OS v2 · Packs edition</span>
    </footer>
  );
}

/* =======================================================================
   Data
   ======================================================================= */

interface PackRow {
  id: string;
  name: string;
  pitch: string;
  price: string;
  commissionPct: number;
  commissionAmount: string;
  sales: number;
  status: 'active' | 'draft' | 'archived';
  monogram: string;
  tierClass: string;
}

/* -----------------------------------------------------------------------
   Server → UI adapter — maps a PackDTO (from the API catalogue) to the
   richer PackRow shape the table renders. The server carries numeric
   prices + commissions in integer FCFA; the mapper formats them with
   fr-FR grouping and derives the tier-coloured monogram class. Stays
   pure for testability.
   ----------------------------------------------------------------------- */

function tierClassForPack(tier: PackDTO['tier']): string {
  switch (tier) {
    case 'starter':
      return 'bg-[#E3DDD2] text-[#0E1512]';
    case 'pro':
      return 'bg-[#1FD67A]/14 text-[#0B5D35]';
    case 'elite':
      return 'bg-[#0E1512] text-[#1FD67A]';
    case 'seasonal':
      return 'bg-[#FFFBEB] text-[#92400E]';
  }
}

function formatFcfa(v: number): string {
  return v.toLocaleString('fr-FR');
}

function mapDtoToPackRow(dto: PackDTO): PackRow {
  return {
    id: dto.id,
    name: dto.name,
    pitch: dto.pitch,
    price: formatFcfa(dto.priceFcfa),
    commissionPct: dto.commissionPct,
    commissionAmount: formatFcfa(dto.commissionAmountFcfa),
    sales: dto.sales,
    status: dto.status,
    monogram: dto.monogram,
    tierClass: tierClassForPack(dto.tier),
  };
}

const DEMO_PACKS: PackRow[] = [
  {
    id: 'p-starter',
    name: 'Starter Terrain',
    pitch: 'Pack d’entrée · 30 min par jour',
    price: '25 000',
    commissionPct: 25,
    commissionAmount: '6 250',
    sales: 48,
    status: 'active',
    monogram: 'ST',
    tierClass: 'bg-[#E3DDD2] text-[#0E1512]',
  },
  {
    id: 'p-pro',
    name: 'Starter Pro (75K)',
    pitch: 'Pack Démarrage Pro + Licence RezoFlow 12 mois',
    price: '75 000',
    commissionPct: 40,
    commissionAmount: '30 000',
    sales: 120,
    status: 'active',
    monogram: 'PR',
    tierClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
  },
  {
    id: 'p-elite',
    name: 'Elite Ambassadeur',
    pitch: 'Pack Elite + mentorat 1:1 Serge Kouassi',
    price: '195 000',
    commissionPct: 42,
    commissionAmount: '81 900',
    sales: 14,
    status: 'active',
    monogram: 'EL',
    tierClass: 'bg-[#0E1512] text-[#1FD67A]',
  },
  {
    id: 'p-rentree',
    name: 'Prix Spécial Rentrée',
    pitch: 'Édition limitée · septembre-octobre 2026',
    price: '55 000',
    commissionPct: 35,
    commissionAmount: '19 250',
    sales: 0,
    status: 'draft',
    monogram: 'RE',
    tierClass: 'bg-[#FFFBEB] text-[#92400E]',
  },
];

interface Country {
  code: string;
  flag: string;
  name: string;
  sales: number;
  conversionPct: number;
  topPack: string;
  channels: string;
}

const COUNTRIES: Country[] = [
  {
    code: 'ci',
    flag: '🇨🇮',
    name: 'Côte d’Ivoire',
    sales: 78,
    conversionPct: 42,
    topPack: 'Starter Pro (75K)',
    channels: 'Wave CI · Orange CI · MTN CI',
  },
  {
    code: 'sn',
    flag: '🇸🇳',
    name: 'Sénégal',
    sales: 42,
    conversionPct: 35,
    topPack: 'Starter Pro (75K)',
    channels: 'Wave SN · Orange Money',
  },
  {
    code: 'bf',
    flag: '🇧🇫',
    name: 'Burkina Faso',
    sales: 24,
    conversionPct: 28,
    topPack: 'Starter Terrain',
    channels: 'Orange BF · Moov BF',
  },
  {
    code: 'cm',
    flag: '🇨🇲',
    name: 'Cameroun',
    sales: 14,
    conversionPct: 22,
    topPack: 'Elite Ambassadeur',
    channels: 'MTN CM · Orange CM',
  },
  {
    code: 'bj',
    flag: '🇧🇯',
    name: 'Bénin',
    sales: 8,
    conversionPct: 18,
    topPack: 'Starter Terrain',
    channels: 'MTN BJ · Moov BJ',
  },
];

interface SimResult {
  gross: number;
  payouts: number;
  gatewayFees: number;
  net: number;
}

function computeCommission(volume: number): SimResult {
  const unit = 75000;
  const gross = volume * unit;
  const payouts = Math.round(gross * 0.4); // 40% effectif Fast Start
  const gatewayFees = Math.round(gross * 0.015);
  const net = gross - payouts - gatewayFees;
  return { gross, payouts, gatewayFees, net };
}

const PAYOUT_PLAN = [
  { id: 'fs', label: 'Fast Start', pct: 40 },
  { id: 'dt', label: 'Dual Team Pairing', pct: 35 },
  { id: 'ma', label: 'Matching Bonus', pct: 15 },
  { id: 'po', label: 'Pool Leadership', pct: 10 },
];

interface Trigger {
  id: string;
  title: string;
  desc: string;
  channel: string;
  enabled: boolean;
  icon: typeof Send;
}

const TRIGGERS: Trigger[] = [
  {
    id: 't-wa-welcome',
    title: 'Welcome WhatsApp RezoBrain',
    desc: 'Message IA personnalisé + code parrain + onboarding en 3 clics',
    channel: 'WhatsApp Cloud',
    enabled: true,
    icon: Send,
  },
  {
    id: 't-sms',
    title: 'SMS reçu scellé',
    desc: 'Reçu PDF + référence opérateur + lien de téléchargement',
    channel: 'SMS GSM failover',
    enabled: true,
    icon: Smartphone,
  },
  {
    id: 't-video',
    title: 'Lien vidéo onboarding',
    desc: '15 min avec Serge Kouassi · Mux expirable 365 j',
    channel: 'E-mail + WhatsApp',
    enabled: true,
    icon: Video,
  },
  {
    id: 't-mentor',
    title: 'Assignation mentor',
    desc: 'Attribution automatique au leader binaire le plus proche',
    channel: 'RezoBrain IA',
    enabled: true,
    icon: Users,
  },
  {
    id: 't-commission',
    title: 'Débit commission parrain',
    desc: 'Insertion PENDING en transaction Serializable Postgres',
    channel: 'RezoPay ledger',
    enabled: true,
    icon: Coins,
  },
  {
    id: 't-badge',
    title: 'Mise à jour rang & badge',
    desc: 'Avancement automatique Starter → Pro → Elite → Diamant',
    channel: 'Profil ambassadeur',
    enabled: true,
    icon: Flame,
  },
  {
    id: 't-receipt',
    title: 'Reçu comptable BCEAO',
    desc: 'Scellé horodaté + export CSV mensuel',
    channel: 'Compta ledger',
    enabled: true,
    icon: FileText,
  },
  {
    id: 't-nps',
    title: 'Enquête NPS J+14',
    desc: 'Email automatique de satisfaction post-garantie',
    channel: 'E-mail',
    enabled: false,
    icon: Percent,
  },
];

const WIZARD_STEPS = [
  {
    id: 1 as const,
    title: 'Identité & positionnement',
    hint: 'Nom, niveau, promesse',
  },
  {
    id: 2 as const,
    title: 'Tarification & passerelles',
    hint: 'FCFA, MoMo Wave / Orange / MTN / Moov',
  },
  {
    id: 3 as const,
    title: 'Plan de commissions',
    hint: 'Payout binaire 40/35/15/10',
  },
  {
    id: 4 as const,
    title: 'Livrables & déclencheurs',
    hint: 'PDF, vidéo, message IA WhatsApp',
  },
];
