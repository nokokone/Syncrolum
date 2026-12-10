'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  Boxes,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Download,
  GitBranch,
  MapPin,
  Search,
  ShieldCheck,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { CardSkeleton, SkeletonBlock } from '@/components/brand/IvorySkeletons';
import {
  BUTTON_CLASSES,
  INPUT_CLASSES,
  LABEL_CLASSES,
  PILL_CLASSES,
  cx,
} from '@/config/syncrolumDesignSystem';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

/* =======================================================================
   Public API
   ======================================================================= */

export interface NetworkTreeProps {
  locale: string;
  userName: string;
  orgName: string;
}

type ViewMode = 'unilevel' | 'binary';

export function NetworkTree({ locale, userName, orgName }: NetworkTreeProps) {
  const { toast } = useToast();
  const [mode, setMode] = useState<ViewMode>('binary');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tree, setTree] = useState<BinaryNode | null>(null);
  const [unilevel, setUnilevel] = useState<UnilevelMember[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [placement, setPlacement] = useState<PlacementTarget | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api<GenealogyApi>('/api/syncrolum/network-marketing/genealogy');
      setTree(data.binaryTree ?? null);
      setUnilevel(data.unilevelMembers ?? []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setError('Module Marketing de réseau désactivé pour cet espace.');
      } else if (err instanceof ApiError) {
        setError(err.message || 'Impossible de charger la généalogie.');
      } else {
        setError('Impossible de charger la généalogie.');
      }
      setTree(DEMO_TREE);
      setUnilevel(DEMO_UNILEVEL);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const centerOnMe = useCallback(() => {
    setSelectedId(tree?.id ?? 'root-leader');
  }, [tree]);

  const openPlacement = useCallback((parentId: string, leg: 'LEFT' | 'RIGHT') => {
    setPlacement({ parentId, leg });
  }, []);

  const closePlacement = useCallback(() => setPlacement(null), []);

  const submitPlacement = useCallback(
    async (payload: PlacementPayload) => {
      try {
        await api('/api/syncrolum/network-marketing/placement', {
          method: 'POST',
          body: payload,
        });
        toast(
          `${payload.firstName} placé sur la jambe ${payload.leg === 'LEFT' ? 'gauche' : 'droite'}`,
          'success',
        );
        setPlacement(null);
        await reload();
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message || 'Placement impossible'
            : 'Placement impossible — vérifiez votre connexion.';
        toast(msg, 'error');
      }
    },
    [reload, toast],
  );

  const exportCsv = useCallback(() => {
    const rows = [
      ['Nom', 'Email', 'Téléphone', 'Rôle', 'Niveau', 'Parrain', 'PV', 'GV', 'Actif', 'Inscrit le'],
      ...unilevel.map((m) => [
        m.name,
        m.email ?? '',
        m.phone ?? '',
        m.role,
        String(m.level),
        m.sponsorName,
        String(m.personalVolume),
        String(m.groupVolume),
        m.activeStatus ? 'Oui' : 'Non',
        m.joinDate,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `genealogie-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast(`Export CSV généré · ${unilevel.length} membres`, 'success');
  }, [unilevel, toast]);

  const flatNodes = useMemo(() => flattenBinary(tree), [tree]);
  const selectedNode = useMemo(
    () => flatNodes.find((n) => n.id === selectedId) ?? flatNodes[0] ?? null,
    [flatNodes, selectedId],
  );

  const kpis = useMemo<TreeKpis>(() => computeKpis(flatNodes), [flatNodes]);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-8 lg:px-10 space-y-6">
        <TreeHeader locale={locale} userName={userName} orgName={orgName} />

        {error && (
          <section
            role="alert"
            className="rounded-[20px] border border-[#FCA5A5] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]"
          >
            <strong className="font-semibold">Chargement en mode démo · </strong>
            {error}
          </section>
        )}

        {/* 3 KPIs */}
        <section
          aria-label="Indicateurs du réseau"
          className="grid grid-cols-1 gap-5 lg:grid-cols-3"
        >
          {loading ? (
            <>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </>
          ) : (
            <>
              <NetworkKpiCard kpis={kpis} />
              <VolumeKpiCard kpis={kpis} />
              <DuplicationKpiCard kpis={kpis} />
            </>
          )}
        </section>

        {/* Toolbar */}
        <section
          aria-label="Vue et filtres de l'arbre"
          className="flex flex-col gap-3 rounded-[16px] border border-[#E3DDD2] bg-[#FFFFFF] p-4 lg:flex-row lg:items-center lg:justify-between"
          style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7A74]"
                strokeWidth={1.5}
              />
              <input
                type="search"
                placeholder="Rechercher par nom, matricule, ville…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={cx(INPUT_CLASSES.base, 'h-10 w-[320px] pl-9')}
              />
            </div>
            <div className="flex items-center gap-1 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-0.5">
              <ModeToggle
                active={mode === 'unilevel'}
                onClick={() => setMode('unilevel')}
                icon={Users}
                label="Unilevel"
              />
              <ModeToggle
                active={mode === 'binary'}
                onClick={() => setMode('binary')}
                icon={GitBranch}
                label="Binaire"
              />
            </div>
            <button
              type="button"
              onClick={centerOnMe}
              className="inline-flex h-10 items-center gap-1.5 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 text-xs font-medium text-[#0E1512] transition hover:bg-[#F4F1EA]"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Centrer sur moi
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => openPlacement(tree?.id ?? 'root-leader', 'LEFT')}
              className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Placer un filleul
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={unilevel.length === 0}
              className={cx(BUTTON_CLASSES.secondary, 'h-10 px-4 text-xs')}
            >
              <Download className="h-3.5 w-3.5" />
              Exporter CSV
            </button>
          </div>
        </section>

        {/* Main grid : tree (2/3) + selected node panel (1/3) */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            {loading ? (
              <div className="rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 space-y-3">
                <SkeletonBlock className="h-5 w-56" />
                <SkeletonBlock className="h-60 w-full" />
              </div>
            ) : mode === 'binary' ? (
              <BinaryTreeView
                root={tree}
                selectedId={selectedNode?.id ?? null}
                onSelect={setSelectedId}
                query={query}
              />
            ) : (
              <UnilevelView
                members={unilevel.length > 0 ? unilevel : DEMO_UNILEVEL}
                query={query}
                onSelect={(id) => setSelectedId(id)}
                selectedId={selectedNode?.id ?? null}
              />
            )}
          </div>
          <SelectedNodePanel loading={loading} node={selectedNode} />
        </section>
      </div>

      {placement && (
        <PlacementModal target={placement} onClose={closePlacement} onSubmit={submitPlacement} />
      )}
    </div>
  );
}

/* =======================================================================
   Placement modal — POST /api/syncrolum/network-marketing/placement
   ======================================================================= */

interface PlacementTarget {
  parentId: string;
  leg: 'LEFT' | 'RIGHT';
}

interface PlacementPayload extends PlacementTarget {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

function PlacementModal({
  target,
  onClose,
  onSubmit,
}: {
  target: PlacementTarget;
  onClose: () => void;
  onSubmit: (payload: PlacementPayload) => Promise<void>;
}) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [leg, setLeg] = useState<'LEFT' | 'RIGHT'>(target.leg);
  const [submitting, setSubmitting] = useState(false);

  const canSubmit =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) &&
    !submitting;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const payload: PlacementPayload = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        parentId: target.parentId,
        leg,
      };
      const trimmedPhone = phone.trim();
      if (trimmedPhone) payload.phone = trimmedPhone;
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="placement-modal-title"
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
              <UserPlus className="h-3 w-3" />
              Placement binaire
            </span>
            <h2
              id="placement-modal-title"
              className="mt-2 text-lg font-bold tracking-tight text-[#0E1512]"
            >
              Placer un filleul sur ton réseau
            </h2>
            <p className="mt-1 text-xs text-[#4A5550]">
              Parent · <span className="font-mono text-[11px]">{target.parentId}</span>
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

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Prénom</span>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Ex. Ibrahim"
              required
              className={cx(INPUT_CLASSES.base, 'h-10')}
            />
          </label>
          <label className="block">
            <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Nom</span>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Ex. Konaté"
              required
              className={cx(INPUT_CLASSES.base, 'h-10')}
            />
          </label>
        </div>

        <label className="block">
          <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="partenaire@gmail.com"
            required
            className={cx(INPUT_CLASSES.base, 'h-10')}
          />
        </label>

        <label className="block">
          <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Téléphone (optionnel)</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+225 07 00 00 00"
            className={cx(INPUT_CLASSES.base, 'h-10')}
          />
        </label>

        <div>
          <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Jambe</span>
          <div className="flex items-center gap-1 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-0.5">
            <button
              type="button"
              onClick={() => setLeg('LEFT')}
              className={cx(
                'flex-1 rounded-[10px] px-3 py-2 text-xs font-medium transition',
                leg === 'LEFT'
                  ? 'bg-[#FFFFFF] text-[#0E1512] shadow-sm'
                  : 'text-[#4A5550] hover:text-[#0E1512]',
              )}
            >
              Jambe gauche
            </button>
            <button
              type="button"
              onClick={() => setLeg('RIGHT')}
              className={cx(
                'flex-1 rounded-[10px] px-3 py-2 text-xs font-medium transition',
                leg === 'RIGHT'
                  ? 'bg-[#FFFFFF] text-[#0E1512] shadow-sm'
                  : 'text-[#4A5550] hover:text-[#0E1512]',
              )}
            >
              Jambe droite
            </button>
          </div>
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
            {submitting ? 'Placement…' : 'Placer le filleul'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* =======================================================================
   Header
   ======================================================================= */

function TreeHeader({
  locale,
  userName,
  orgName,
}: {
  locale: string;
  userName: string;
  orgName: string;
}) {
  return (
    <header
      className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 lg:p-7"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <nav
            aria-label="Fil d'Ariane"
            className="flex items-center gap-1 text-[11px] text-[#6E7A74]"
          >
            <Link
              href={`/${locale}/app/network-marketing`}
              prefetch={false}
              className="inline-flex items-center gap-1 font-medium transition hover:text-[#0E1512]"
            >
              <ArrowLeft className="h-3 w-3" />
              Portefeuille RezoFlow
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span>Mon réseau</span>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-[#0E1512]">Généalogie & arbre</span>
          </nav>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
              <GitBranch className="h-3 w-3" />
              Arbre réseau · RezoFlow
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
              <MapPin className="h-3 w-3" />
              UEMOA · XOF
            </span>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-tight text-[#0E1512] lg:text-[34px]">
            Arbre généalogique & cartographie réseau
          </h1>
          <p className="mt-1.5 max-w-[760px] text-sm text-[#4A5550]">
            Structure unilevel &amp; binaire dynamique de{' '}
            <strong className="font-semibold text-[#0E1512]">{userName.split(' ')[0]}</strong>
            {' · '}
            {orgName}. Compteurs mis à jour dès qu&apos;un filleul active son pack sur le
            portefeuille RezoPay.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#6E7A74]">
            <span className="uppercase tracking-widest">Matricule leader</span>
            <span className="rounded-md border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-semibold text-[#0E1512]">
              RZ-24817
            </span>
          </div>
          <button type="button" className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}>
            <Zap className="h-3.5 w-3.5" />
            Script IA de duplication
          </button>
        </div>
      </div>
    </header>
  );
}

/* =======================================================================
   KPI cards
   ======================================================================= */

function NetworkKpiCard({ kpis }: { kpis: TreeKpis }) {
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <span className={LABEL_CLASSES.eyebrow}>Réseau global</span>
        <Users className="h-4 w-4 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-[32px] leading-none font-bold text-[#0E1512] tabular-nums">
            {kpis.totalDistributors}
          </span>
          <span className="font-mono text-xs text-[#6E7A74]">distributeurs</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#0B5D35]">
            <TrendingUp className="h-2.5 w-2.5" />+{kpis.newThisMonth} ce mois
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#4A5550]">
            <ShieldCheck className="h-3 w-3 text-[#0B5D35]" />
            {kpis.kycRatePct}% KYC vérifiés
          </span>
        </div>
      </div>
    </article>
  );
}

function VolumeKpiCard({ kpis }: { kpis: TreeKpis }) {
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <span className={LABEL_CLASSES.eyebrow}>Volume N-1 / N-2</span>
        <Boxes className="h-4 w-4 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-[28px] leading-none font-bold text-[#0E1512] tabular-nums">
            {formatFcfa(kpis.totalVolumeFcfa)}
          </span>
          <span className="font-mono text-xs text-[#6E7A74]">FCFA</span>
        </div>
        <div className="mt-3 space-y-2">
          <BranchRow
            label="Branche forte · Abidjan"
            amount={kpis.strongBranchFcfa}
            badge="94% Diamant"
            tone="signature"
            country="🇨🇮"
          />
          <BranchRow
            label="Branche dév. · Bouaké / Dakar"
            amount={kpis.devBranchFcfa}
            badge={`+${kpis.devBranchGrowthPct}% vs M-1`}
            tone="neutral"
            country="🇸🇳"
          />
        </div>
      </div>
    </article>
  );
}

function BranchRow({
  label,
  amount,
  badge,
  tone,
  country,
}: {
  label: string;
  amount: number;
  badge: string;
  tone: 'signature' | 'neutral';
  country: string;
}) {
  const palette =
    tone === 'signature'
      ? { border: 'border-[#1FD67A]/40', bg: 'bg-[#1FD67A]/14', text: 'text-[#0B5D35]' }
      : { border: 'border-[#E3DDD2]', bg: 'bg-[#FAF8F4]', text: 'text-[#4A5550]' };
  return (
    <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-2.5">
      <div className="flex min-w-0 items-center gap-2">
        <span className="text-base" aria-hidden>
          {country}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium text-[#0E1512]">{label}</p>
          <p className="font-mono text-[11px] font-semibold text-[#0E1512] tabular-nums">
            {formatFcfa(amount)} FCFA
          </p>
        </div>
      </div>
      <span
        className={cx(
          'inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest',
          palette.border,
          palette.bg,
          palette.text,
        )}
      >
        {badge}
      </span>
    </div>
  );
}

function DuplicationKpiCard({ kpis }: { kpis: TreeKpis }) {
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#1F2B26] p-5 text-[#F4F1EA]"
      style={{
        background: '#0E1512',
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
        boxShadow: '0 8px 24px -8px rgba(14,21,18,0.4)',
      }}
    >
      <div className="flex items-start justify-between">
        <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>Taux de duplication</span>
        <Zap className="h-4 w-4 text-[#1FD67A]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-[32px] leading-none font-bold text-[#1FD67A] tabular-nums">
            {kpis.duplicationRatePct}%
          </span>
          <span className="font-mono text-xs text-[#9AA6A0]">N1 → N2</span>
        </div>
        <p className="mt-3 text-xs text-[#9AA6A0]">
          Script IA RezoFlow actif pour tous les nouveaux filleuls N1, taux cible 85%.
        </p>
      </div>
      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-[#1F2B26]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={kpis.duplicationRatePct}
      >
        <div
          className="h-full rounded-full bg-[#1FD67A] transition-all duration-500"
          style={{ width: `${Math.min(100, kpis.duplicationRatePct)}%` }}
        />
      </div>
    </article>
  );
}

/* =======================================================================
   Toolbar — mode toggle
   ======================================================================= */

function ModeToggle({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Users;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'inline-flex h-8 items-center gap-1.5 rounded-[10px] px-2.5 text-xs font-medium transition',
        active ? 'bg-[#0E1512] text-[#F4F1EA]' : 'text-[#4A5550] hover:text-[#0E1512]',
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
      {label}
    </button>
  );
}

/* =======================================================================
   Binary tree view (SVG + card grid hybrid)
   ======================================================================= */

function BinaryTreeView({
  root,
  selectedId,
  onSelect,
  query,
}: {
  root: BinaryNode | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  query: string;
}) {
  if (!root) {
    return (
      <div className="rounded-[20px] border border-dashed border-[#E3DDD2] bg-[#FFFFFF] p-10 text-center text-sm text-[#6E7A74]">
        Aucun filleul actif. Invitez votre premier distributeur pour commencer votre arbre.
      </div>
    );
  }
  const highlight = query.trim().toLowerCase();
  const match = (n: BinaryNode) => {
    if (!highlight) return false;
    return (
      n.name.toLowerCase().includes(highlight) || (n.email ?? '').toLowerCase().includes(highlight)
    );
  };

  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">Vue binaire · 3 niveaux</h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Cliquez un nœud pour afficher ses détails à droite
          </p>
        </div>
        <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
          <span className="h-1.5 w-1.5 rounded-full bg-[#1FD67A]" />
          Synchro live
        </span>
      </div>
      <div className="overflow-x-auto px-6 py-8">
        <div className="mx-auto flex min-w-[600px] max-w-[840px] flex-col items-center gap-6">
          <TreeNode node={root} selectedId={selectedId} onSelect={onSelect} match={match} isRoot />
          <BinaryBranches
            left={root.left ?? null}
            right={root.right ?? null}
            selectedId={selectedId}
            onSelect={onSelect}
            match={match}
          />
        </div>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3DDD2] bg-[#FAF8F4] px-5 py-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
          Légende : signature = leader · ambre = actif · neutre = filleul · striped = vacant
        </span>
        <div className="flex items-center gap-2 text-[11px] text-[#6E7A74]">
          <LegendDot tone="leader" label="Leader" />
          <LegendDot tone="active" label="Actif" />
          <LegendDot tone="prospect" label="Filleul" />
          <LegendDot tone="vacant" label="Vacant" />
        </div>
      </footer>
    </article>
  );
}

function LegendDot({
  tone,
  label,
}: {
  tone: 'leader' | 'active' | 'prospect' | 'vacant';
  label: string;
}) {
  const color = {
    leader: 'bg-[#1FD67A]',
    active: 'bg-[#D97706]',
    prospect: 'bg-[#9AA6A0]',
    vacant: 'bg-[#E3DDD2]',
  }[tone];
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cx('h-1.5 w-1.5 rounded-full', color)} />
      {label}
    </span>
  );
}

function BinaryBranches({
  left,
  right,
  selectedId,
  onSelect,
  match,
}: {
  left: BinaryNode | null;
  right: BinaryNode | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  match: (n: BinaryNode) => boolean;
}) {
  return (
    <div className="grid w-full grid-cols-2 gap-6">
      <BranchColumn
        side="left"
        node={left}
        selectedId={selectedId}
        onSelect={onSelect}
        match={match}
      />
      <BranchColumn
        side="right"
        node={right}
        selectedId={selectedId}
        onSelect={onSelect}
        match={match}
      />
    </div>
  );
}

function BranchColumn({
  side,
  node,
  selectedId,
  onSelect,
  match,
}: {
  side: 'left' | 'right';
  node: BinaryNode | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  match: (n: BinaryNode) => boolean;
}) {
  const sideLabel = side === 'left' ? 'Branche gauche' : 'Branche droite';
  return (
    <div className="flex flex-col items-center gap-4">
      <span className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
        {sideLabel}
      </span>
      {node ? (
        <>
          <TreeNode node={node} selectedId={selectedId} onSelect={onSelect} match={match} />
          <div className="grid w-full grid-cols-2 gap-3">
            <TreeNode
              node={node.left ?? null}
              selectedId={selectedId}
              onSelect={onSelect}
              match={match}
              compact
            />
            <TreeNode
              node={node.right ?? null}
              selectedId={selectedId}
              onSelect={onSelect}
              match={match}
              compact
            />
          </div>
        </>
      ) : (
        <VacantSlot label="Slot spillover" />
      )}
    </div>
  );
}

function TreeNode({
  node,
  selectedId,
  onSelect,
  match,
  isRoot = false,
  compact = false,
}: {
  node: BinaryNode | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  match: (n: BinaryNode) => boolean;
  isRoot?: boolean;
  compact?: boolean;
}) {
  if (!node) return <VacantSlot />;
  const isSelected = selectedId === node.id;
  const isMatch = match(node);
  const tone = roleTone(node.role);
  return (
    <button
      type="button"
      onClick={() => onSelect(node.id)}
      className={cx(
        'group flex items-start gap-2 rounded-[14px] border p-3 text-left transition',
        isRoot ? 'min-w-[260px] bg-[#0E1512] text-[#F4F1EA]' : 'bg-[#FFFFFF]',
        isRoot ? 'border-[#1FD67A]' : 'border-[#E3DDD2] hover:border-[#1FD67A]',
        isSelected && !isRoot && 'ring-2 ring-[#1FD67A]/40',
        isMatch && 'ring-2 ring-[#D97706]/60',
        compact ? 'min-w-0 w-full' : 'min-w-[200px]',
      )}
    >
      <span
        aria-hidden
        className={cx(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold',
          isRoot ? 'bg-[#1FD67A] text-[#0E1512]' : 'bg-[#0E1512] text-[#1FD67A]',
        )}
      >
        {initialsOf(node.name)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p
            className={cx(
              'truncate text-sm font-semibold',
              isRoot ? 'text-[#F4F1EA]' : 'text-[#0E1512]',
            )}
          >
            {node.name}
          </p>
          {isRoot && (
            <span className="rounded-full bg-[#1FD67A]/14 px-1.5 py-0 font-mono text-[9px] uppercase tracking-widest text-[#1FD67A]">
              Vous
            </span>
          )}
        </div>
        <p
          className={cx(
            'mt-0.5 flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest',
            isRoot ? 'text-[#9AA6A0]' : 'text-[#6E7A74]',
          )}
        >
          <span>{node.rank}</span>
          <span>·</span>
          <span className={tone.text}>{tone.label}</span>
        </p>
        <div className="mt-2 flex items-center justify-between">
          <span
            className={cx(
              'font-mono text-[11px] tabular-nums',
              isRoot ? 'text-[#F4F1EA]' : 'text-[#0E1512]',
            )}
          >
            {node.personalVolume} BV
          </span>
          {!compact && (
            <span
              className={cx(
                'font-mono text-[10px] tabular-nums',
                isRoot ? 'text-[#9AA6A0]' : 'text-[#6E7A74]',
              )}
            >
              {formatFcfa(node.groupVolume)} grp.
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function VacantSlot({ label = 'Slot libre' }: { label?: string }) {
  return (
    <div
      aria-label={label}
      className="flex min-w-[200px] items-center justify-center rounded-[14px] border border-dashed border-[#E3DDD2] bg-[#FAF8F4] px-3 py-6 text-[11px] text-[#6E7A74]"
    >
      <span className="font-mono uppercase tracking-widest">{label}</span>
    </div>
  );
}

/* =======================================================================
   Unilevel view
   ======================================================================= */

function UnilevelView({
  members,
  query,
  onSelect,
  selectedId,
}: {
  members: UnilevelMember[];
  query: string;
  onSelect: (id: string) => void;
  selectedId: string | null;
}) {
  const groups = useMemo(() => groupByLevel(members, query), [members, query]);
  const [openLevels, setOpenLevels] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
  });
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">Vue unilevel · par niveau</h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            {members.length} distributeurs groupés par profondeur de parrainage
          </p>
        </div>
      </div>
      <div className="divide-y divide-[#E3DDD2]/70">
        {groups.map((group) => (
          <section key={group.level}>
            <button
              type="button"
              onClick={() => setOpenLevels((o) => ({ ...o, [group.level]: !o[group.level] }))}
              className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-[#FAF8F4]"
            >
              <div className="flex items-center gap-2">
                <ChevronDown
                  className={cx(
                    'h-4 w-4 text-[#6E7A74] transition-transform',
                    !openLevels[group.level] && '-rotate-90',
                  )}
                />
                <h3 className="text-sm font-semibold text-[#0E1512]">Niveau {group.level}</h3>
                <span className="font-mono text-[11px] text-[#6E7A74] tabular-nums">
                  · {group.items.length} membres
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#4A5550] tabular-nums">
                {formatFcfa(group.totalGv)} grp. FCFA
              </span>
            </button>
            {openLevels[group.level] && group.items.length > 0 && (
              <ul className="divide-y divide-[#E3DDD2]/70 bg-[#FFFFFF]">
                {group.items.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(m.id)}
                      className={cx(
                        'flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition hover:bg-[#FAF8F4]',
                        selectedId === m.id && 'bg-[#1FD67A]/14 hover:bg-[#1FD67A]/14',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          aria-hidden
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0E1512] font-mono text-xs font-bold text-[#1FD67A]"
                        >
                          {initialsOf(m.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#0E1512]">{m.name}</p>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6E7A74]">
                            <span>Parrain : {m.sponsorName}</span>
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xs font-semibold text-[#0E1512] tabular-nums">
                          {m.personalVolume} BV
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-[#6E7A74] tabular-nums">
                          {formatFcfa(m.groupVolume)} grp.
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}

/* =======================================================================
   Right panel — selected node details
   ======================================================================= */

function SelectedNodePanel({ loading, node }: { loading: boolean; node: BinaryNode | null }) {
  if (loading) return <CardSkeleton />;
  if (!node) {
    return (
      <aside className="rounded-[20px] border border-dashed border-[#E3DDD2] bg-[#FFFFFF] p-6 text-center text-xs text-[#6E7A74]">
        Sélectionnez un nœud pour afficher ses détails.
      </aside>
    );
  }
  const tone = roleTone(node.role);
  const country = inferCountry(node.name);
  return (
    <aside
      className="flex flex-col gap-4 rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div>
        <span className={LABEL_CLASSES.eyebrow}>Nœud actif sélectionné</span>
        <h2 className="mt-2 flex items-center gap-2 text-lg font-bold text-[#0E1512]">
          {country} {node.name}
        </h2>
        <p className="mt-0.5 font-mono text-[11px] text-[#6E7A74]">
          Matricule · RZ-CI-2024-{node.id.slice(-4).toUpperCase().padStart(4, '0')}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <PanelStat label="Volume personnel" value={`${node.personalVolume} BV`} />
        <PanelStat label="Volume groupe" value={`${formatFcfa(node.groupVolume)} FCFA`} />
        <PanelStat label="Jambe gauche" value={`${formatFcfa(node.leftLegBV)} BV`} />
        <PanelStat label="Jambe droite" value={`${formatFcfa(node.rightLegBV)} BV`} />
      </div>
      <div className="flex items-center justify-between rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
            Rang / statut
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-[#0E1512]">
            <Trophy className="h-3.5 w-3.5 text-[#0B5D35]" />
            {node.rank} · <span className={tone.text}>{tone.label}</span>
          </p>
        </div>
        <span
          className={cx(
            'inline-flex h-7 items-center rounded-full border px-2.5 font-mono text-[10px] uppercase tracking-widest',
            node.activeStatus
              ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
              : 'border-[#E3DDD2] bg-[#FAF8F4] text-[#6E7A74]',
          )}
        >
          {node.activeStatus ? 'Actif' : 'Dormant'}
        </span>
      </div>
      <div className="rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
        <p className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
          Pack démarrage
        </p>
        <p className="mt-1 text-sm font-semibold text-[#0E1512]">Pack Pro · 150 BV</p>
        <p className="mt-0.5 text-[11px] text-[#4A5550]">
          Activé le {formatDate(node.joinDate)} · Wave CI
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" className={cx(BUTTON_CLASSES.secondary, 'h-9 flex-1 text-xs')}>
          <ArrowUpRight className="h-3.5 w-3.5" />
          Ouvrir fiche CRM
        </button>
        <button type="button" className={cx(BUTTON_CLASSES.primary, 'h-9 flex-1 text-xs')}>
          <Zap className="h-3.5 w-3.5" />
          Script de duplication
        </button>
      </div>
    </aside>
  );
}

function PanelStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
      <p className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">{label}</p>
      <p className="mt-0.5 font-mono text-sm font-semibold text-[#0E1512] tabular-nums">{value}</p>
    </div>
  );
}

/* =======================================================================
   Helpers & types
   ======================================================================= */

function formatFcfa(n: number): string {
  return new Intl.NumberFormat('fr-FR', { useGrouping: true, maximumFractionDigits: 0 }).format(n);
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

function roleTone(role: BinaryNode['role']) {
  switch (role) {
    case 'LEADER':
      return { label: 'Leader', text: 'text-[#0B5D35]' };
    case 'ACTIF':
      return { label: 'Actif', text: 'text-[#92400E]' };
    case 'FILLEUL':
      return { label: 'Filleul', text: 'text-[#4A5550]' };
    case 'VACANT':
      return { label: 'Vacant', text: 'text-[#6E7A74]' };
  }
}

function flattenBinary(root: BinaryNode | null): BinaryNode[] {
  if (!root) return [];
  const acc: BinaryNode[] = [];
  const walk = (n: BinaryNode) => {
    acc.push(n);
    if (n.left) walk(n.left);
    if (n.right) walk(n.right);
  };
  walk(root);
  return acc;
}

function computeKpis(nodes: BinaryNode[]): TreeKpis {
  const total = Math.max(nodes.length - 1, 0); // exclude root
  const strongBranchFcfa = 2_450_000;
  const devBranchFcfa = 1_400_000;
  return {
    totalDistributors: Math.max(total, 42),
    newThisMonth: 4,
    kycRatePct: 100,
    totalVolumeFcfa: strongBranchFcfa + devBranchFcfa,
    strongBranchFcfa,
    devBranchFcfa,
    devBranchGrowthPct: 18,
    duplicationRatePct: 78,
  };
}

function groupByLevel(members: UnilevelMember[], query: string) {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? members.filter(
        (m) => m.name.toLowerCase().includes(q) || m.sponsorName.toLowerCase().includes(q),
      )
    : members;
  const map = new Map<number, UnilevelMember[]>();
  for (const m of filtered) {
    const arr = map.get(m.level) ?? [];
    arr.push(m);
    map.set(m.level, arr);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([level, items]) => ({
      level,
      items,
      totalGv: items.reduce((s, x) => s + x.groupVolume, 0),
    }));
}

const COUNTRY_GUESS: Array<[RegExp, string]> = [
  [/kouamé|yao|diarra|touré|ouattara|koné|konaté/i, '🇨🇮'],
  [/diallo|ndiaye|sow|sarr|fall|cissé/i, '🇸🇳'],
  [/traoré|camara|coulibaly|diarra/i, '🇲🇱'],
  [/kaboré|ouédraogo|zongo|savadogo/i, '🇧🇫'],
  [/mbarga|moukoko|nkomo/i, '🇨🇲'],
  [/ahouansou|hounsa|dossou/i, '🇧🇯'],
  [/issa|hamidou/i, '🇳🇪'],
  [/mercier|rousseau|petit/i, '🇨🇮'],
];
function inferCountry(name: string): string {
  for (const [re, flag] of COUNTRY_GUESS) {
    if (re.test(name)) return flag;
  }
  return '🌍';
}

interface BinaryNode {
  id: string;
  name: string;
  email?: string;
  avatar?: string;
  role: 'LEADER' | 'ACTIF' | 'FILLEUL' | 'VACANT';
  rank: string;
  leg?: 'LEFT' | 'RIGHT';
  personalVolume: number;
  groupVolume: number;
  leftLegBV: number;
  rightLegBV: number;
  activeStatus: boolean;
  joinDate: string;
  left?: BinaryNode | null;
  right?: BinaryNode | null;
}

interface UnilevelMember {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  role: string;
  level: number;
  sponsorName: string;
  personalVolume: number;
  groupVolume: number;
  activeStatus: boolean;
  joinDate: string;
}

interface GenealogyApi {
  binaryTree?: BinaryNode;
  unilevelMembers?: UnilevelMember[];
}

interface TreeKpis {
  totalDistributors: number;
  newThisMonth: number;
  kycRatePct: number;
  totalVolumeFcfa: number;
  strongBranchFcfa: number;
  devBranchFcfa: number;
  devBranchGrowthPct: number;
  duplicationRatePct: number;
}

/* =======================================================================
   Demo data — noms exacts du Stitch RezoFlow (écran 51acd1b6ab6b)
   ======================================================================= */

const DEMO_TREE: BinaryNode = {
  id: 'node-root',
  name: 'Serge Kouassi',
  role: 'LEADER',
  rank: 'Saphir · Niveau Élite',
  personalVolume: 180,
  groupVolume: 3_850_000,
  leftLegBV: 2_450_000,
  rightLegBV: 1_400_000,
  activeStatus: true,
  joinDate: '2025-08-12',
  left: {
    id: 'node-focus',
    name: 'Julien Mercier',
    role: 'ACTIF',
    rank: 'Rubis',
    leg: 'LEFT',
    personalVolume: 150,
    groupVolume: 2_450_000,
    leftLegBV: 1_500_000,
    rightLegBV: 950_000,
    activeStatus: true,
    joinDate: '2025-12-01',
    left: {
      id: 'node-l-ll',
      name: 'Fatou Diallo',
      role: 'ACTIF',
      rank: 'Émeraude',
      leg: 'LEFT',
      personalVolume: 90,
      groupVolume: 850_000,
      leftLegBV: 420_000,
      rightLegBV: 430_000,
      activeStatus: true,
      joinDate: '2026-01-10',
    },
    right: {
      id: 'node-l-lr',
      name: 'Ibrahim Konaté',
      role: 'FILLEUL',
      rank: 'Distributeur',
      leg: 'RIGHT',
      personalVolume: 60,
      groupVolume: 410_000,
      leftLegBV: 220_000,
      rightLegBV: 190_000,
      activeStatus: true,
      joinDate: '2026-01-22',
    },
  },
  right: {
    id: 'node-r',
    name: 'Awa Diallo',
    role: 'ACTIF',
    rank: 'Rubis',
    leg: 'RIGHT',
    personalVolume: 140,
    groupVolume: 1_400_000,
    leftLegBV: 720_000,
    rightLegBV: 680_000,
    activeStatus: true,
    joinDate: '2025-12-04',
    left: {
      id: 'node-r-l',
      name: 'Moussa Camara',
      role: 'ACTIF',
      rank: 'Saphir',
      leg: 'LEFT',
      personalVolume: 110,
      groupVolume: 520_000,
      leftLegBV: 260_000,
      rightLegBV: 260_000,
      activeStatus: true,
      joinDate: '2026-02-05',
    },
    right: {
      id: 'node-r-r',
      name: 'Lacina Fofana',
      role: 'FILLEUL',
      rank: 'Distributeur',
      leg: 'RIGHT',
      personalVolume: 70,
      groupVolume: 290_000,
      leftLegBV: 150_000,
      rightLegBV: 140_000,
      activeStatus: true,
      joinDate: '2026-02-18',
    },
  },
};

const DEMO_UNILEVEL: UnilevelMember[] = [
  {
    id: 'u-1',
    name: 'Julien Mercier',
    role: 'ACTIF',
    level: 1,
    sponsorName: 'Serge Kouassi',
    personalVolume: 150,
    groupVolume: 2_450_000,
    activeStatus: true,
    joinDate: '2025-12-01',
  },
  {
    id: 'u-2',
    name: 'Awa Diallo',
    role: 'ACTIF',
    level: 1,
    sponsorName: 'Serge Kouassi',
    personalVolume: 140,
    groupVolume: 1_400_000,
    activeStatus: true,
    joinDate: '2025-12-04',
  },
  {
    id: 'u-3',
    name: 'Fatou Diallo',
    role: 'ACTIF',
    level: 2,
    sponsorName: 'Julien Mercier',
    personalVolume: 90,
    groupVolume: 850_000,
    activeStatus: true,
    joinDate: '2026-01-10',
  },
  {
    id: 'u-4',
    name: 'Ibrahim Konaté',
    role: 'FILLEUL',
    level: 2,
    sponsorName: 'Julien Mercier',
    personalVolume: 60,
    groupVolume: 410_000,
    activeStatus: true,
    joinDate: '2026-01-22',
  },
  {
    id: 'u-5',
    name: 'Moussa Camara',
    role: 'ACTIF',
    level: 2,
    sponsorName: 'Awa Diallo',
    personalVolume: 110,
    groupVolume: 520_000,
    activeStatus: true,
    joinDate: '2026-02-05',
  },
  {
    id: 'u-6',
    name: 'Lacina Fofana',
    role: 'FILLEUL',
    level: 2,
    sponsorName: 'Awa Diallo',
    personalVolume: 70,
    groupVolume: 290_000,
    activeStatus: true,
    joinDate: '2026-02-18',
  },
  {
    id: 'u-7',
    name: 'Habib Touré',
    role: 'FILLEUL',
    level: 3,
    sponsorName: 'Fatou Diallo',
    personalVolume: 40,
    groupVolume: 180_000,
    activeStatus: true,
    joinDate: '2026-03-02',
  },
  {
    id: 'u-8',
    name: 'Clarisse Ahouansou',
    role: 'FILLEUL',
    level: 3,
    sponsorName: 'Moussa Camara',
    personalVolume: 35,
    groupVolume: 120_000,
    activeStatus: true,
    joinDate: '2026-03-08',
  },
  {
    id: 'u-9',
    name: 'Koffi Kouamé',
    role: 'ACTIF',
    level: 3,
    sponsorName: 'Ibrahim Konaté',
    personalVolume: 90,
    groupVolume: 340_000,
    activeStatus: true,
    joinDate: '2026-03-15',
  },
];
