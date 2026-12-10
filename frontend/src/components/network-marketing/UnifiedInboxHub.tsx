'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CardSkeleton, SkeletonBlock } from '@/components/brand/IvorySkeletons';
import type { InboxThreadDTO, InboxThreadsResponse } from '@/app/api/syncrolum/inbox/threads/route';
import {
  ArrowLeft,
  ArrowUpRight,
  AtSign,
  Bot,
  CheckCheck,
  CircleUserRound,
  Clock,
  Download,
  Inbox,
  Mic,
  Paperclip,
  Phone,
  Pin,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkle,
  Target,
  TrendingUp,
  Users,
  Video,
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

export interface UnifiedInboxHubProps {
  locale: string;
  userName: string;
  orgName: string;
}

type ChannelId = 'all' | 'whatsapp' | 'sms' | 'linkinbio' | 'voice';

export function UnifiedInboxHub({ locale, userName, orgName }: UnifiedInboxHubProps) {
  const { toast } = useToast();
  const [activeChannel, setActiveChannel] = useState<ChannelId>('all');
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [draft, setDraft] = useState<string>('');
  const [serverThreads, setServerThreads] = useState<Conversation[] | null>(null);
  const [serverKpis, setServerKpis] = useState<InboxThreadsResponse['kpis'] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<boolean>(false);
  const [optimisticMessages, setOptimisticMessages] = useState<Record<string, Message[]>>({});

  const reload = useCallback(async () => {
    setError(null);
    try {
      const data = await api<InboxThreadsResponse>('/api/syncrolum/inbox/threads');
      const mapped = data.threads.map(mapDtoToConversation);
      setServerThreads(mapped);
      setServerKpis(data.kpis);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setError('Module Marketing de réseau désactivé pour cet espace.');
      } else if (err instanceof ApiError) {
        setError(err.message || "Impossible de charger l'inbox.");
      } else {
        setError("Impossible de charger l'inbox.");
      }
      setServerThreads([]);
      setServerKpis(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!cancelled) await reload();
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  // Pick a non-empty source: real threads if any, otherwise curated demo.
  const conversations = useMemo<Conversation[]>(() => {
    if (serverThreads && serverThreads.length > 0) return serverThreads;
    return DEMO_CONVERSATIONS;
  }, [serverThreads]);

  // Default the active conversation to the first one of the current source.
  useEffect(() => {
    if (!activeConvId && conversations.length > 0) {
      setActiveConvId(conversations[0]!.id);
    }
  }, [activeConvId, conversations]);

  const activeConv = useMemo(() => {
    return (
      conversations.find((c) => c.id === activeConvId) ?? conversations[0] ?? DEMO_CONVERSATIONS[0]!
    );
  }, [activeConvId, conversations]);

  const filteredConvs = useMemo(() => {
    if (activeChannel === 'all') return conversations;
    return conversations.filter((c) => c.channel === activeChannel);
  }, [activeChannel, conversations]);

  const channelCounts = useMemo(() => {
    const base: Record<ChannelId, number> = {
      all: conversations.length,
      whatsapp: 0,
      sms: 0,
      linkinbio: 0,
      voice: 0,
    };
    for (const c of conversations) base[c.channel]++;
    return base;
  }, [conversations]);

  // KPI values: prefer server totals when real data is present, otherwise
  // curated demo numbers that match DEMO_CONVERSATIONS.
  const hasRealData = Boolean(serverThreads && serverThreads.length > 0);
  const kpiOpened = hasRealData && serverKpis ? String(serverKpis.opened) : '24';
  const kpiHot = hasRealData && serverKpis ? String(serverKpis.hot) : '9';
  const kpiConversion = hasRealData && serverKpis ? `${serverKpis.conversionPct} %` : '38 %';

  const handleSend = useCallback(async () => {
    const text = draft.trim();
    if (!text || !activeConv || sending) return;
    const threadId = activeConv.id;
    const channel =
      activeConv.channel === 'whatsapp'
        ? 'WHATSAPP'
        : activeConv.channel === 'sms'
          ? 'SMS'
          : 'WHATSAPP';
    const tempId = `tmp-${Date.now()}`;
    const optimistic: Message = {
      id: tempId,
      from: 'me',
      text,
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };
    setOptimisticMessages((prev) => ({
      ...prev,
      [threadId]: [...(prev[threadId] ?? []), optimistic],
    }));
    setDraft('');
    setSending(true);
    try {
      await api('/api/syncrolum/network-marketing/inbox/reply', {
        method: 'POST',
        body: { threadId, body: text, channel },
      });
      toast('Message envoyé', 'success');
      await reload();
    } catch (err) {
      setOptimisticMessages((prev) => {
        const next = { ...prev };
        next[threadId] = (next[threadId] ?? []).filter((m) => m.id !== tempId);
        return next;
      });
      setDraft(text);
      const msg =
        err instanceof ApiError
          ? err.message || 'Envoi impossible'
          : 'Envoi impossible — vérifiez votre connexion.';
      toast(msg, 'error');
    } finally {
      setSending(false);
    }
  }, [draft, activeConv, sending, toast, reload]);

  const handleMarkRead = useCallback(async (threadId: string) => {
    try {
      await api('/api/syncrolum/network-marketing/inbox/mark-read', {
        method: 'POST',
        body: { threadId },
      });
      setServerThreads((prev) =>
        prev ? prev.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t)) : prev,
      );
    } catch {
      // Silent — read-state is best-effort.
    }
  }, []);

  useEffect(() => {
    if (!activeConv || activeConv.unread === 0) return;
    void handleMarkRead(activeConv.id);
  }, [activeConv, handleMarkRead]);

  const handleInsertPaymentLink = useCallback(() => {
    const snippet =
      '💳 Lien de paiement sécurisé Wave / Orange / MTN :\nhttps://rezoflow.com/pay/{{order_id}}\n\nValide 24h · 100% réversible.';
    setDraft((d) => (d.trim() ? `${d}\n\n${snippet}` : snippet));
    toast('Lien MoMo inséré dans le brouillon', 'success');
  }, [toast]);

  const exportThreads = useCallback(() => {
    const rows = [
      ['Nom', 'Canal', 'Score', 'Dernier message', 'Heure', 'Non lu'],
      ...(serverThreads ?? []).map((c) => [
        c.name,
        c.channel,
        String(c.score),
        c.lastMessage,
        c.time,
        String(c.unread),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inbox-threads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast(`Inbox exportée · ${serverThreads?.length ?? 0} threads`, 'success');
  }, [serverThreads, toast]);

  const activeConvWithOptimistic = useMemo<Conversation>(() => {
    if (!activeConv) return activeConv;
    const extras = optimisticMessages[activeConv.id] ?? [];
    if (extras.length === 0) return activeConv;
    return { ...activeConv, messages: [...activeConv.messages, ...extras] };
  }, [activeConv, optimisticMessages]);

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1600px] px-6 py-8 lg:px-10 space-y-6">
        <InboxHeader
          locale={locale}
          userName={userName}
          orgName={orgName}
          onExport={exportThreads}
          canExport={!loading && (serverThreads?.length ?? 0) > 0}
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
          aria-label="Indicateurs boîte de réception"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {loading ? (
            <>
              <CardSkeleton lines={2} />
              <CardSkeleton lines={2} />
              <CardSkeleton lines={2} />
              <CardSkeleton lines={2} />
            </>
          ) : (
            <>
              <InboxKpi
                icon={Inbox}
                label="Conversations ouvertes"
                value={kpiOpened}
                hint={hasRealData ? 'Threads CRM synchronisés' : '+6 depuis hier · 4 non lues'}
              />
              <InboxKpi
                icon={TrendingUp}
                label="Prospects chauds (score > 80)"
                value={kpiHot}
                hint={
                  hasRealData
                    ? 'Dérivé des contacts MLM (stage + rôle)'
                    : 'Dont 3 en attente de push MoMo'
                }
                valueTone="signature"
              />
              <InboxKpi
                icon={Clock}
                label="Temps de réponse moyen"
                value="2 min 14"
                hint="Médiane · IA Serge en 42 s"
              />
              <InboxKpi
                icon={Target}
                label="Taux de conversion inbox"
                value={kpiConversion}
                hint="Prospect → pack Pro · J+72h"
              />
            </>
          )}
        </section>

        {/* Main 3-panel layout */}
        <section
          className="grid min-h-[720px] grid-cols-1 gap-5 xl:grid-cols-[320px_minmax(0,1fr)_320px]"
          aria-label="Boîte de réception unifiée"
        >
          {loading ? (
            <InboxLoadingSkeleton />
          ) : (
            <>
              <ConversationsPanel
                conversations={filteredConvs}
                activeConvId={activeConv.id}
                setActiveConvId={setActiveConvId}
                activeChannel={activeChannel}
                setActiveChannel={setActiveChannel}
                channelCounts={channelCounts}
              />
              <ThreadPanel
                conv={activeConvWithOptimistic}
                draft={draft}
                setDraft={setDraft}
                locale={locale}
                onSend={handleSend}
                onInsertPaymentLink={handleInsertPaymentLink}
                sending={sending}
              />
              <ProspectPanel conv={activeConv} />
            </>
          )}
        </section>

        <ComplianceStrip />
      </div>
    </div>
  );
}

function InboxLoadingSkeleton() {
  return (
    <>
      <aside
        className="flex h-full flex-col gap-3 rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-4"
        style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
        aria-busy
      >
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="h-10 w-full" />
        <div className="flex gap-1.5">
          <SkeletonBlock className="h-6 w-14" />
          <SkeletonBlock className="h-6 w-14" />
          <SkeletonBlock className="h-6 w-14" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 py-2">
            <SkeletonBlock className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <SkeletonBlock className="h-3 w-3/5" />
              <SkeletonBlock className="h-2.5 w-4/5" />
            </div>
          </div>
        ))}
      </aside>
      <article
        className="flex h-full flex-col gap-4 rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
        style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
        aria-busy
      >
        <SkeletonBlock className="h-10 w-full" />
        <div className="flex-1 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBlock
              key={i}
              className={cx('h-10', i % 2 === 0 ? 'w-3/5' : 'ml-auto w-2/5', 'rounded-[16px]')}
            />
          ))}
        </div>
        <SkeletonBlock className="h-11 w-full" />
      </article>
      <aside className="hidden xl:block" aria-busy>
        <CardSkeleton lines={6} />
      </aside>
    </>
  );
}

