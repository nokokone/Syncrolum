'use client';

/**
 * CheckoutProviderSelector — charter v2.
 *
 * Multi-provider picker for checkout flows. Fetches the ranked provider
 * list from `/api/syncrolum/payments/providers?currency=X` and renders a
 * radio card grid in the Ivoire palette. One signature-green CTA at the
 * bottom confirms the selection; a parent handler decides what to do
 * with the choice (e.g. POST /api/orders with a `provider` query param).
 *
 * Charter v2 primitives used (all from `@/config/syncrolumDesignSystem`):
 *   - SHELL_CLASSES.page / contentColumn
 *   - CARD_CLASSES.elevated (the shell), CARD_CLASSES.base (each option)
 *   - BUTTON_CLASSES.primary (the signature green CTA, one per view)
 *   - BUTTON_CLASSES.ghost (the "Annuler" link)
 *   - LABEL_CLASSES.eyebrow (mono-uppercase tracking-widest)
 *   - PILL_CLASSES.signature / neutral / warning
 *   - SkeletonBlock + CardSkeleton for the loading state (NO round spinner)
 *
 * This is a presentation + fetch component only — it never calls any
 * charge endpoint directly (that stays the parent's responsibility, so
 * forks wire this to their own order-creation flow).
 */

import { useEffect, useState, useCallback } from 'react';
import { Check, CreditCard, Smartphone, Wallet, Globe, Lock } from 'lucide-react';
import {
  BUTTON_CLASSES,
  CARD_CLASSES,
  LABEL_CLASSES,
  PILL_CLASSES,
  SHELL_CLASSES,
} from '@/config/syncrolumDesignSystem';
import { SkeletonBlock, CardSkeleton } from '@/components/ui/IvorySkeletons';
import { api } from '@/lib/api';
import type {
  CheckoutProviderDTO,
  CheckoutProvidersResponse,
  CheckoutProviderId,
} from '@/app/api/syncrolum/payments/providers/route';

export type { CheckoutProviderDTO, CheckoutProviderId };

export interface CheckoutProviderSelectorProps {
  /** ISO 4217 currency code. Drives the ranking. */
  currency: string;
  /** Amount in smallest currency unit — for UI display only. */
  amount: number;
  /** Optional heading shown above the card grid. */
  title?: string;
  /** Optional subtitle. */
  subtitle?: string;
  /** Called with the chosen provider id when the user confirms. */
  onConfirm: (providerId: CheckoutProviderId) => void;
  /** Optional "cancel" callback — renders a ghost "Annuler" link next to the CTA. */
  onCancel?: () => void;
  /** Pre-select a provider when the parent already knows the preferred one. */
  initialSelection?: CheckoutProviderId;
}

const PROVIDER_ICONS: Record<CheckoutProviderId, React.ComponentType<{ className?: string }>> = {
  stripe: CreditCard,
  paypal: Wallet,
  saspay: Smartphone,
  bictorys: Globe,
};

