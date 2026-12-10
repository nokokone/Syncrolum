'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Globe,
  KeyRound,
  Phone,
  ShieldCheck,
  Smartphone,
  Target,
  TrendingUp,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { CardSkeleton, SkeletonBlock, TableSkeleton } from '@/components/brand/IvorySkeletons';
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

export interface NetworkWalletProps {
  locale: string;
  userName: string;
  orgName: string;
}

type Channel = 'wave' | 'orange' | 'mtn';

type PayoutMethod = 'WAVE' | 'ORANGE_MONEY' | 'MTN_MOMO' | 'MOOV_MONEY' | 'BANK_TRANSFER';

interface PayoutModalState {
  method: PayoutMethod;
  amount: number;
  methodLabel: string;
}

interface PayoutPayload {
  amount: number;
  method: PayoutMethod;
  phone: string;
  accountName: string;
}

interface PayoutResponse {
  ok: true;
  withdrawal: {
    id: string;
    amount: number;
    currency: string;
    status: string;
    method: PayoutMethod;
    phone: string;
    accountName: string;
    createdAt: string;
  };
  message: string;
}

function channelToMethod(c: Channel): PayoutMethod {
  if (c === 'wave') return 'WAVE';
  if (c === 'orange') return 'ORANGE_MONEY';
  return 'MTN_MOMO';
}

