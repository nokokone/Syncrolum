'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  FileText,
  Hash,
  Headphones,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Timer,
  Users,
  Zap,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import type { InitiateCheckoutResponse } from '@/app/api/syncrolum/network-marketing/checkout/initiate/route';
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

export interface CheckoutMoMoHubProps {
  locale: string;
  userName: string;
  orgName: string;
}

type Step = 1 | 2 | 3;
type MethodId = 'wave' | 'orange' | 'mtn' | 'moov';

export function CheckoutMoMoHub({ locale, userName, orgName }: CheckoutMoMoHubProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<Step>(1);
  const [method, setMethod] = useState<MethodId>('wave');
  const [phone, setPhone] = useState<string>('+225 07 12 34 56 78');
  const [email, setEmail] = useState<string>('konenoko83@gmail.com');
  const [acceptTos, setAcceptTos] = useState<boolean>(true);
  const [pushSeconds, setPushSeconds] = useState<number>(0);
  const [orderRef, setOrderRef] = useState<string>(generateTxRef());
  const [orderId, setOrderId] = useState<string | null>(null);
  const [initiating, setInitiating] = useState<boolean>(false);

  // Push waiting timer — only runs while on step 2
  useEffect(() => {
    if (step !== 2) return;
    const id = window.setInterval(() => {
      setPushSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [step]);

  const activeMethod = useMemo(() => METHODS.find((m) => m.id === method) ?? METHODS[0]!, [method]);

  const canSubmit = Boolean(phone.trim().length >= 10 && email.includes('@') && acceptTos);

  const handleInitiate = useCallback(async () => {
    if (initiating) return;
    setInitiating(true);
    try {
      const payload: Record<string, unknown> = {
        method,
        phone: phone.trim(),
      };
      if (email.trim()) payload.email = email.trim();
      const res = await api<InitiateCheckoutResponse>(
        '/api/syncrolum/network-marketing/checkout/initiate',
        { method: 'POST', body: payload },
      );
      setOrderId(res.order.id);
      setOrderRef(res.order.reference);
      setPushSeconds(0);
      setStep(2);
      toast(res.message, 'success');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.status === 403
            ? 'Module Marketing de réseau désactivé pour cet espace.'
            : err.message || 'Checkout impossible'
          : 'Checkout impossible — vérifiez votre connexion.';
      toast(msg, 'error');
    } finally {
      setInitiating(false);
    }
  }, [initiating, method, phone, email, toast]);

  const handleResendPush = useCallback(() => {
    setPushSeconds(0);
    toast(`Push ${activeMethod.name} renvoyé sur ${phone}`, 'success');
  }, [activeMethod.name, phone, toast]);

  const handleCancel = useCallback(() => {
    setStep(1);
    setPushSeconds(0);
    setOrderId(null);
    toast('Checkout annulé', 'info');
  }, [toast]);

  const handleSimulatePaid = useCallback(() => {
    // The real PAID transition is driven by the provider's signed webhook
    // (Wave / Orange / MTN / Moov → /api/webhooks/<provider>). This button
    // only advances the UX for demo and QA; no financial state changes.
    setStep(3);
    toast('Simulation UX · en production, le webhook provider signe la bascule PAID.', 'info');
  }, [toast]);

  const handleCopyReference = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(orderRef);
      toast('Référence copiée dans le presse-papiers', 'success');
    } catch {
      toast(`Référence · ${orderRef}`, 'info');
    }
  }, [orderRef, toast]);

  const handleDownloadReceipt = useCallback(() => {
    const rows = [
      ['Référence', orderRef],
      ['Order ID', orderId ?? '—'],
      ['Méthode', activeMethod.name],
      ['Téléphone', phone],
      ['Email', email],
      ['Statut', 'PAID (simulation UX)'],
      ['Horodatage', new Date().toISOString()],
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `recu-mlm-${orderRef}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('Reçu téléchargé · ' + orderRef, 'success');
  }, [orderRef, orderId, activeMethod.name, phone, email, toast]);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1400px] px-6 py-8 lg:px-10 space-y-6">
        <CheckoutHeader locale={locale} userName={userName} orgName={orgName} step={step} />

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-5">
            {step === 1 && (
              <StepPaymentForm
                method={method}
                setMethod={setMethod}
                phone={phone}
                setPhone={setPhone}
                email={email}
                setEmail={setEmail}
                acceptTos={acceptTos}
                setAcceptTos={setAcceptTos}
                canSubmit={canSubmit && !initiating}
                onNext={handleInitiate}
                initiating={initiating}
              />
            )}
            {step === 2 && (
              <StepPushWaiting
                activeMethod={activeMethod}
                phone={phone}
                pushSeconds={pushSeconds}
                txRef={orderRef}
                onBack={handleCancel}
                onSimulatePaid={handleSimulatePaid}
                onResendPush={handleResendPush}
              />
            )}
            {step === 3 && (
              <StepPaymentConfirmed
                activeMethod={activeMethod}
                phone={phone}
                email={email}
                txRef={orderRef}
                userName={userName}
                locale={locale}
                onCopyReference={handleCopyReference}
                onDownloadReceipt={handleDownloadReceipt}
              />
            )}
          </div>

          <OrderSummarySidebar step={step} activeMethod={activeMethod} />
        </section>

        {step === 1 && (
          <section>
            <TrustStrip />
          </section>
        )}

        <ComplianceStrip step={step} />
      </div>
    </div>
  );
}

/* =======================================================================
   Header
   ======================================================================= */

function CheckoutHeader({
  locale,
  userName,
  orgName,
  step,
}: {
  locale: string;
  userName: string;
  orgName: string;
  step: Step;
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
              <CreditCard className="h-3 w-3" />
              Checkout Mobile Money
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
              <Lock className="h-3 w-3" />
              Protocole BCEAO · PCI-DSS Saspay
            </span>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-tight text-[#0E1512] lg:text-[34px]">
            Pack Démarrage Pro &amp; Licence RezoFlow
          </h1>
          <p className="mt-1.5 max-w-[760px] text-sm text-[#4A5550]">
            Finalisation sécurisée du paiement par{' '}
            <strong className="font-semibold text-[#0E1512]">{userName}</strong>
            {' · '}
            {orgName} · Wave, Orange Money, MTN MoMo &amp; Moov Money · reçu SMS &amp; e-mail
            instantané.
          </p>
        </div>
        <StepperBadge step={step} />
      </div>
    </header>
  );
}

function StepperBadge({ step }: { step: Step }) {
  const steps = [
    { id: 1 as Step, label: 'Pack & paiement', icon: CreditCard },
    { id: 2 as Step, label: 'Validation push', icon: Smartphone },
    { id: 3 as Step, label: 'Reçu', icon: BadgeCheck },
  ];
  return (
    <ol className="flex items-center gap-2" aria-label="Progression du checkout">
      {steps.map((s, i) => {
        const done = s.id < step;
        const current = s.id === step;
        return (
          <li key={s.id} className="flex items-center gap-2">
            <div
              className={cx(
                'inline-flex items-center gap-2 rounded-[12px] border px-2.5 py-1.5',
                done && 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]',
                current && !done && 'border-[#0E1512]/80 bg-[#0E1512] text-[#F4F1EA]',
                !current && !done && 'border-[#E3DDD2] bg-[#FAF8F4] text-[#6E7A74]',
              )}
            >
              <span
                className={cx(
                  'flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold',
                  done && 'bg-[#1FD67A] text-[#0E1512]',
                  current && !done && 'bg-[#1FD67A] text-[#0E1512]',
                  !current && !done && 'bg-[#E3DDD2] text-[#6E7A74]',
                )}
              >
                {done ? <Check className="h-3 w-3" strokeWidth={3} /> : s.id}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest">{s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className={cx('h-px w-4', s.id < step ? 'bg-[#1FD67A]' : 'bg-[#E3DDD2]')}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* =======================================================================
   Step 1 — Payment form
   ======================================================================= */

interface StepPaymentFormProps {
  method: MethodId;
  setMethod: (m: MethodId) => void;
  phone: string;
  setPhone: (p: string) => void;
  email: string;
  setEmail: (e: string) => void;
  acceptTos: boolean;
  setAcceptTos: (b: boolean) => void;
  canSubmit: boolean;
  onNext: () => void;
  initiating: boolean;
}

function StepPaymentForm(props: StepPaymentFormProps) {
  const {
    method,
    setMethod,
    phone,
    setPhone,
    email,
    setEmail,
    acceptTos,
    setAcceptTos,
    canSubmit,
    onNext,
    initiating,
  } = props;
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">Vos coordonnées &amp; paiement</h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Choisissez votre opérateur Mobile Money, puis confirmez avec le code secret sur votre
            téléphone.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
          <Zap className="h-3 w-3" />
          Orange Money détecté
        </span>
      </div>
      <div className="space-y-5 p-5">
        {/* Method picker */}
        <div>
          <span className={cx(LABEL_CLASSES.eyebrow, 'mb-2 block')}>Méthode de paiement</span>
          <ul
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
            role="radiogroup"
            aria-label="Opérateur Mobile Money"
          >
            {METHODS.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={method === m.id}
                  onClick={() => setMethod(m.id)}
                  className={cx(
                    'group flex h-full w-full flex-col items-start gap-2 rounded-[14px] border p-3 text-left transition',
                    method === m.id
                      ? 'border-[#1FD67A] bg-[#1FD67A]/14'
                      : 'border-[#E3DDD2] bg-[#FAF8F4] hover:border-[#0E1512]/30',
                  )}
                >
                  <div className="flex items-center justify-between gap-2 self-stretch">
                    <span
                      aria-hidden
                      className={cx(
                        'flex h-10 w-10 items-center justify-center rounded-[10px] font-mono text-[10px] font-bold',
                        m.swatchClass,
                      )}
                    >
                      {m.monogram}
                    </span>
                    {method === m.id ? (
                      <Check className="h-4 w-4 text-[#0B5D35]" strokeWidth={3} />
                    ) : (
                      <span
                        aria-hidden
                        className="h-4 w-4 rounded-full border border-[#E3DDD2] bg-[#FFFFFF]"
                      />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#0E1512]">{m.name}</p>
                    <p className="mt-0.5 text-[11px] text-[#6E7A74]">{m.caption}</p>
                  </div>
                  <span className="mt-auto font-mono text-[10px] uppercase tracking-widest text-[#4A5550]">
                    {m.countries}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            id="ck-phone"
            label="Numéro de téléphone (Mobile Money)"
            value={phone}
            onChange={setPhone}
            placeholder="+225 07 12 34 56 78"
            icon={Phone}
            helper="Format international, préfixe opérateur inclus."
          />
          <TextField
            id="ck-email"
            label="E-mail pour reçu"
            value={email}
            onChange={setEmail}
            placeholder="vous@example.com"
            icon={Mail}
            helper="Reçu PDF scellé envoyé dès validation."
          />
        </div>

        {/* TOS */}
        <label className="flex cursor-pointer items-start gap-3 rounded-[14px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
          <input
            type="checkbox"
            checked={acceptTos}
            onChange={(e) => setAcceptTos(e.target.checked)}
            className="mt-0.5 h-4 w-4 cursor-pointer rounded border-[#4A5550] accent-[#1FD67A]"
          />
          <span className="text-xs leading-relaxed text-[#4A5550]">
            J&apos;accepte les{' '}
            <span className="font-semibold text-[#0E1512] underline underline-offset-2">
              conditions d&apos;adhésion RezoFlow
            </span>{' '}
            et la{' '}
            <span className="font-semibold text-[#0E1512] underline underline-offset-2">
              politique de remboursement 14 jours
            </span>
            . Satisfait ou remboursé intégralement sur votre compte Mobile Money, sans justification
            demandée.
          </span>
        </label>

        {/* CTA */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onNext}
            disabled={!canSubmit}
            className={cx(
              BUTTON_CLASSES.primary,
              'h-12 w-full justify-center text-sm',
              !canSubmit && 'cursor-not-allowed opacity-50',
            )}
          >
            <Send className="h-4 w-4" />
            {initiating ? 'Envoi en cours…' : 'Envoyer la demande de paiement · 75 000 FCFA'}
            <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-center font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
            Transaction chiffrée · protocole BCEAO · passerelle Saspay
          </p>
        </div>
      </div>
    </article>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  icon: Icon,
  helper,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  icon: typeof Phone;
  helper: string;
}) {
  return (
    <label htmlFor={id} className="block">
      <span className={cx(LABEL_CLASSES.eyebrow, 'mb-2 block')}>{label}</span>
      <div className="relative">
        <Icon
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7A74]"
          strokeWidth={1.5}
        />
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cx(INPUT_CLASSES.withLeadingIcon, 'h-11 w-full')}
        />
      </div>
      <span className="mt-1 block text-[11px] text-[#6E7A74]">{helper}</span>
    </label>
  );
}

/* =======================================================================
   Step 2 — Push waiting
   ======================================================================= */

function StepPushWaiting({
  activeMethod,
  phone,
  pushSeconds,
  txRef,
  onBack,
  onSimulatePaid,
  onResendPush,
}: {
  activeMethod: Method;
  phone: string;
  pushSeconds: number;
  txRef: string;
  onBack: () => void;
  onSimulatePaid: () => void;
  onResendPush: () => void;
}) {
  const timer = useMemo(() => formatCountdown(pushSeconds), [pushSeconds]);
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0E1512]">Push {activeMethod.name} envoyé</h2>
          <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
            Validez la demande sur votre téléphone avec votre code secret à 4 chiffres.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/40 bg-[#FFFBEB] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#92400E]">
          <Timer className="h-3 w-3" />
          En attente · {timer}
        </span>
      </div>

      {/* Phone mockup */}
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex items-center justify-center">
          <div
            className="relative w-full max-w-[280px] overflow-hidden rounded-[28px] border border-[#1F2B26] p-4 text-[#F4F1EA]"
            style={{
              background: '#0E1512',
              backgroundImage: 'radial-gradient(rgba(31,214,122,0.08) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
          >
            <div className="flex items-center justify-between text-[10px] text-[#9AA6A0]">
              <span className="font-mono">Orange CI · 4G+</span>
              <span className="font-mono tabular-nums">18:47</span>
            </div>
            <div className="mt-6 flex flex-col items-center text-center">
              <span
                aria-hidden
                className={cx(
                  'flex h-14 w-14 items-center justify-center rounded-[16px] font-mono text-sm font-bold',
                  activeMethod.swatchClass,
                )}
              >
                {activeMethod.monogram}
              </span>
              <p className="mt-3 text-sm font-semibold">Demande de paiement reçue</p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
                RezoFlow · {activeMethod.name}
              </p>
              <span className="mt-4 font-mono text-[28px] font-bold tabular-nums text-[#1FD67A]">
                75 000 FCFA
              </span>
              <p className="mt-1 text-[11px] text-[#9AA6A0]">
                Touchez pour autoriser avec votre code secret.
              </p>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled
                className="inline-flex h-9 cursor-not-allowed items-center justify-center rounded-[10px] border border-[#1F2B26] bg-[#151F1B] font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled
                className="inline-flex h-9 cursor-not-allowed items-center justify-center rounded-[10px] bg-[#1FD67A] font-mono text-[10px] font-bold uppercase tracking-widest text-[#0E1512]"
              >
                Autoriser
              </button>
            </div>
            <p className="mt-3 text-center font-mono text-[9px] uppercase tracking-widest text-[#9AA6A0]">
              Protocole Mobile Banking BCEAO
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-[14px] border border-[#E3DDD2] bg-[#FAF8F4] p-4">
            <span className={LABEL_CLASSES.eyebrow}>Détails de la demande</span>
            <dl className="mt-2 space-y-2 text-xs text-[#4A5550]">
              <RowDetail label="Opérateur" value={activeMethod.name} />
              <RowDetail label="Téléphone" value={phone} />
              <RowDetail label="Montant" value="75 000 FCFA" mono />
              <RowDetail label="Référence" value={txRef} mono />
              <RowDetail label="Temps écoulé" value={timer} mono />
            </dl>
          </div>
          <ol className="space-y-2">
            <HintStep i={1} text={`Déverrouillez votre téléphone sur le numéro ${phone}.`} />
            <HintStep
              i={2}
              text={`Ouvrez la notification « Demande ${activeMethod.name} · RezoFlow » reçue.`}
            />
            <HintStep i={3} text="Validez avec votre code secret à 4 chiffres." />
          </ol>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className={cx(BUTTON_CLASSES.secondary, 'h-10 flex-1 text-xs')}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Modifier le numéro
            </button>
            <button
              type="button"
              onClick={onResendPush}
              className={cx(BUTTON_CLASSES.ghost, 'h-10 flex-1 text-xs')}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Renvoyer la demande
            </button>
          </div>
          <button
            type="button"
            onClick={onSimulatePaid}
            className={cx(BUTTON_CLASSES.primary, 'h-10 text-xs')}
            aria-label="Simuler le paiement validé (sandbox Saspay)"
          >
            <Check className="h-3.5 w-3.5" />
            Simuler la validation Saspay (sandbox)
          </button>
          <p className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
            En production, la confirmation arrive via webhook Saspay HMAC-SHA256
          </p>
        </div>
      </div>
    </article>
  );
}

function RowDetail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">{label}</dt>
      <dd
        className={cx(
          'truncate text-xs font-semibold text-[#0E1512]',
          mono && 'font-mono tabular-nums',
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function HintStep({ i, text }: { i: number; text: string }) {
  return (
    <li className="flex items-start gap-2 text-[11px] text-[#4A5550]">
      <span
        aria-hidden
        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0E1512] font-mono text-[10px] font-bold text-[#1FD67A]"
      >
        {i}
      </span>
      <span>{text}</span>
    </li>
  );
}

/* =======================================================================
   Step 3 — Payment confirmed
   ======================================================================= */

function StepPaymentConfirmed({
  activeMethod,
  phone,
  email,
  txRef,
  userName,
  locale,
  onCopyReference,
  onDownloadReceipt,
}: {
  activeMethod: Method;
  phone: string;
  email: string;
  txRef: string;
  userName: string;
  locale: string;
  onCopyReference: () => void;
  onDownloadReceipt: () => void;
}) {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div
        className="border-b border-[#E3DDD2] p-6"
        style={{
          background: 'linear-gradient(135deg, rgba(31,214,122,0.14), rgba(31,214,122,0.02))',
        }}
      >
        <div className="flex items-start gap-4">
          <span
            aria-hidden
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1FD67A] text-[#0E1512] shadow-[0_12px_28px_-8px_rgba(31,214,122,0.55)]"
          >
            <CheckCircle2 className="h-7 w-7" strokeWidth={1.75} />
          </span>
          <div>
            <h2 className="text-lg font-bold text-[#0E1512]">
              Paiement validé · pack Pro débloqué
            </h2>
            <p className="mt-1 text-sm text-[#4A5550]">
              Merci <strong className="font-semibold text-[#0E1512]">{userName}</strong> · votre
              licence RezoFlow est active. Le reçu officiel a été envoyé à{' '}
              <strong className="font-semibold text-[#0E1512]">{email}</strong> et par SMS au{' '}
              <strong className="font-semibold text-[#0E1512]">{phone}</strong>.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-2">
        <div className="rounded-[14px] border border-[#E3DDD2] bg-[#FAF8F4] p-4">
          <span className={LABEL_CLASSES.eyebrow}>Reçu officiel</span>
          <dl className="mt-2 space-y-2 text-xs text-[#4A5550]">
            <RowDetail label="Statut" value="SUCCÈS" />
            <RowDetail label="Opérateur" value={activeMethod.name} />
            <RowDetail label="Référence RezoFlow" value={txRef} mono />
            <RowDetail
              label="Référence opérateur"
              value={`${activeMethod.opPrefix}-${txRef.slice(-6)}`}
              mono
            />
            <RowDetail label="Montant payé" value="75 000 FCFA" mono />
            <RowDetail label="Frais" value="0 FCFA" mono />
            <RowDetail label="Horodatage" value="09/12/2026 · 18:47 GMT" mono />
          </dl>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onDownloadReceipt}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-[10px] border border-[#E3DDD2] bg-[#FFFFFF] font-mono text-[10px] uppercase tracking-widest text-[#0E1512] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
            >
              <Download className="h-3.5 w-3.5" />
              Reçu PDF
            </button>
            <button
              type="button"
              onClick={onCopyReference}
              className="inline-flex h-9 items-center justify-center gap-1 rounded-[10px] border border-[#E3DDD2] bg-[#FFFFFF] font-mono text-[10px] uppercase tracking-widest text-[#0E1512] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
            >
              <Copy className="h-3.5 w-3.5" />
              Copier la réf
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <span className={LABEL_CLASSES.eyebrow}>Prochaines étapes</span>
          <ul className="space-y-2">
            <NextStep
              icon={BadgeCheck}
              title="Licence RezoFlow activée"
              desc="Accès complet au CRM, station IA et webinaires premium."
            />
            <NextStep
              icon={Users}
              title="Code parrain officiel généré"
              desc={`RZ-${txRef.slice(-4)} · partage immédiat sur WhatsApp.`}
            />
            <NextStep
              icon={Headphones}
              title="Onboarding RezoBrain IA · 15 min"
              desc="Walk-through automatique en 7 étapes dès ce soir."
            />
          </ul>
          <Link
            href={`/${locale}/app/network-marketing/station`}
            prefetch={false}
            className={cx(BUTTON_CLASSES.primary, 'h-11 w-full justify-center text-sm')}
          >
            <ArrowRight className="h-4 w-4" />
            Démarrer mon onboarding
          </Link>
          <Link
            href={`/${locale}/app/network-marketing/wallet`}
            prefetch={false}
            className={cx(BUTTON_CLASSES.ghost, 'h-10 w-full justify-center text-xs')}
          >
            <FileText className="h-3.5 w-3.5" />
            Voir mes transactions
          </Link>
        </div>
      </div>
    </article>
  );
}

function NextStep({
  icon: Icon,
  title,
  desc,
}: {
  icon: typeof BadgeCheck;
  title: string;
  desc: string;
}) {
  return (
    <li className="flex items-start gap-3 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] p-3">
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#0E1512] text-[#1FD67A]"
      >
        <Icon className="h-4 w-4" strokeWidth={1.5} />
      </span>
      <div>
        <p className="text-sm font-medium text-[#0E1512]">{title}</p>
        <p className="mt-0.5 text-[11px] text-[#6E7A74]">{desc}</p>
      </div>
    </li>
  );
}

/* =======================================================================
   Order summary sidebar
   ======================================================================= */

function OrderSummarySidebar({ step, activeMethod }: { step: Step; activeMethod: Method }) {
  return (
    <aside
      className="flex h-full flex-col gap-4 rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div>
        <span className={LABEL_CLASSES.eyebrow}>Votre pack</span>
        <h3 className="mt-1 text-lg font-bold text-[#0E1512]">
          Pack Démarrage Pro &amp; Licence RezoFlow
        </h3>
        <p className="mt-0.5 text-[11px] text-[#6E7A74]">
          Adhésion unique · licence annuelle incluse
        </p>
      </div>

      <ul className="space-y-2">
        {PACK_FEATURES.map((f) => (
          <li key={f.id} className="flex items-start gap-2 text-xs leading-relaxed text-[#4A5550]">
            <span
              aria-hidden
              className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1FD67A]/14 text-[#0B5D35]"
            >
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
            <span>
              <strong className="font-semibold text-[#0E1512]">{f.title}.</strong> {f.desc}
            </span>
          </li>
        ))}
      </ul>

      <div className="rounded-[14px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
        <dl className="space-y-1 text-xs">
          <PriceRow label="Pack adhésion" value="75 000 FCFA" />
          <PriceRow label="Licence 12 mois" value="Incluse" tone="muted" />
          <PriceRow label="Frais plateforme" value="0 FCFA" tone="muted" />
        </dl>
        <div className="my-3 h-px bg-[#E3DDD2]" />
        <dl className="flex items-center justify-between">
          <dt className="font-mono text-[11px] uppercase tracking-widest text-[#6E7A74]">
            Total à payer
          </dt>
          <dd className="font-mono text-[22px] font-bold text-[#0E1512] tabular-nums">
            75 000 FCFA
          </dd>
        </dl>
      </div>

      <div
        className="rounded-[14px] border border-[#1F2B26] p-3 text-[#F4F1EA]"
        style={{
          background: '#0E1512',
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <p className="font-mono text-[10px] uppercase tracking-widest text-[#9AA6A0]">
          Méthode choisie
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span
            aria-hidden
            className={cx(
              'flex h-10 w-10 items-center justify-center rounded-[10px] font-mono text-[11px] font-bold',
              activeMethod.swatchClass,
            )}
          >
            {activeMethod.monogram}
          </span>
          <div>
            <p className="text-sm font-semibold text-[#F4F1EA]">{activeMethod.name}</p>
            <p className="mt-0.5 text-[11px] text-[#9AA6A0]">{activeMethod.caption}</p>
          </div>
        </div>
        <p className="mt-3 flex items-center gap-1 text-[11px] text-[#9AA6A0]">
          <Hash className="h-3 w-3" />
          Étape {step} / 3
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-[14px] border border-[#1FD67A]/40 bg-[#1FD67A]/14 p-3 text-[#0B5D35]">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <p className="text-[11px] leading-relaxed">
          Satisfait ou remboursé 14 jours · intégralement sur votre compte Mobile Money, sans
          justification.
        </p>
      </div>
    </aside>
  );
}

function PriceRow({ label, value, tone }: { label: string; value: string; tone?: 'muted' }) {
  return (
    <div className="flex items-center justify-between">
      <dt className={cx('text-xs', tone === 'muted' ? 'text-[#6E7A74]' : 'text-[#4A5550]')}>
        {label}
      </dt>
      <dd
        className={cx(
          'font-mono text-xs tabular-nums',
          tone === 'muted' ? 'text-[#6E7A74]' : 'font-semibold text-[#0E1512]',
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/* =======================================================================
   Trust strip (Step 1 only)
   ======================================================================= */

function TrustStrip() {
  return (
    <article
      className="overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="grid grid-cols-1 gap-0 md:grid-cols-4">
        {TRUST.map((t, i) => (
          <div
            key={t.id}
            className={cx('flex items-start gap-3 p-4', i > 0 && 'md:border-l md:border-[#E3DDD2]')}
          >
            <span
              aria-hidden
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#1FD67A]/14 text-[#0B5D35]"
            >
              <t.icon className="h-4 w-4" strokeWidth={1.5} />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#0E1512]">{t.title}</p>
              <p className="mt-0.5 text-[11px] text-[#4A5550]">{t.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

/* =======================================================================
   Compliance strip
   ======================================================================= */

function ComplianceStrip({ step }: { step: Step }) {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#E3DDD2] bg-[#FAF8F4] px-5 py-3">
      <div className="flex items-center gap-2 text-[11px] text-[#6E7A74]">
        <Lock className="h-3.5 w-3.5 text-[#0B5D35]" />
        <span className="font-mono uppercase tracking-widest">
          Paiement sécurisé Saspay · webhook HMAC-SHA256 · idempotency-key obligatoire · montants en
          FCFA entier
        </span>
      </div>
      <span className="font-mono text-[11px] text-[#6E7A74]">
        Étape {step} / 3 · Syncrolum OS v2
      </span>
    </footer>
  );
}

/* =======================================================================
   Data
   ======================================================================= */

interface Method {
  id: MethodId;
  name: string;
  caption: string;
  countries: string;
  monogram: string;
  swatchClass: string;
  opPrefix: string;
}

const METHODS: Method[] = [
  {
    id: 'wave',
    name: 'Wave',
    caption: 'CI · SN · ML · BF · frais 0 FCFA',
    countries: 'UEMOA · instant',
    monogram: 'Wv',
    swatchClass: 'bg-[#1E5DF7] text-white',
    opPrefix: 'WVE',
  },
  {
    id: 'orange',
    name: 'Orange Money',
    caption: 'CI · SN · ML · BF · CM · code secret',
    countries: 'UEMOA + CEMAC',
    monogram: 'OM',
    swatchClass: 'bg-[#FF6A00] text-white',
    opPrefix: 'OM',
  },
  {
    id: 'mtn',
    name: 'MTN MoMo',
    caption: 'CI · CM · BF · USSD confirmation',
    countries: 'Afrique anglophone + CEMAC',
    monogram: 'MT',
    swatchClass: 'bg-[#FFCC00] text-[#0E1512]',
    opPrefix: 'MTN',
  },
  {
    id: 'moov',
    name: 'Moov Money',
    caption: 'CI · BJ · TG · BF · code sécurité',
    countries: 'UEMOA · 4 pays',
    monogram: 'Mv',
    swatchClass: 'bg-[#0072CE] text-white',
    opPrefix: 'MOOV',
  },
];

interface Feature {
  id: string;
  title: string;
  desc: string;
}

const PACK_FEATURES: Feature[] = [
  {
    id: 'crm',
    title: 'CRM Kanban RezoFlow',
    desc: '4 colonnes de pipeline, 16 prospects synchronisés WhatsApp.',
  },
  {
    id: 'station',
    title: 'Station RezoBrain IA',
    desc: 'Scripts closing 13 dialectes, téléprompteur, voix Serge & Aïcha.',
  },
  {
    id: 'genealogy',
    title: 'Arbre réseau & généalogie',
    desc: 'Binaire + unilevel, KPIs duplication temps réel.',
  },
  {
    id: 'wallet',
    title: 'Portefeuille RezoPay',
    desc: 'Retraits instant Wave / Orange / MTN, fréquence illimitée.',
  },
  {
    id: 'webinars',
    title: 'Webinaires premium',
    desc: 'Stage live, broadcast WhatsApp Cloud, SMS Flash GSM failover.',
  },
];

const TRUST = [
  {
    id: 't-1',
    title: 'Transaction chiffrée',
    desc: 'Protocole BCEAO · passerelle Saspay certifiée PCI-DSS.',
    icon: Lock,
  },
  {
    id: 't-2',
    title: 'Reçu SMS &amp; email',
    desc: 'Envoyé instantanément dès la validation du code secret.',
    icon: MessageSquare,
  },
  {
    id: 't-3',
    title: 'Satisfait ou remboursé',
    desc: '14 jours · remboursement intégral sur votre Mobile Money.',
    icon: ShieldCheck,
  },
  {
    id: 't-4',
    title: '12 000 agents actifs',
    desc: 'Rejoints en 2026 à travers l&apos;UEMOA et la CEMAC.',
    icon: Users,
  },
];

function generateTxRef(): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `RZF-${rand}`;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