/* =======================================================================
   Header
   ======================================================================= */

function InboxHeader({
  locale,
  userName,
  orgName,
  onExport,
  canExport,
}: {
  locale: string;
  userName: string;
  orgName: string;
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
              <Inbox className="h-3 w-3" />
              Boîte de réception unifiée RezoBrain
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0B5D35]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1FD67A]" />
              Passerelle WhatsApp &amp; GSM active
            </span>
          </div>
          <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-tight text-[#0E1512] lg:text-[34px]">
            Tous vos canaux prospects dans une seule vue
          </h1>
          <p className="mt-1.5 max-w-[760px] text-sm text-[#4A5550]">
            Centralisation omnicanale par{' '}
            <strong className="font-semibold text-[#0E1512]">{userName}</strong>
            {' · '}
            {orgName} · WhatsApp Business Cloud, SMS direct, leads Link-in-Bio Abidjan-Dakar-Douala
            · scoring IA RezoBrain &amp; suggestions de closing.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#6E7A74]">
            <span className="uppercase tracking-widest">Latence Edge</span>
            <span className="rounded-md border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-semibold text-[#0E1512]">
              42 ms · Abidjan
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
              Exporter l&apos;inbox
            </button>
            <Link
              href={`/${locale}/app/crm`}
              prefetch={false}
              className={cx(BUTTON_CLASSES.primary, 'h-10 px-4 text-xs')}
            >
              <Plus className="h-3.5 w-3.5" />
              Nouveau message
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

/* =======================================================================
   KPI
   ======================================================================= */

interface InboxKpiProps {
  icon: typeof Inbox;
  label: string;
  value: string;
  hint: string;
  valueTone?: 'default' | 'signature';
}

function InboxKpi({ icon: Icon, label, value, hint, valueTone }: InboxKpiProps) {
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
   Panel 1 — Conversations
   ======================================================================= */

interface ConversationsPanelProps {
  conversations: Conversation[];
  activeConvId: string;
  setActiveConvId: (id: string) => void;
  activeChannel: ChannelId;
  setActiveChannel: (c: ChannelId) => void;
  channelCounts: Record<ChannelId, number>;
}

function ConversationsPanel(props: ConversationsPanelProps) {
  const {
    conversations,
    activeConvId,
    setActiveConvId,
    activeChannel,
    setActiveChannel,
    channelCounts,
  } = props;
  return (
    <aside
      className="flex h-full flex-col overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="border-b border-[#E3DDD2] bg-[#FAF8F4] px-4 py-3">
        <h2 className="text-sm font-semibold text-[#0E1512]">Conversations</h2>
        <p className={cx(LABEL_CLASSES.helper, 'mt-0.5')}>
          {conversations.length} fil{conversations.length > 1 ? 's' : ''} ·{' '}
          {conversations.filter((c) => c.unread).length} non lu
          {conversations.filter((c) => c.unread).length > 1 ? 's' : ''}
        </p>
      </div>

      {/* Search */}
      <div className="border-b border-[#E3DDD2] p-3">
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7A74]"
            strokeWidth={1.5}
          />
          <input
            type="text"
            placeholder="Rechercher un prospect…"
            className={cx(INPUT_CLASSES.withLeadingIcon, 'h-10 w-full text-xs')}
          />
        </div>
      </div>

      {/* Channel filters */}
      <div className="border-b border-[#E3DDD2] p-3">
        <span className={cx(LABEL_CLASSES.eyebrow, 'mb-2 block')}>Filtres par canal</span>
        <ul className="flex flex-wrap gap-1.5">
          {CHANNEL_FILTERS.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => setActiveChannel(f.id)}
                aria-pressed={activeChannel === f.id}
                className={cx(
                  'inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 font-mono text-[10px] uppercase tracking-widest transition',
                  activeChannel === f.id
                    ? 'border-[#0E1512] bg-[#0E1512] text-[#F4F1EA]'
                    : 'border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] hover:border-[#0E1512]/30',
                )}
              >
                <f.icon className="h-3 w-3" strokeWidth={1.5} />
                {f.label}
                <span
                  className={cx(
                    'ml-0.5 rounded-full px-1.5 font-mono text-[9px] tabular-nums',
                    activeChannel === f.id
                      ? 'bg-[#1FD67A] text-[#0E1512]'
                      : 'bg-[#E3DDD2] text-[#4A5550]',
                  )}
                >
                  {channelCounts[f.id]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Conversation list */}
      <ul className="flex-1 divide-y divide-[#E3DDD2]/70 overflow-y-auto">
        {conversations.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => setActiveConvId(c.id)}
              aria-pressed={c.id === activeConvId}
              className={cx(
                'flex w-full items-start gap-3 px-4 py-3 text-left transition',
                c.id === activeConvId ? 'bg-[#1FD67A]/14' : 'hover:bg-[#FAF8F4]',
              )}
            >
              <div className="relative shrink-0">
                <span
                  aria-hidden
                  className={cx(
                    'flex h-10 w-10 items-center justify-center rounded-full font-mono text-[11px] font-bold',
                    c.avatarClass,
                  )}
                >
                  {c.initials}
                </span>
                <ChannelDot channel={c.channel} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-[#0E1512]">
                    {c.flag} {c.name}
                  </p>
                  <span className="shrink-0 font-mono text-[9px] uppercase tracking-widest text-[#6E7A74]">
                    {c.time}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-[#4A5550]">{c.lastMessage}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <ScorePill score={c.score} />
                  {c.unread > 0 && (
                    <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1FD67A] px-1 font-mono text-[9px] font-bold text-[#0E1512]">
                      {c.unread}
                    </span>
                  )}
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function ChannelDot({ channel }: { channel: ChannelId }) {
  const map: Record<Exclude<ChannelId, 'all'>, { class: string; icon: typeof Phone }> = {
    whatsapp: { class: 'bg-[#1FD67A]', icon: CircleUserRound },
    sms: { class: 'bg-[#D97706]', icon: Smartphone },
    linkinbio: { class: 'bg-[#0E1512]', icon: AtSign },
    voice: { class: 'bg-[#0072CE]', icon: Mic },
  };
  if (channel === 'all') return null;
  const item = map[channel];
  const Icon = item.icon;
  return (
    <span
      aria-hidden
      className={cx(
        'absolute -right-0.5 -bottom-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#FFFFFF] text-white',
        item.class,
      )}
    >
      <Icon className="h-2 w-2" strokeWidth={2.5} />
    </span>
  );
}

function ScorePill({ score }: { score: number }) {
  const hot = score >= 80;
  const warm = score >= 60;
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest tabular-nums',
        hot
          ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#0B5D35]'
          : warm
            ? 'border-[#D97706]/40 bg-[#FFFBEB] text-[#92400E]'
            : 'border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550]',
      )}
    >
      Score {score}
    </span>
  );
}

/* =======================================================================
   Panel 2 — Thread
   ======================================================================= */

function ThreadPanel({
  conv,
  draft,
  setDraft,
  locale,
  onSend,
  onInsertPaymentLink,
  sending,
}: {
  conv: Conversation;
  draft: string;
  setDraft: (v: string) => void;
  locale: string;
  onSend: () => void;
  onInsertPaymentLink: () => void;
  sending: boolean;
}) {
  return (
    <article
      className="flex h-full flex-col overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      {/* Thread header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#E3DDD2] bg-[#FAF8F4] px-5 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className={cx(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold',
              conv.avatarClass,
            )}
          >
            {conv.initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#0E1512]">
              {conv.flag} {conv.name}
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
              {conv.city} · {CHANNEL_LABELS[conv.channel]} · WhatsApp Cloud v20.0
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <IconBtn icon={Phone} label="Appel VoIP" />
          <IconBtn icon={Video} label="Visio" />
          <IconBtn icon={Pin} label="Épingler" />
          <IconBtn icon={ArrowUpRight} label="Fiche contact" />
        </div>
      </div>

      {/* Messages */}
      <ul className="flex-1 space-y-4 overflow-y-auto bg-[#FAF8F4] px-5 py-5">
        {conv.messages.map((m) => (
          <MessageBubble key={m.id} msg={m} />
        ))}
      </ul>

      {/* RezoBrain suggestions strip */}
      <div className="border-t border-[#E3DDD2] bg-[#FFFFFF] px-5 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className={cx(LABEL_CLASSES.eyebrow, 'flex items-center gap-1')}>
            <Bot className="h-3 w-3 text-[#0B5D35]" strokeWidth={1.75} />
            Suggestions IA RezoBrain
          </span>
          <Link
            href={`/${locale}/app/network-marketing/station`}
            prefetch={false}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0E1512] transition hover:text-[#0B5D35]"
          >
            Ouvrir la station
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
        <ul className="mt-2 flex flex-wrap gap-2">
          {conv.suggestions.map((s) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => setDraft(s)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#1FD67A]/40 bg-[#1FD67A]/14 px-2.5 py-1 text-xs text-[#0B5D35] transition hover:border-[#1FD67A] hover:bg-[#1FD67A]/20"
              >
                <Sparkle className="h-3 w-3" strokeWidth={1.5} />
                {s}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Composer */}
      <div className="border-t border-[#E3DDD2] bg-[#FFFFFF] p-4">
        <div className="flex items-end gap-2">
          <IconBtn icon={Paperclip} label="Joindre un fichier" />
          <IconBtn icon={Mic} label="Note vocale" />
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={1}
            placeholder={`Message à ${conv.name.split(' ')[0]}…`}
            className={cx(INPUT_CLASSES.textarea, 'min-h-[44px] w-full resize-none text-sm')}
          />
          <button
            type="button"
            onClick={onSend}
            disabled={!draft.trim() || sending}
            className={cx(
              BUTTON_CLASSES.primary,
              'h-11 shrink-0 px-4 text-xs',
              (!draft.trim() || sending) && 'cursor-not-allowed opacity-50',
            )}
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? 'Envoi…' : 'Envoyer via WhatsApp API'}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#6E7A74]">
          <span className="font-mono uppercase tracking-widest">
            ⚡ Envoi scellé HMAC-SHA256 · paliers WABA Meta Niveau 2
          </span>
          <button
            type="button"
            onClick={onInsertPaymentLink}
            className="inline-flex items-center gap-1 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#0E1512] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
          >
            <Zap className="h-3 w-3 text-[#0B5D35]" />
            Insérer lien Wave / MoMo
          </button>
        </div>
      </div>
    </article>
  );
}

function IconBtn({ icon: Icon, label }: { icon: typeof Phone; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] transition hover:border-[#1FD67A] hover:text-[#0B5D35]"
    >
      <Icon className="h-4 w-4" strokeWidth={1.5} />
    </button>
  );
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.from === 'me';
  return (
    <li className={cx('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cx(
          'max-w-[72%] rounded-[16px] px-4 py-2.5 text-sm shadow-sm',
          isUser
            ? 'bg-[#1FD67A] text-[#0E1512]'
            : 'bg-[#FFFFFF] text-[#0E1512] border border-[#E3DDD2]',
        )}
      >
        <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>
        <div
          className={cx(
            'mt-1.5 flex items-center justify-end gap-1 font-mono text-[9px] uppercase tracking-widest',
            isUser ? 'text-[#0E1512]/70' : 'text-[#6E7A74]',
          )}
        >
          <span>{msg.time}</span>
          {isUser && (
            <CheckCheck
              className={cx('h-3 w-3', msg.read ? 'text-[#0E1512]' : 'text-[#0E1512]/40')}
              strokeWidth={2}
            />
          )}
        </div>
      </div>
    </li>
  );
}

/* =======================================================================
   Panel 3 — Prospect
   ======================================================================= */

function ProspectPanel({ conv }: { conv: Conversation }) {
  return (
    <aside
      className="flex h-full flex-col gap-4 overflow-hidden rounded-[20px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      {/* Avatar + name */}
      <div className="flex flex-col items-center text-center">
        <span
          aria-hidden
          className={cx(
            'flex h-16 w-16 items-center justify-center rounded-full font-mono text-base font-bold',
            conv.avatarClass,
          )}
        >
          {conv.initials}
        </span>
        <p className="mt-2 text-sm font-semibold text-[#0E1512]">
          {conv.flag} {conv.name}
        </p>
        <p className="mt-0.5 text-[11px] text-[#6E7A74]">{conv.city}</p>
      </div>

      {/* Score IA */}
      <div
        className="rounded-[14px] border border-[#1F2B26] p-3 text-[#F4F1EA]"
        style={{
          background: '#0E1512',
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <div className="flex items-center justify-between">
          <span className={cx(LABEL_CLASSES.eyebrow, 'text-[#9AA6A0]')}>
            Score d&apos;intention d&apos;achat IA
          </span>
          <span
            className={cx(
              'rounded-full border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest',
              conv.score >= 80
                ? 'border-[#1FD67A]/40 bg-[#1FD67A]/14 text-[#1FD67A]'
                : 'border-[#D97706]/40 bg-[#D97706]/14 text-[#D97706]',
            )}
          >
            {conv.score >= 80 ? 'Chaud' : 'Tiède'}
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="font-mono text-[32px] font-bold leading-none tabular-nums text-[#1FD67A]">
            {conv.score}
          </span>
          <span className="font-mono text-xs text-[#9AA6A0]">/ 100</span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#1F2B26]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={conv.score}
        >
          <div className="h-full rounded-full bg-[#1FD67A]" style={{ width: `${conv.score}%` }} />
        </div>
        <p className="mt-2 text-[11px] text-[#9AA6A0]">
          Dernière mise à jour il y a{' '}
          <strong className="font-semibold text-[#1FD67A]">{conv.scoreUpdatedMin} min</strong>
        </p>
      </div>

      {/* Tags */}
      <div>
        <span className={LABEL_CLASSES.eyebrow}>Tags prospection</span>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {conv.tags.map((t) => (
            <li key={t}>
              <span className="inline-flex items-center rounded-full border border-[#E3DDD2] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#4A5550]">
                {t}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-2">
        <QuickStat label="Interactions 7 j" value={String(conv.stats.interactions)} />
        <QuickStat label="Dernier message" value={conv.stats.lastSeen} />
        <QuickStat label="Canal préféré" value={conv.stats.preferredChannel} />
        <QuickStat label="Fuseau" value={conv.stats.timezone} />
      </div>

      {/* Actions */}
      <ul className="space-y-2">
        <ActionRow icon={Zap} title="Envoyer lien Wave / MoMo" tone="primary" />
        <ActionRow icon={Mic} title="Envoyer note vocale IA" />
        <ActionRow icon={Users} title="Transférer à un mentor" />
      </ul>

      <p className="mt-auto font-mono text-[10px] uppercase tracking-widest text-[#6E7A74]">
        Centralisation omnicanale · RezoBrain v3
      </p>
    </aside>
  );
}

function QuickStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-2.5">
      <p className="font-mono text-[9px] uppercase tracking-widest text-[#6E7A74]">{label}</p>
      <p className="mt-0.5 truncate font-mono text-xs font-semibold text-[#0E1512] tabular-nums">
        {value}
      </p>
    </div>
  );
}

function ActionRow({
  icon: Icon,
  title,
  tone,
}: {
  icon: typeof Zap;
  title: string;
  tone?: 'primary';
}) {
  return (
    <li>
      <button
        type="button"
        className={cx(
          'flex w-full items-center gap-2 rounded-[12px] border px-3 py-2 text-left text-xs font-medium transition',
          tone === 'primary'
            ? 'border-[#1FD67A] bg-[#1FD67A] text-[#0E1512] hover:bg-[#19BE6B]'
            : 'border-[#E3DDD2] bg-[#FAF8F4] text-[#0E1512] hover:border-[#1FD67A] hover:text-[#0B5D35]',
        )}
      >
        <Icon
          className={cx('h-4 w-4', tone === 'primary' ? 'text-[#0E1512]' : 'text-[#0B5D35]')}
          strokeWidth={1.5}
        />
        <span className="flex-1">{title}</span>
        <ArrowUpRight className="h-3 w-3" strokeWidth={2} />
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
          WhatsApp Business Cloud v20.0 · SMS GSM failover · Link-in-Bio Abidjan · Dakar · Douala ·
          scoring IA RezoBrain
        </span>
      </div>
      <span className="font-mono text-[11px] text-[#6E7A74]">Syncrolum OS v2 · Inbox edition</span>
    </footer>
  );
}

/* =======================================================================
   Data
   ======================================================================= */

interface Message {
  id: string;
  from: 'me' | 'them';
  text: string;
  time: string;
  read?: boolean;
}

interface Conversation {
  id: string;
  name: string;
  flag: string;
  initials: string;
  city: string;
  channel: Exclude<ChannelId, 'all'>;
  score: number;
  scoreUpdatedMin: number;
  time: string;
  lastMessage: string;
  unread: number;
  avatarClass: string;
  tags: string[];
  stats: {
    interactions: number;
    lastSeen: string;
    preferredChannel: string;
    timezone: string;
  };
  suggestions: string[];
  messages: Message[];
}

const CHANNEL_LABELS: Record<Exclude<ChannelId, 'all'>, string> = {
  whatsapp: 'WhatsApp',
  sms: 'SMS',
  linkinbio: 'Link-in-Bio',
  voice: 'Note vocale',
};

/* -----------------------------------------------------------------------
   Server → UI adapter — maps an InboxThreadDTO to the richer Conversation
   shape the UI renders. Fields the server doesn't yet carry (city, tags,
   full message thread, suggestions) are filled with safe defaults derived
   from the DTO. The adapter stays pure so testing / future wire-ups keep
   the mapping centralized.
   ----------------------------------------------------------------------- */

function flagFromPhone(phone: string | null): string {
  if (!phone) return '🌍';
  const normalized = phone.replace(/\s/g, '');
  if (normalized.startsWith('+225')) return '🇨🇮';
  if (normalized.startsWith('+221')) return '🇸🇳';
  if (normalized.startsWith('+223')) return '🇲🇱';
  if (normalized.startsWith('+226')) return '🇧🇫';
  if (normalized.startsWith('+237')) return '🇨🇲';
  if (normalized.startsWith('+243')) return '🇨🇩';
  if (normalized.startsWith('+229')) return '🇧🇯';
  if (normalized.startsWith('+228')) return '🇹🇬';
  if (normalized.startsWith('+227')) return '🇳🇪';
  if (normalized.startsWith('+224')) return '🇬🇳';
  return '🌍';
}

function initialsFromName(name: string): string {
  const parts = name
    .split(/\s+/)
    .filter((p) => p.length > 0)
    .slice(0, 2);
  if (parts.length === 0) return '??';
  return parts.map((p) => p[0]!.toUpperCase()).join('');
}

function avatarClassForChannel(channel: Exclude<ChannelId, 'all'>, hot: boolean): string {
  if (hot) return 'bg-[#1FD67A]/14 text-[#0B5D35]';
  if (channel === 'sms') return 'bg-[#D97706]/14 text-[#92400E]';
  if (channel === 'linkinbio') return 'bg-[#0E1512] text-[#1FD67A]';
  if (channel === 'voice') return 'bg-[#0072CE]/14 text-[#0072CE]';
  return 'bg-[#E3DDD2] text-[#0E1512]';
}

function tagsFromDto(dto: InboxThreadDTO): string[] {
  const t: string[] = [];
  if (dto.mlmRole === 'LEADER') t.push('Leader');
  else if (dto.mlmRole === 'ACTIF') t.push('Pack Pro actif');
  else if (dto.mlmRole === 'FILLEUL') t.push('Filleul');
  else t.push('Prospect');
  if (dto.stage) t.push(`Stage · ${dto.stage.toLowerCase()}`);
  if (dto.channel === 'whatsapp') t.push('WhatsApp');
  if (dto.channel === 'sms') t.push('SMS GSM');
  if (dto.channel === 'linkinbio') t.push('Lead Link-in-Bio');
  if (dto.channel === 'voice') t.push('Vocal IA');
  return t.slice(0, 4);
}

function suggestionsForDto(dto: InboxThreadDTO): string[] {
  if (dto.score >= 80) {
    return [
      'Envoyer lien Wave / MoMo 75 000 FCFA',
      'Partager vidéo onboarding Serge 15 min',
      'Programmer appel de bienvenue ce soir 19 h',
    ];
  }
  if (dto.score >= 60) {
    return [
      'Envoyer note vocale Feel/Felt/Found',
      'Inviter au webinaire jeudi 19:30',
      'Programmer relance 72 h si silence',
    ];
  }
  return ['Envoyer message de bienvenue IA', 'Qualifier avec 3 questions découverte'];
}

function mapDtoToConversation(dto: InboxThreadDTO): Conversation {
  const hot = dto.score >= 80;
  return {
    id: dto.id,
    name: dto.name,
    flag: flagFromPhone(dto.phone),
    initials: initialsFromName(dto.name),
    city: dto.phone ?? '—',
    channel: dto.channel,
    score: dto.score,
    scoreUpdatedMin: 0,
    time: dto.time,
    lastMessage: dto.lastMessage,
    unread: dto.unread,
    avatarClass: avatarClassForChannel(dto.channel, hot),
    tags: tagsFromDto(dto),
    stats: {
      interactions: Math.max(1, Math.floor(dto.score / 8)),
      lastSeen: dto.time,
      preferredChannel:
        dto.channel === 'whatsapp'
          ? 'WhatsApp'
          : dto.channel === 'sms'
            ? 'SMS GSM'
            : dto.channel === 'linkinbio'
              ? 'Link-in-Bio'
              : 'Vocal IA',
      timezone: 'GMT (local)',
    },
    suggestions: suggestionsForDto(dto),
    messages: [
      {
        id: `${dto.id}-last`,
        from: 'them',
        text: dto.lastMessage,
        time: dto.time,
      },
    ],
  };
}

const CHANNEL_FILTERS: {
  id: ChannelId;
  label: string;
  icon: typeof Inbox;
}[] = [
  { id: 'all', label: 'Tous', icon: Inbox },
  { id: 'whatsapp', label: 'WhatsApp', icon: CircleUserRound },
  { id: 'sms', label: 'SMS', icon: Smartphone },
  { id: 'linkinbio', label: 'Link-in-Bio', icon: AtSign },
  { id: 'voice', label: 'Vocal', icon: Mic },
];

const DEMO_CONVERSATIONS: Conversation[] = [
  {
    id: 'c-koffi',
    name: 'Koffi Kouamé',
    flag: '🇨🇮',
    initials: 'KK',
    city: 'Cocody Angré · Abidjan',
    channel: 'whatsapp',
    score: 93,
    scoreUpdatedMin: 4,
    time: '11:48',
    lastMessage: '⚡ En attente OTP Wave · 40 000 FCFA sur +225 05 84 12 34 88',
    unread: 2,
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
    tags: ['Pack Pro', 'Wave CI', 'OTP en attente', 'Mentor Serge'],
    stats: {
      interactions: 18,
      lastSeen: '2 min',
      preferredChannel: 'WhatsApp',
      timezone: 'GMT (CI)',
    },
    suggestions: [
      'Envoyer accusé réception Wave dès confirmation',
      'Partager vidéo onboarding Serge 15 min',
      'Programmer appel de bienvenue ce soir 19 h',
    ],
    messages: [
      {
        id: 'm-1',
        from: 'them',
        text: 'Hello Serge ! Je viens de voir ton message, le lien Wave fonctionne bien.',
        time: '11:42',
      },
      {
        id: 'm-2',
        from: 'me',
        text: 'Super Koffi ! Tu peux valider directement avec ton code secret Wave. Je suis en ligne si besoin.',
        time: '11:44',
        read: true,
      },
      {
        id: 'm-3',
        from: 'them',
        text: "C'est fait ! J'ai reçu la demande sur mon téléphone, je valide l'OTP là maintenant.",
        time: '11:47',
      },
      {
        id: 'm-4',
        from: 'them',
        text: '⚡ En attente OTP Wave · 40 000 FCFA sur +225 05 84 12 34 88',
        time: '11:48',
      },
    ],
  },
  {
    id: 'c-awa',
    name: 'Awa Diallo',
    flag: '🇸🇳',
    initials: 'AD',
    city: 'Grand Yoff · Dakar',
    channel: 'whatsapp',
    score: 89,
    scoreUpdatedMin: 12,
    time: '11:31',
    lastMessage: 'Je regarde la vidéo ce soir et je te dis demain, promis !',
    unread: 0,
    avatarClass: 'bg-[#1FD67A]/14 text-[#0B5D35]',
    tags: ['Pack Pro', 'Wolof', 'Teranga', 'Follow-up J+1'],
    stats: {
      interactions: 14,
      lastSeen: '17 min',
      preferredChannel: 'WhatsApp · Wolof',
      timezone: 'GMT (SN)',
    },
    suggestions: [
      'Envoyer note vocale Wolof Feel/Felt/Found',
      'Programmer relance 72 h si silence',
      'Inviter au webinaire Sénégal jeudi 19:30',
    ],
    messages: [
      {
        id: 'm-1',
        from: 'me',
        text: "Salut Awa ! Comme promis je t'envoie la vidéo de Serge qui explique tout en 15 min.",
        time: '11:20',
        read: true,
      },
      {
        id: 'm-2',
        from: 'them',
        text: "Merci beaucoup ! J'ai pas le temps maintenant, mais je la regarde ce soir.",
        time: '11:28',
      },
      {
        id: 'm-3',
        from: 'them',
        text: 'Je regarde la vidéo ce soir et je te dis demain, promis !',
        time: '11:31',
      },
    ],
  },
  {
    id: 'c-lacina',
    name: 'Lacina Fofana',
    flag: '🇨🇮',
    initials: 'LF',
    city: 'Yopougon · Abidjan',
    channel: 'sms',
    score: 71,
    scoreUpdatedMin: 28,
    time: '10:42',
    lastMessage: "SMS Flash bien reçu sur mon 4G. Je valide l'acompte de 40 000 FCFA.",
    unread: 1,
    avatarClass: 'bg-[#D97706]/14 text-[#92400E]',
    tags: ['Pack Pro Webinaire', 'SMS flash', 'Acompte'],
    stats: {
      interactions: 9,
      lastSeen: '1 h 05',
      preferredChannel: 'SMS GSM',
      timezone: 'GMT (CI)',
    },
    suggestions: ['Envoyer lien Wave CI pour acompte', 'Confirmer réception SMS dans 10 min'],
    messages: [
      {
        id: 'm-1',
        from: 'me',
        text: 'Lacina, le lien Wave pour l’acompte 40 000 FCFA arrive par SMS dans 1 min.',
        time: '10:30',
        read: true,
      },
      {
        id: 'm-2',
        from: 'them',
        text: "SMS Flash bien reçu sur mon 4G. Je valide l'acompte de 40 000 FCFA.",
        time: '10:42',
      },
    ],
  },
  {
    id: 'c-fatou',
    name: 'Fatou Diallo',
    flag: '🇲🇱',
    initials: 'FD',
    city: 'ACI 2000 · Bamako',
    channel: 'linkinbio',
    score: 64,
    scoreUpdatedMin: 45,
    time: '09:18',
    lastMessage: 'Nouveau lead capturé depuis le Link-in-Bio TikTok',
    unread: 0,
    avatarClass: 'bg-[#0E1512] text-[#1FD67A]',
    tags: ['Lead TikTok', 'Bambara', 'Nouveau'],
    stats: {
      interactions: 1,
      lastSeen: '2 h 32',
      preferredChannel: 'Instagram DM',
      timezone: 'GMT (ML)',
    },
    suggestions: ['Envoyer message de bienvenue Bambara', 'Programmer un appel découverte'],
    messages: [
      {
        id: 'm-1',
        from: 'them',
        text: 'Nouveau lead capturé depuis le Link-in-Bio TikTok',
        time: '09:18',
      },
    ],
  },
  {
    id: 'c-habib',
    name: 'Habib Touré',
    flag: '🇲🇱',
    initials: 'HT',
    city: 'Faladié · Bamako',
    channel: 'voice',
    score: 58,
    scoreUpdatedMin: 90,
    time: 'Hier',
    lastMessage: '🎙️ Note vocale 32 s · Feel/Felt/Found Dioula',
    unread: 0,
    avatarClass: 'bg-[#0072CE]/14 text-[#0072CE]',
    tags: ['Dioula', 'Vocal IA', 'Relance'],
    stats: {
      interactions: 6,
      lastSeen: 'Hier',
      preferredChannel: 'WhatsApp · Dioula',
      timezone: 'GMT (ML)',
    },
    suggestions: ['Envoyer version française du script', 'Programmer appel jeudi matin'],
    messages: [
      {
        id: 'm-1',
        from: 'me',
        text: '🎙️ Note vocale 32 s · Feel/Felt/Found Dioula',
        time: 'Hier',
        read: false,
      },
    ],
  },
  {
    id: 'c-grace',
    name: 'Grâce Moukoko',
    flag: '🇨🇲',
    initials: 'GM',
    city: 'Douala Akwa',
    channel: 'whatsapp',
    score: 52,
    scoreUpdatedMin: 150,
    time: 'Lun',
    lastMessage: 'Ok merci, je regarde ça avec mon mari ce weekend.',
    unread: 0,
    avatarClass: 'bg-[#E3DDD2] text-[#0E1512]',
    tags: ['Pidgin', 'J+7 relance'],
    stats: {
      interactions: 4,
      lastSeen: 'Lundi',
      preferredChannel: 'WhatsApp · Pidgin',
      timezone: 'WAT (CM)',
    },
    suggestions: ['Relance 7 j post-webinaire', 'Partager témoignage Clarisse'],
    messages: [
      {
        id: 'm-1',
        from: 'them',
        text: 'Ok merci, je regarde ça avec mon mari ce weekend.',
        time: 'Lun',
      },
    ],
  },
];