export function NetworkWallet({ locale, userName, orgName }: NetworkWalletProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState<string>('195000');
  const [channel, setChannel] = useState<Channel>('wave');
  const [kpis, setKpis] = useState<WalletKpis | null>(null);
  const [bonuses, setBonuses] = useState<BonusLine[]>([]);
  const [commissions, setCommissions] = useState<CommissionRow[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [payoutModal, setPayoutModal] = useState<PayoutModalState | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api<CommissionsApi>('/api/syncrolum/network-marketing/commissions');
      setKpis(mapKpis(data));
      setBonuses(mapBonuses(data));
      setCommissions(mapCommissions(data));
      setWithdrawals(mapWithdrawals(data));
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setError('Module Marketing de réseau désactivé pour cet espace.');
      } else if (err instanceof ApiError) {
        setError(err.message || 'Impossible de charger le portefeuille.');
      } else {
        setError('Impossible de charger le portefeuille.');
      }
      setKpis(DEMO_KPIS);
      setBonuses(DEMO_BONUSES);
      setCommissions(DEMO_COMMISSIONS);
      setWithdrawals(DEMO_WITHDRAWALS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const parsedAmount = useMemo(() => {
    const n = Number(amount.replace(/\s/g, ''));
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [amount]);

  const canWithdraw =
    !loading && kpis !== null && parsedAmount >= 5000 && parsedAmount <= kpis.availableFcfa;

  const openMobilePayout = useCallback(() => {
    if (!canWithdraw) return;
    setPayoutModal({
      method: channelToMethod(channel),
      amount: parsedAmount,
      methodLabel: channelLabel(channel),
    });
  }, [canWithdraw, channel, parsedAmount]);

  const openBankPayout = useCallback(() => {
    if (!kpis || parsedAmount < 5000 || parsedAmount > kpis.availableFcfa) return;
    setPayoutModal({
      method: 'BANK_TRANSFER',
      amount: parsedAmount,
      methodLabel: 'Virement bancaire',
    });
  }, [kpis, parsedAmount]);

  const closePayout = useCallback(() => setPayoutModal(null), []);

  const submitPayout = useCallback(
    async (payload: PayoutPayload) => {
      try {
        const res = await api<PayoutResponse>('/api/syncrolum/network-marketing/payout', {
          method: 'POST',
          body: payload,
        });
        toast(res.message || 'Demande de retrait envoyée', 'success');
        setPayoutModal(null);
        await reload();
      } catch (err) {
        const msg =
          err instanceof ApiError
            ? err.message || 'Demande de retrait refusée'
            : 'Retrait impossible — vérifiez votre connexion.';
        toast(msg, 'error');
      }
    },
    [reload, toast],
  );

  const exportStatementCsv = useCallback(() => {
    const rows = [
      ['Date', 'Filleul', 'Pack', 'Type bonus', 'Montant FCFA', 'Statut'],
      ...commissions.map((c) => [
        c.date,
        c.filleul,
        c.pack,
        c.bonusType,
        String(c.amount),
        c.status,
      ]),
      [],
      ['Historique retraits'],
      ['Date', 'Référence GIM', 'Canal', 'Destination', 'Montant FCFA', 'Statut'],
      ...withdrawals.map((w) => [
        w.date,
        w.gimRef,
        w.channel,
        w.destination,
        String(w.amount),
        w.status,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `releve-rezopay-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast(
      `Relevé exporté · ${commissions.length} commissions + ${withdrawals.length} retraits`,
      'success',
    );
  }, [commissions, withdrawals, toast]);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-8 lg:px-10 space-y-6">
        <WalletHeader
          locale={locale}
          userName={userName}
          orgName={orgName}
          onExportStatement={exportStatementCsv}
          canExport={!loading}
        />

        {error && (
          <section
            role="alert"
            className="rounded-[20px] border border-[#FCA5A5] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]"
          >
            <strong className="font-semibold">Chargement en mode démo · </strong>
            {error}
          </section>
        )}

        {/* 4 KPI cards */}
        <section
          aria-label="Indicateurs du portefeuille RezoPay"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {loading || !kpis ? (
            <>
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </>
          ) : (
            <>
              <BalanceKpiCard kpis={kpis} />
              <CommissionsMonthKpi kpis={kpis} />
              <WithdrawalsMonthKpi kpis={kpis} />
              <ObjectiveKpi kpis={kpis} />
            </>
          )}
        </section>

        {/* Row 2 — Instant withdrawal (2/3) + Earnings split dark (1/3) */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <InstantWithdrawalCard
              loading={loading}
              available={kpis?.availableFcfa ?? 0}
              amount={amount}
              setAmount={setAmount}
              channel={channel}
              setChannel={setChannel}
              canWithdraw={canWithdraw}
              onWithdraw={openMobilePayout}
              onBankTransfer={openBankPayout}
              locale={locale}
            />
          </div>
          <EarningsSplitPanel loading={loading} bonuses={bonuses} />
        </section>

        {/* Row 3 — Commissions flow table */}
        <section>
          {loading ? <TableSkeleton rows={6} /> : <CommissionsFlowCard commissions={commissions} />}
        </section>

        {/* Row 4 — Withdrawal history table */}
        <section>
          {loading ? (
            <TableSkeleton rows={6} />
          ) : (
            <WithdrawalHistoryCard withdrawals={withdrawals} />
          )}
        </section>

        <ComplianceStrip />
      </div>

      {payoutModal && (
        <PayoutModal state={payoutModal} onClose={closePayout} onSubmit={submitPayout} />
      )}
    </div>
  );
}

/* =======================================================================
   Header
   ======================================================================= */

function WalletHeader({
  locale,
  userName,
  orgName,
  onExportStatement,
  canExport,
}: {
  locale: string;
  userName: string;
  orgName: string;
  onExportStatement: () => void;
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
              <Wallet className="h-3 w-3" />
              Portefeuille RezoPay · SyncroPay
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
              <ShieldCheck className="h-3 w-3 text-[#0B5D35]" />
              Passerelle BCEAO · Séquestre AES-256
            </span>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-tight text-[#0E1512] lg:text-[34px]">
            Portefeuille &amp; commissions réseau
          </h1>
          <p className="mt-1.5 max-w-[760px] text-sm text-[#4A5550]">
            Solde consolidé pour{' '}
            <strong className="font-semibold text-[#0E1512]">{userName}</strong> · {orgName}.
            Synchronisation instantanée sur Wave, Orange Money et MTN MoMo · Zone UEMOA XOF.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#6E7A74]">
            <span className="uppercase tracking-widest">Compte parrainage</span>
            <span className="rounded-md border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-semibold text-[#0E1512]">
              RZ-24817 · XOF
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportStatement}
              disabled={!canExport}
              className={cx(BUTTON_CLASSES.secondary, 'h-10 px-4 text-xs')}
            >
              <Download className="h-3.5 w-3.5" />
              Exporter le relevé
            </button>
            <Link
              href={`/${locale}/app/network-marketing/checkout`}
              prefetch={false}
              className={cx(BUTTON_CLASSES.ghost, 'h-10 px-4 text-xs')}
            >
              <FileText className="h-3.5 w-3.5" />
              Souscrire un pack
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

/* =======================================================================
   KPI cards
   ======================================================================= */

function BalanceKpiCard({ kpis }: { kpis: WalletKpis }) {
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
        <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>
          Solde RezoPay disponible
        </span>
        <Wallet className="h-4 w-4 text-[#1FD67A]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-[32px] leading-none font-bold text-[#1FD67A] tabular-nums tracking-tight">
            {formatFcfa(kpis.availableFcfa)}
          </span>
          <span className="font-mono text-xs text-[#9AA6A0]">FCFA</span>
        </div>
        <p className="mt-2 text-[11px] text-[#9AA6A0]">
          Dont{' '}
          <strong className="font-semibold text-[#F4F1EA]">
            {formatFcfa(kpis.pendingFcfa)} FCFA
          </strong>{' '}
          en séquestre (déblocage ≤ 48h)
        </p>
      </div>
      <div className="mt-4 flex items-center gap-2 text-[11px] text-[#9AA6A0]">
        <ShieldCheck className="h-3 w-3 text-[#1FD67A]" />
        <span className="font-mono uppercase tracking-widest">Garantie Orange Bank</span>
      </div>
    </article>
  );
}

function CommissionsMonthKpi({ kpis }: { kpis: WalletKpis }) {
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <span className={LABEL_CLASSES.eyebrow}>Commissions · {kpis.monthLabel}</span>
        <TrendingUp className="h-4 w-4 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-[28px] leading-none font-bold text-[#0E1512] tabular-nums">
            {formatFcfa(kpis.commissionsMonthFcfa)}
          </span>
          <span className="font-mono text-xs text-[#6E7A74]">FCFA</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#0B5D35]">
            <TrendingUp className="h-2.5 w-2.5" />
            {kpis.commissionsGoalPct}%
          </span>
          <span className="text-[11px] text-[#6E7A74]">de l&apos;objectif Élite</span>
        </div>
      </div>
    </article>
  );
}

function WithdrawalsMonthKpi({ kpis }: { kpis: WalletKpis }) {
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <span className={LABEL_CLASSES.eyebrow}>Retraits réussis mobile money</span>
        <ArrowDownRight className="h-4 w-4 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-[28px] leading-none font-bold text-[#0E1512] tabular-nums">
            {formatFcfa(kpis.withdrawalsMonthFcfa)}
          </span>
          <span className="font-mono text-xs text-[#6E7A74]">FCFA</span>
        </div>
        <p className="mt-3 text-[11px] text-[#4A5550]">
          <strong className="font-semibold text-[#0E1512]">{kpis.withdrawalCount}</strong> virements
          Wave + Orange + MTN · Octobre
        </p>
      </div>
    </article>
  );
}

function ObjectiveKpi({ kpis }: { kpis: WalletKpis }) {
  const pct = Math.min(100, Math.round((kpis.commissionsMonthFcfa / kpis.objectiveFcfa) * 100));
  return (
    <article
      className="flex h-full flex-col justify-between rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <span className={LABEL_CLASSES.eyebrow}>Objectif Élite · Palier {kpis.goalTier}</span>
        <Target className="h-4 w-4 text-[#6E7A74]" strokeWidth={1.5} />
      </div>
      <div className="mt-3">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-[28px] leading-none font-bold text-[#0E1512] tabular-nums">
            {pct}%
          </span>
          <span className="font-mono text-xs text-[#6E7A74]">
            {formatFcfa(kpis.objectiveFcfa)} FCFA
          </span>
        </div>
        <p className="mt-2 text-[11px] text-[#4A5550]">
          Prime Diamant débloquée à <strong className="font-semibold text-[#0E1512]">100%</strong>
        </p>
      </div>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#EAE5DC]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div
          className="h-full rounded-full bg-[#1FD67A] transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </article>
  );
}

/* =======================================================================
   Instant withdrawal card
   ======================================================================= */

function InstantWithdrawalCard({
  loading,
  available,
  amount,
  setAmount,
  channel,
  setChannel,
  canWithdraw,
  onWithdraw,
  onBankTransfer,
  locale,
}: {
  loading: boolean;
  available: number;
  amount: string;
  setAmount: (v: string) => void;
  channel: Channel;
  setChannel: (c: Channel) => void;
  canWithdraw: boolean;
  onWithdraw: () => void;
  onBankTransfer: () => void;
  locale: string;
}) {
  if (loading) {
    return (
      <div className="rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 space-y-3">
        <SkeletonBlock className="h-5 w-56" />
        <SkeletonBlock className="h-12 w-full" />
        <SkeletonBlock className="h-10 w-full" />
        <SkeletonBlock className="h-10 w-1/2" />
      </div>
    );
  }
  const chips = [25_000, 50_000, 100_000, 195_000];
  return (
    <article
      className="rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5 lg:p-6"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-start justify-between">
        <div>
          <span className={LABEL_CLASSES.eyebrow}>Retrait instantané · 1-Clic</span>
          <h2 className="mt-1 text-lg font-bold text-[#0E1512]">Virement express mobile money</h2>
          <p className="mt-0.5 text-[11px] text-[#6E7A74]">
            0% frais Wave &amp; Orange · Dernier retrait validé il y a 2 min
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
          <Zap className="h-3 w-3" />
          Instantané
        </span>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <label htmlFor="withdrawal-amount" className={cx(LABEL_CLASSES.eyebrow, 'mb-2 block')}>
            Montant à retirer
          </label>
          <div className="relative">
            <input
              id="withdrawal-amount"
              type="text"
              inputMode="numeric"
              pattern="[0-9 ]+"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d ]/g, ''))}
              className={cx(
                INPUT_CLASSES.base,
                'h-14 w-full pr-20 font-mono text-[22px] font-bold tabular-nums text-[#0E1512]',
              )}
              aria-describedby="withdrawal-available"
            />
            <span
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs text-[#6E7A74]"
              aria-hidden
            >
              FCFA
            </span>
          </div>
          <p id="withdrawal-available" className="mt-2 text-[11px] text-[#6E7A74]">
            Solde immédiatement disponible :{' '}
            <strong className="font-semibold text-[#0E1512]">{formatFcfa(available)} FCFA</strong>
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAmount(String(c))}
                className="inline-flex items-center rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-1 font-mono text-[11px] tabular-nums text-[#0E1512] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
              >
                {formatFcfa(c)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className={cx(LABEL_CLASSES.eyebrow, 'mb-2 block')}>Canal mobile money</span>
          <div className="space-y-2">
            <ChannelOption
              value="wave"
              current={channel}
              onChange={setChannel}
              label="Wave CI"
              hint="0 % frais · 10 s"
              badge="Recommandé"
              icon={Smartphone}
            />
            <ChannelOption
              value="orange"
              current={channel}
              onChange={setChannel}
              label="Orange Money"
              hint="0 % frais · 30 s"
              icon={Phone}
            />
            <ChannelOption
              value="mtn"
              current={channel}
              onChange={setChannel}
              label="MTN MoMo CI"
              hint="1 % frais · 60 s"
              icon={Globe}
            />
          </div>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
        <div className="flex items-center gap-2 text-[11px] text-[#4A5550]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#0B5D35]" />
          <span>
            BCEAO / UEMOA · Escrow TLS 1.3 · Chiffrement AES-256 · Reçu SMS + PDF horodaté certifié.
          </span>
        </div>
        <Link
          href={`/${locale}/app/network-marketing?legacy=true&tab=commissions`}
          prefetch={false}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4A5550] transition hover:text-[#0E1512]"
        >
          Autoriser avec code PIN
          <KeyRound className="h-3 w-3" />
        </Link>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onWithdraw}
          disabled={!canWithdraw}
          className={cx(
            BUTTON_CLASSES.primary,
            'h-11 flex-1 text-xs',
            !canWithdraw && 'cursor-not-allowed opacity-50',
          )}
        >
          <Zap className="h-3.5 w-3.5" />
          Retirer sur {channelLabel(channel)}
        </button>
        <button
          type="button"
          onClick={onBankTransfer}
          disabled={!canWithdraw}
          className={cx(
            BUTTON_CLASSES.secondary,
            'h-11 px-4 text-xs',
            !canWithdraw && 'cursor-not-allowed opacity-50',
          )}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Virement bancaire
        </button>
      </div>
    </article>
  );
}

function ChannelOption({
  value,
  current,
  onChange,
  label,
  hint,
  badge,
  icon: Icon,
}: {
  value: Channel;
  current: Channel;
  onChange: (c: Channel) => void;
  label: string;
  hint: string;
  badge?: string;
  icon: typeof Smartphone;
}) {
  const active = current === value;
  return (
    <button
      type="button"
      onClick={() => onChange(value)}
      aria-pressed={active}
      className={cx(
        'flex w-full items-center justify-between gap-3 rounded-[12px] border p-3 text-left transition',
        active
          ? 'border-[#1FD67A] bg-[#1FD67A]/14'
          : 'border-[#E3DDD2] bg-[#FAF8F4] hover:border-[#0E1512]/40',
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={cx(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
            active ? 'bg-[#1FD67A] text-[#0E1512]' : 'bg-[#FFFFFF] text-[#4A5550]',
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={1.5} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-[#0E1512]">{label}</p>
          <p className="font-mono text-[10px] text-[#6E7A74]">{hint}</p>
        </div>
      </div>
      {badge && (
        <span className="rounded-full bg-[#0E1512] px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-[#1FD67A]">
          {badge}
        </span>
      )}
      {active && !badge && <Check className="h-4 w-4 text-[#0B5D35]" />}
    </button>
  );
}

/* =======================================================================
   Earnings split dark panel
   ======================================================================= */

function EarningsSplitPanel({ loading, bonuses }: { loading: boolean; bonuses: BonusLine[] }) {
  return (
    <aside
      className="flex h-full flex-col overflow-hidden rounded-[20px] border border-[#1F2B26] text-[#F4F1EA]"
      style={{
        background: '#0E1512',
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      <div className="border-b border-[#1F2B26] px-5 py-4">
        <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>Répartition des gains</span>
        <h2 className="mt-1 text-base font-semibold text-[#F4F1EA]">
          Plan de compensation RezoFlow
        </h2>
      </div>
      <div className="flex-1 space-y-4 px-5 py-5">
        {loading ? (
          <>
            <SkeletonBlock className="h-4 w-3/4" />
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="h-4 w-1/2" />
          </>
        ) : (
          bonuses.map((b) => (
            <div key={b.type}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#F4F1EA]">{b.name}</span>
                <span className="font-mono text-[11px] tabular-nums text-[#9AA6A0]">
                  {b.percent}% · {formatFcfa(b.amount)}
                </span>
              </div>
              <div
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#1F2B26]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={b.percent}
              >
                <div
                  className="h-full rounded-full bg-[#1FD67A] transition-all duration-500"
                  style={{ width: `${b.percent}%` }}
                />
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-[#9AA6A0]">{b.description}</p>
            </div>
          ))
        )}
      </div>
      <div className="border-t border-[#1F2B26] px-5 py-3 font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
        Zone UEMOA · XOF (FCFA) · Scellé eIDAS
      </div>
    </aside>
  );
}

/* =======================================================================
   Commissions flow table
   ======================================================================= */

function CommissionsFlowCard({ commissions }: { commissions: CommissionRow[] }) {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Commissions &amp; flux réseau récents
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Déblocage automatique à J+2 ou J+7 selon le pack signé
          </p>
        </div>
        <span className={cx(PILL_CLASSES.signature, 'inline-flex items-center gap-1.5')}>
          <span className="h-1.5 w-1.5 rounded-full bg-[#1FD67A]" />
          Synchro live
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] text-sm">
          <thead className="bg-[#FAF8F4] text-[11px] uppercase tracking-widest text-[#6E7A74]">
            <tr>
              <th className="px-5 py-3 text-left font-mono font-semibold">Date</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Filleul</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Pack / nature</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Type bonus</th>
              <th className="px-5 py-3 text-right font-mono font-semibold">Montant</th>
              <th className="px-5 py-3 text-right font-mono font-semibold">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DDD2]/70">
            {commissions.map((c) => (
              <tr key={c.id}>
                <td className="px-5 py-3 font-mono text-xs text-[#4A5550]">{c.date}</td>
                <td className="px-5 py-3 text-xs text-[#0E1512]">{c.filleul}</td>
                <td className="px-5 py-3 text-xs text-[#4A5550]">{c.pack}</td>
                <td className="px-5 py-3">
                  <span className="inline-flex items-center rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#4A5550]">
                    {c.bonusType}
                  </span>
                </td>
                <td className="px-5 py-3 text-right font-mono text-sm font-semibold text-[#0E1512] tabular-nums">
                  +{formatFcfa(c.amount)} FCFA
                </td>
                <td className="px-5 py-3 text-right">
                  <CommissionStatusPill status={c.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-[#E3DDD2] bg-[#FAF8F4] px-5 py-3">
        <span className="font-mono text-[11px] text-[#6E7A74]">
          Affichage de {commissions.length} commissions récentes · 14 transactions ce mois
        </span>
        <button
          type="button"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#0E1512] transition hover:text-[#0B5D35]"
        >
          Historique complet <ArrowUpRight className="h-3 w-3" />
        </button>
      </div>
    </article>
  );
}

function CommissionStatusPill({ status }: { status: CommissionRow['status'] }) {
  if (status === 'cleared')
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
        <Check className="h-2.5 w-2.5" />
        Débloqué
      </span>
    );
  if (status === 'escrow')
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/40 bg-[#FFFBEB] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#92400E]">
        <Clock className="h-2.5 w-2.5" />
        En séquestre
      </span>
    );
  return (
    <span className="inline-flex items-center rounded-full border border-[#DC2626]/40 bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#DC2626]">
      Refusé
    </span>
  );
}

/* =======================================================================
   Withdrawal history table
   ======================================================================= */

function WithdrawalHistoryCard({ withdrawals }: { withdrawals: WithdrawalRow[] }) {
  const total = withdrawals.reduce((s, w) => s + Math.abs(w.amount), 0);
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">
            Historique des retraits &amp; payouts
          </h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Affichage de {withdrawals.length} retraits · Total cumulé :{' '}
            <strong className="font-semibold text-[#0E1512]">{formatFcfa(total)} FCFA</strong> ·
            Tous opérateurs
          </p>
        </div>
        <button type="button" className={cx(BUTTON_CLASSES.ghost, 'h-9 px-3 text-xs')}>
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-[#FAF8F4] text-[11px] uppercase tracking-widest text-[#6E7A74]">
            <tr>
              <th className="px-5 py-3 text-left font-mono font-semibold">Date</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Référence GIM</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Canal</th>
              <th className="px-5 py-3 text-left font-mono font-semibold">Destinataire</th>
              <th className="px-5 py-3 text-right font-mono font-semibold">Montant</th>
              <th className="px-5 py-3 text-right font-mono font-semibold">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3DDD2]/70">
            {withdrawals.map((w) => (
              <tr key={w.id}>
                <td className="px-5 py-3 font-mono text-xs text-[#4A5550]">{w.date}</td>
                <td className="px-5 py-3 font-mono text-xs text-[#0E1512]">{w.gimRef}</td>
                <td className="px-5 py-3">
                  <ChannelBadge channel={w.channel} />
                </td>
                <td className="px-5 py-3 text-xs text-[#4A5550]">{w.destination}</td>
                <td className="px-5 py-3 text-right font-mono text-sm font-semibold text-[#DC2626] tabular-nums">
                  −{formatFcfa(Math.abs(w.amount))} FCFA
                </td>
                <td className="px-5 py-3 text-right">
                  <WithdrawalStatusPill status={w.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E3DDD2] bg-[#FAF8F4] px-5 py-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
          Reçus fiscaux horodatés conformes CI · Assistance VIP Payouts 24/7
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] text-[#0B5D35]">
          0% frais Wave &amp; OM
        </span>
      </div>
    </article>
  );
}

function ChannelBadge({ channel }: { channel: Channel }) {
  const data = {
    wave: { label: 'Wave CI', icon: Smartphone },
    orange: { label: 'Orange Money', icon: Phone },
    mtn: { label: 'MTN MoMo', icon: Globe },
  }[channel];
  const Icon = data.icon;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#4A5550]">
      <Icon className="h-3 w-3" />
      {data.label}
    </span>
  );
}

function WithdrawalStatusPill({ status }: { status: WithdrawalRow['status'] }) {
  if (status === 'paid')
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
        <Check className="h-2.5 w-2.5" />
        Payé
      </span>
    );
  if (status === 'pending')
    return (
      <span className="inline-flex items-center rounded-full border border-[#D97706]/40 bg-[#FFFBEB] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#92400E]">
        En cours
      </span>
    );
  return (
    <span className="inline-flex items-center rounded-full border border-[#DC2626]/40 bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#DC2626]">
      Refusé
    </span>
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
          Passerelle BCEAO · Séquestre AES-256 · GIM-UEMOA sécurisé · Conformité RGPD &amp; eIDAS
        </span>
      </div>
      <span className="font-mono text-[11px] text-[#6E7A74]">
        Syncrolum OS v2 · RezoPay edition
      </span>
    </footer>
  );
}

/* =======================================================================
   Helpers, mapping, types
   ======================================================================= */

function formatFcfa(n: number): string {
  return new Intl.NumberFormat('fr-FR', { useGrouping: true, maximumFractionDigits: 0 }).format(n);
}

function channelLabel(c: Channel): string {
  return c === 'wave' ? 'Wave CI' : c === 'orange' ? 'Orange Money' : 'MTN MoMo';
}

/* =======================================================================
   PayoutModal — POST /api/syncrolum/network-marketing/payout
   ======================================================================= */

function PayoutModal({
  state,
  onClose,
  onSubmit,
}: {
  state: PayoutModalState;
  onClose: () => void;
  onSubmit: (payload: PayoutPayload) => Promise<void>;
}) {
  const [phone, setPhone] = useState('');
  const [accountName, setAccountName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isBank = state.method === 'BANK_TRANSFER';
  const phoneLabel = isBank ? 'Numéro de compte / IBAN' : 'Numéro mobile money';
  const phonePlaceholder = isBank ? 'CI05 12345 67890 12' : '+225 07 00 00 00';
  const canSubmit = phone.trim().length >= 8 && accountName.trim().length >= 2 && !submitting;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await onSubmit({
        amount: state.amount,
        method: state.method,
        phone: phone.trim(),
        accountName: accountName.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payout-modal-title"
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
              <Wallet className="h-3 w-3" />
              Demande de retrait
            </span>
            <h2
              id="payout-modal-title"
              className="mt-2 text-lg font-bold tracking-tight text-[#0E1512]"
            >
              Retirer {formatFcfa(state.amount)} FCFA
            </h2>
            <p className="mt-1 text-xs text-[#4A5550]">
              Via <strong className="font-semibold text-[#0E1512]">{state.methodLabel}</strong> ·
              statut PENDING jusqu&apos;à validation BCEAO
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

        <label className="block">
          <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>{phoneLabel}</span>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={phonePlaceholder}
            required
            minLength={8}
            maxLength={20}
            className={cx(INPUT_CLASSES.base, 'h-10')}
          />
        </label>

        <label className="block">
          <span className={cx(LABEL_CLASSES.inline, 'mb-1 block')}>Nom du titulaire</span>
          <input
            type="text"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            placeholder="Prénom Nom tel qu'enregistré sur le compte"
            required
            minLength={2}
            maxLength={100}
            className={cx(INPUT_CLASSES.base, 'h-10')}
          />
        </label>

        <div className="flex items-start gap-2 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3 text-[11px] text-[#4A5550]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0B5D35]" />
          <span>
            Les fonds sont bloqués en séquestre dès validation. Le solde affiché est mis à jour
            après confirmation par la passerelle BCEAO (≤ 48h).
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
            {submitting ? 'Envoi…' : 'Confirmer le retrait'}
          </button>
        </div>
      </form>
    </div>
  );
}

interface WalletKpis {
  availableFcfa: number;
  pendingFcfa: number;
  commissionsMonthFcfa: number;
  commissionsGoalPct: number;
  withdrawalsMonthFcfa: number;
  withdrawalCount: number;
  objectiveFcfa: number;
  monthLabel: string;
  goalTier: string;
}

interface BonusLine {
  type: string;
  name: string;
  amount: number;
  percent: number;
  description: string;
}

interface CommissionRow {
  id: string;
  date: string;
  filleul: string;
  pack: string;
  bonusType: string;
  amount: number;
  status: 'cleared' | 'escrow' | 'refused';
}

interface WithdrawalRow {
  id: string;
  date: string;
  gimRef: string;
  channel: Channel;
  destination: string;
  amount: number;
  status: 'paid' | 'pending' | 'refused';
}

interface ApiBonus {
  type?: string;
  name?: string;
  amount?: number;
  percent?: number;
  description?: string;
}

interface ApiWithdrawal {
  id: string;
  amountFcfa?: number;
  amount?: number;
  channel?: string | null;
  destination?: string | null;
  gimRef?: string | null;
  status?: string;
  requestedAt?: string;
}

interface CommissionsApi {
  availableBalance?: number;
  totalEarnedCents?: number;
  totalPaidCents?: number;
  pendingAmount?: number;
  bonusBreakdown?: ApiBonus[];
  withdrawals?: ApiWithdrawal[];
  commissions?: Array<{
    id?: string;
    createdAt?: string;
    filleul?: string;
    pack?: string;
    bonusType?: string;
    amount?: number;
    status?: string;
  }>;
}

function mapKpis(api: CommissionsApi): WalletKpis {
  const available = api.availableBalance ?? DEMO_KPIS.availableFcfa;
  const pending = api.pendingAmount ?? DEMO_KPIS.pendingFcfa;
  const monthCommissions = api.totalEarnedCents ?? DEMO_KPIS.commissionsMonthFcfa;
  const totalPaid = api.totalPaidCents ?? DEMO_KPIS.withdrawalsMonthFcfa;
  return {
    availableFcfa: available,
    pendingFcfa: pending,
    commissionsMonthFcfa: monthCommissions,
    commissionsGoalPct: Math.round((monthCommissions / DEMO_KPIS.objectiveFcfa) * 100),
    withdrawalsMonthFcfa: totalPaid,
    withdrawalCount: api.withdrawals?.length ?? DEMO_KPIS.withdrawalCount,
    objectiveFcfa: DEMO_KPIS.objectiveFcfa,
    monthLabel: DEMO_KPIS.monthLabel,
    goalTier: DEMO_KPIS.goalTier,
  };
}

function mapBonuses(api: CommissionsApi): BonusLine[] {
  if (!api.bonusBreakdown || api.bonusBreakdown.length === 0) return DEMO_BONUSES;
  return api.bonusBreakdown.map((b, i) => ({
    type: b.type ?? `BONUS_${i}`,
    name: b.name ?? 'Bonus',
    amount: b.amount ?? 0,
    percent: b.percent ?? 0,
    description: b.description ?? '',
  }));
}

function mapCommissions(api: CommissionsApi): CommissionRow[] {
  if (!api.commissions || api.commissions.length === 0) return DEMO_COMMISSIONS;
  return api.commissions.slice(0, 8).map((c, i) => ({
    id: c.id ?? `cm-${i}`,
    date: c.createdAt ? formatDate(c.createdAt) : 'Récent',
    filleul: c.filleul ?? 'Filleul',
    pack: c.pack ?? 'Pack',
    bonusType: c.bonusType ?? 'FAST_START',
    amount: c.amount ?? 0,
    status: (c.status as CommissionRow['status']) ?? 'cleared',
  }));
}

function mapWithdrawals(api: CommissionsApi): WithdrawalRow[] {
  if (!api.withdrawals || api.withdrawals.length === 0) return DEMO_WITHDRAWALS;
  return api.withdrawals.slice(0, 8).map((w, i) => {
    const amount = w.amountFcfa ?? w.amount ?? 0;
    return {
      id: w.id,
      date: w.requestedAt ? formatDate(w.requestedAt) : 'Récent',
      gimRef: w.gimRef ?? `GIM-UEMOA-${99_000 + i}`,
      channel: (w.channel as Channel) ?? 'wave',
      destination: w.destination ?? '+225 07 •• •• 17',
      amount: -Math.abs(amount),
      status: (w.status as WithdrawalRow['status']) ?? 'paid',
    };
  });
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

/* =======================================================================
   Demo data — chiffres Stitch RezoFlow EXACTS
   ======================================================================= */

const DEMO_KPIS: WalletKpis = {
  availableFcfa: 420_000,
  pendingFcfa: 45_000,
  commissionsMonthFcfa: 1_020_000,
  commissionsGoalPct: 170,
  withdrawalsMonthFcfa: 355_000,
  withdrawalCount: 7,
  objectiveFcfa: 600_000,
  monthLabel: 'Octobre',
  goalTier: '4 Élite',
};

const DEMO_BONUSES: BonusLine[] = [
  {
    type: 'FAST_START',
    name: 'Bonus parrainage direct · Fast Start',
    amount: 408_000,
    percent: 40,
    description: 'Prime instantanée sur les packs d’adhésion des filleuls directs N1.',
  },
  {
    type: 'BINARY_TEAM',
    name: 'Bonus binaire d’équipe · Dual Team',
    amount: 357_000,
    percent: 35,
    description: '10 à 15 % calculés sur le volume BV de la branche faible.',
  },
  {
    type: 'MATCHING_BONUS',
    name: 'Matching bonus · Générations 1-3',
    amount: 153_000,
    percent: 15,
    description: 'Jusqu’à 3 générations sur les commissions de vos filleuls directs.',
  },
  {
    type: 'LEADERSHIP_POOL',
    name: 'Pool leadership · Diamant',
    amount: 102_000,
    percent: 10,
    description: 'Partage mensuel du chiffre d’affaires global entre les rangs Diamant+.',
  },
];

const DEMO_COMMISSIONS: CommissionRow[] = [
  {
    id: 'cm-1',
    date: '09 déc. 14:20',
    filleul: 'Lacina Fofana',
    pack: 'Pack Agent Indépendant · Yopougon Kouté',
    bonusType: 'FAST_START',
    amount: 45_000,
    status: 'cleared',
  },
  {
    id: 'cm-2',
    date: '09 déc. 11:08',
    filleul: 'Awa Diallo',
    pack: 'Pack Pro · Upgrade Master',
    bonusType: 'MATCHING',
    amount: 75_000,
    status: 'cleared',
  },
  {
    id: 'cm-3',
    date: '08 déc. 17:42',
    filleul: 'Habib Touré',
    pack: 'Pack Sous-Agent Marchand',
    bonusType: 'BINARY_TEAM',
    amount: 15_000,
    status: 'cleared',
  },
  {
    id: 'cm-4',
    date: '08 déc. 09:15',
    filleul: 'Moussa Camara',
    pack: 'Pack Master · Acompte',
    bonusType: 'FAST_START',
    amount: 60_000,
    status: 'escrow',
  },
  {
    id: 'cm-5',
    date: '07 déc. 16:03',
    filleul: 'Koffi Kouamé',
    pack: 'Pack Pro · Cocody Angré',
    bonusType: 'MATCHING',
    amount: 75_000,
    status: 'cleared',
  },
  {
    id: 'cm-6',
    date: '06 déc. 09:50',
    filleul: 'Salimata Ouédraogo',
    pack: 'Pack Pro · Ouaga Zone 1',
    bonusType: 'LEADERSHIP',
    amount: 45_000,
    status: 'escrow',
  },
];

const DEMO_WITHDRAWALS: WithdrawalRow[] = [
  {
    id: 'w-1',
    date: '09 déc. 15:12',
    gimRef: 'GIM99841-BCEAO-SECURE-24817',
    channel: 'wave',
    destination: '+225 07 •• •• 17 · Wave CI',
    amount: -195_000,
    status: 'paid',
  },
  {
    id: 'w-2',
    date: '06 déc. 10:30',
    gimRef: 'GIM99782-BCEAO-SECURE-24817',
    channel: 'orange',
    destination: '+225 07 •• •• 29 · Orange CI',
    amount: -60_000,
    status: 'paid',
  },
  {
    id: 'w-3',
    date: '03 déc. 09:14',
    gimRef: 'GIM99735-BCEAO-SECURE-24817',
    channel: 'wave',
    destination: '+225 07 •• •• 17 · Wave CI',
    amount: -40_000,
    status: 'paid',
  },
  {
    id: 'w-4',
    date: '01 déc. 17:42',
    gimRef: 'GIM99701-BCEAO-SECURE-24817',
    channel: 'mtn',
    destination: '+225 05 •• •• 02 · MTN MoMo',
    amount: -25_000,
    status: 'paid',
  },
  {
    id: 'w-5',
    date: '28 nov. 11:05',
    gimRef: 'GIM99612-BCEAO-SECURE-24817',
    channel: 'orange',
    destination: '+225 07 •• •• 29 · Orange CI',
    amount: -20_000,
    status: 'paid',
  },
  {
    id: 'w-6',
    date: '25 nov. 14:29',
    gimRef: 'GIM99541-BCEAO-SECURE-24817',
    channel: 'wave',
    destination: '+225 07 •• •• 17 · Wave CI',
    amount: -10_000,
    status: 'pending',
  },
  {
    id: 'w-7',
    date: '22 nov. 08:51',
    gimRef: 'GIM99488-BCEAO-SECURE-24817',
    channel: 'wave',
    destination: '+225 07 •• •• 17 · Wave CI',
    amount: -5_000,
    status: 'paid',
  },
];