function formatAmount(amountSmallestUnit: number, currency: string): string {
  const up = currency.toUpperCase();
  const zeroDecimal = new Set(['XOF', 'XAF', 'JPY', 'KRW', 'VND', 'HUF', 'TWD', 'CLP']);
  if (zeroDecimal.has(up)) {
    return `${amountSmallestUnit.toLocaleString('fr-FR')} ${up}`;
  }
  const major = (amountSmallestUnit / 100).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${major} ${up}`;
}

function SelectorSkeleton(): React.JSX.Element {
  return (
    <div className="space-y-3">
      <SkeletonBlock className="h-7 w-48 rounded-[10px]" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <CardSkeleton key={i} lines={2} />
        ))}
      </div>
      <SkeletonBlock className="h-11 w-full rounded-[12px]" />
    </div>
  );
}

export function CheckoutProviderSelector({
  currency,
  amount,
  title,
  subtitle,
  onConfirm,
  onCancel,
  initialSelection,
}: CheckoutProviderSelectorProps): React.JSX.Element {
  const [providers, setProviders] = useState<CheckoutProviderDTO[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CheckoutProviderId | null>(initialSelection ?? null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api<CheckoutProvidersResponse>(
          `/api/syncrolum/payments/providers?currency=${encodeURIComponent(currency)}`,
        );
        if (cancelled) return;
        setProviders(res.providers);
        if (!initialSelection) {
          const firstConfigured = res.providers.find((p) => p.configured);
          if (firstConfigured) setSelected(firstConfigured.id);
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Erreur de chargement';
        setError(msg);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currency, initialSelection]);

  const handleConfirm = useCallback(() => {
    if (!selected) return;
    const chosen = providers?.find((p) => p.id === selected);
    if (!chosen || !chosen.configured) return;
    onConfirm(selected);
  }, [selected, providers, onConfirm]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!providers) return;
      const configuredProviders = providers.filter((p) => p.configured);
      if (configuredProviders.length === 0) return;
      const currentIdx = configuredProviders.findIndex((p) => p.id === selected);
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = configuredProviders[(currentIdx + 1) % configuredProviders.length];
        if (next) setSelected(next.id);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev =
          configuredProviders[
            (currentIdx - 1 + configuredProviders.length) % configuredProviders.length
          ];
        if (prev) setSelected(prev.id);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleConfirm();
      }
    },
    [providers, selected, handleConfirm],
  );

  if (error) {
    return (
      <div className={`${CARD_CLASSES.base} p-6`}>
        <span className={PILL_CLASSES.warning}>Erreur</span>
        <p className="mt-3 text-[13px] text-[#4A5550]">{error}</p>
      </div>
    );
  }

  if (!providers) {
    return <SelectorSkeleton />;
  }

  if (providers.length === 0) {
    return (
      <div className={`${CARD_CLASSES.base} p-6 text-center`}>
        <span className={PILL_CLASSES.warning}>Aucun provider</span>
        <p className="mt-3 text-[13px] text-[#4A5550]">
          Aucun fournisseur de paiement ne supporte la devise {currency.toUpperCase()}. Contactez
          l’équipe pour activer un provider compatible.
        </p>
      </div>
    );
  }

  return (
    <div>
      {(title || subtitle) && (
        <div className="mb-5">
          {title && (
            <>
              <div className={LABEL_CLASSES.eyebrow}>Sélection du moyen de paiement</div>
              <h2 className="mt-1 text-[22px] font-bold tracking-tight text-[#0E1512]">{title}</h2>
            </>
          )}
          {subtitle && <p className="mt-2 text-[13px] text-[#4A5550]">{subtitle}</p>}
        </div>
      )}

      <div
        role="radiogroup"
        aria-label="Fournisseur de paiement"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="grid grid-cols-1 gap-3 outline-none sm:grid-cols-2"
      >
        {providers.map((p) => {
          const Icon = PROVIDER_ICONS[p.id];
          const isSelected = selected === p.id;
          const disabled = !p.configured;
          return (
            <button
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-disabled={disabled}
              disabled={disabled}
              key={p.id}
              onClick={() => !disabled && setSelected(p.id)}
              className={`group relative flex min-h-[120px] flex-col items-start gap-3 rounded-[16px] border p-4 text-left transition-all focus:outline-none focus:ring-2 focus:ring-[#0E1512]/15 ${
                isSelected
                  ? 'border-[#1FD67A] bg-[#1FD67A]/[0.06] shadow-[0_8px_24px_-8px_rgba(31,214,122,0.35)]'
                  : disabled
                    ? 'border-[#E3DDD2] bg-[#FAF8F4] opacity-60 cursor-not-allowed'
                    : 'border-[#E3DDD2] bg-white hover:border-[#0E1512]/40 hover:bg-[#FAF8F4]'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden
                    className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${
                      isSelected ? 'bg-[#1FD67A]/14 text-[#0B5D35]' : 'bg-[#EAE5DC] text-[#0E1512]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[14px] font-semibold text-[#0E1512]">{p.label}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      {p.recommended && <span className={PILL_CLASSES.signature}>Recommandé</span>}
                      {p.fallback && !disabled && (
                        <span className={PILL_CLASSES.neutral}>Alternative</span>
                      )}
                      {disabled && <span className={PILL_CLASSES.warning}>Non configuré</span>}
                    </div>
                  </div>
                </div>
                {isSelected && (
                  <span
                    aria-hidden
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1FD67A] text-[#0E1512]"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </div>
              <p className="text-[12.5px] leading-snug text-[#4A5550]">{p.sublabel}</p>
              {p.methods.length > 0 && (
                <div className="mt-auto flex flex-wrap gap-1.5">
                  {p.methods.slice(0, 4).map((m) => (
                    <span
                      key={m}
                      className="rounded-[8px] border border-[#E3DDD2] bg-white px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#6E7A74]"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#E3DDD2] pt-5">
        <div className="flex items-center gap-2">
          <Lock aria-hidden className="h-3.5 w-3.5 text-[#6E7A74]" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
            Chiffré bout-en-bout · 3-D Secure
          </span>
        </div>
        <div className="flex items-center gap-3">
          {onCancel && (
            <button type="button" onClick={onCancel} className={BUTTON_CLASSES.ghost}>
              Annuler
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!selected || !providers.find((p) => p.id === selected)?.configured}
            className={BUTTON_CLASSES.primary}
          >
            Continuer — {formatAmount(amount, currency)}
          </button>
        </div>
      </div>
    </div>
  );
}

export { SHELL_CLASSES };
