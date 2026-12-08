/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Link } from '@/i18n/navigation';
import {
  Inbox as InboxIcon,
  Search,
  Send,
  Phone,
  Mail,
  FileText,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  User,
  ArrowRight,
  ExternalLink,
  Tag,
  Briefcase,
  MessageSquare,
  Building,
  Check,
  RefreshCw,
  Bot,
} from 'lucide-react';

export type ContactData = {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  jobTitle: string | null;
  stage: string;
  tags: string[];
  notes: string | null;
  aiPausedAt?: string | null;
  createdAt: string;
};

export type MessageItem = {
  id: string;
  channel: 'SMS' | 'EMAIL' | 'FORM' | 'APPOINTMENT';
  direction: 'INBOUND' | 'OUTBOUND';
  title?: string;
  body: string;
  status?: string;
  createdAt: string;
  meta?: Record<string, unknown>;
};

export type ConversationItem = {
  contact: ContactData;
  deals: Array<{
    id: string;
    title: string;
    valueCents: number | null;
    currency: string;
    stageName: string;
    stageColor: string;
  }>;
  tasks: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    dueAt: string | null;
  }>;
  appointments: Array<{
    id: string;
    title: string;
    startAt: string;
    status: string;
  }>;
  messages: MessageItem[];
  lastMessage: MessageItem | null;
  lastActivityAt: string;
  messageCount: number;
};

type Snippet = {
  id: string;
  name: string;
  slug: string;
  body: string;
};

const STAGE_LABELS: Record<string, { label: string; color: string }> = {
  LEAD: { label: 'Lead', color: 'bg-blue-100 text-blue-700' },
  PROSPECT: { label: 'Prospect', color: 'bg-amber-100 text-amber-700' },
  CUSTOMER: { label: 'Client', color: 'bg-emerald-100 text-emerald-700' },
  CHURNED: { label: 'Perdu', color: 'bg-slate-100 text-slate-700' },
};

export type InitialInboxMessage = {
  id: string;
  to: string;
  subject: string;
  status: string;
  createdAt: Date;
};

export interface InboxClientProps {
  initialMessages?: InitialInboxMessage[];
  currentOrgId?: string;
}

export function InboxClient(props?: InboxClientProps) {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeContactId, setActiveContactId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | 'sms' | 'email' | 'form'>('all');

  // Composer state
  const [sendChannel, setSendChannel] = useState<'SMS' | 'EMAIL'>('SMS');
  const [smsBody, setSmsBody] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [sending, setSending] = useState(false);
  const [resumingAi, setResumingAi] = useState(false);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      const data = await api<{ conversations: ConversationItem[] }>(
        `/api/syncrolum/conversations?channel=${channelFilter}&search=${encodeURIComponent(search)}`,
      );
      setConversations(data.conversations);
      if (!activeContactId && data.conversations.length > 0 && data.conversations[0]) {
        setActiveContactId(data.conversations[0].contact.id);
      }
    } catch (e) {
      console.error('Failed to load conversations', e);
    }
  }, [channelFilter, search, activeContactId]);

  const loadSnippets = useCallback(async () => {
    try {
      const data = await api<{ items: Snippet[] }>('/api/syncrolum/snippets');
      setSnippets(data.items);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadConversations(), loadSnippets()]).finally(() => setLoading(false));
  }, [loadConversations, loadSnippets]);

  const activeConversation = useMemo(() => {
    return conversations.find((c) => c.contact.id === activeContactId) ?? conversations[0] ?? null;
  }, [conversations, activeContactId]);

  // Scroll to bottom when active conversation messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeConversation?.messages]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  }

  async function handleResumeAI(contactId: string) {
    setResumingAi(true);
    try {
      await api(`/api/syncrolum/contacts/${contactId}`, {
        method: 'PATCH',
        body: { aiPausedAt: null },
      });
      setConversations((prev) =>
        prev.map((c) =>
          c.contact.id === contactId ? { ...c, contact: { ...c.contact, aiPausedAt: null } } : c,
        ),
      );
    } catch (e) {
      console.error('Failed to resume AI', e);
    } finally {
      setResumingAi(false);
    }
  }

  function insertSnippet(body: string) {
    if (sendChannel === 'SMS') {
      setSmsBody((prev) => (prev ? `${prev}\n${body}` : body));
    } else {
      setEmailBody((prev) => (prev ? `${prev}\n${body}` : body));
    }
  }

  async function handleSendMessage(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!activeConversation) return;

    setSending(true);
    setSendError(null);
    setSendSuccess(null);

    try {
      if (sendChannel === 'SMS') {
        if (!smsBody.trim()) {
          setSendError('Le message SMS ne peut pas être vide.');
          setSending(false);
          return;
        }

        const res = await api<{ ok: boolean; status: string; logId: string; reason?: string }>(
          '/api/syncrolum/conversations',
          {
            method: 'POST',
            body: {
              contactId: activeConversation.contact.id,
              channel: 'SMS',
              body: smsBody.trim(),
            },
          },
        );

        if (res.ok) {
          setSendSuccess('SMS envoyé avec succès !');
          setSmsBody('');
          await loadConversations();
        } else {
          setSendError(`Échec d'envoi SMS : ${res.reason || 'Erreur opérateur'}`);
        }
      } else {
        if (!emailBody.trim()) {
          setSendError("Le corps de l'email ne peut pas être vide.");
          setSending(false);
          return;
        }

        await api('/api/syncrolum/conversations', {
          method: 'POST',
          body: {
            contactId: activeConversation.contact.id,
            channel: 'EMAIL',
            subject: emailSubject.trim() || 'Message de Syncrolum',
            body: emailBody.trim(),
          },
        });

        setSendSuccess('Email planifié et envoyé avec succès !');
        setEmailSubject('');
        setEmailBody('');
        await loadConversations();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setSendError(err.message || 'Erreur lors de l’envoi');
      } else {
        setSendError('Une erreur inattendue est survenue.');
      }
    } finally {
      setSending(false);
      setTimeout(() => {
        setSendSuccess(null);
        setSendError(null);
      }, 5000);
    }
  }

  const getContactInitials = (contact: ContactData) => {
    const f = contact.firstName?.[0] || '';
    const l = contact.lastName?.[0] || '';
    return (f + l).toUpperCase() || contact.email?.[0]?.toUpperCase() || '?';
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-slate-50">
      {/* ───────────────────────────────────────────────────────────── */}
      {/* VOLET 1 : LISTE DES CONVERSATIONS                             */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className="flex w-80 flex-col border-r border-slate-200 bg-white lg:w-96">
        <div className="border-b border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <MessageSquare className="h-4 w-4" />
              </div>
              <h1 className="text-base font-bold text-slate-900">Conversations</h1>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              title="Rafraîchir les conversations"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Search bar */}
          <div className="relative mt-3">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher par nom, email, tél..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 transition focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Channel Filters */}
          <div className="mt-3 flex gap-1">
            {(
              [
                { id: 'all', label: 'Tous' },
                { id: 'sms', label: 'SMS' },
                { id: 'email', label: 'Email' },
                { id: 'form', label: 'Forms' },
              ] as const
            ).map((ch) => (
              <button
                key={ch.id}
                onClick={() => setChannelFilter(ch.id)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                  channelFilter === ch.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-400">
              <RefreshCw className="h-6 w-6 animate-spin text-brand-600" />
              <p className="mt-2 text-xs">Chargement des conversations...</p>
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <InboxIcon className="h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-medium text-slate-700">Aucune conversation</p>
              <p className="mt-1 text-xs text-slate-500">
                Vos échanges clients (SMS, Email, Formulaires) apparaîtront ici.
              </p>
            </div>
          ) : (
            conversations.map((item) => {
              const active = item.contact.id === activeContactId;
              const contactName =
                item.contact.firstName || item.contact.lastName
                  ? `${item.contact.firstName || ''} ${item.contact.lastName || ''}`.trim()
                  : item.contact.company || item.contact.email || item.contact.phone || 'Contact';

              const last = item.lastMessage;
              const dateStr = last
                ? new Date(last.createdAt).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                  })
                : '';

              return (
                <button
                  key={item.contact.id}
                  onClick={() => setActiveContactId(item.contact.id)}
                  className={`flex w-full items-start gap-3 p-3.5 text-left transition ${
                    active ? 'bg-brand-50/70 border-l-4 border-brand-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-cyan-700 font-semibold text-white text-xs shadow-sm">
                    {getContactInitials(item.contact)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p
                        className={`truncate text-xs font-semibold ${active ? 'text-brand-900' : 'text-slate-900'}`}
                      >
                        {contactName}
                      </p>
                      <span className="shrink-0 text-[10px] text-slate-400">{dateStr}</span>
                    </div>

                    <div className="mt-1 flex items-center gap-1.5">
                      {last?.channel === 'SMS' && (
                        <Phone className="h-3 w-3 text-cyan-600 shrink-0" />
                      )}
                      {last?.channel === 'EMAIL' && (
                        <Mail className="h-3 w-3 text-teal-600 shrink-0" />
                      )}
                      {last?.channel === 'FORM' && (
                        <FileText className="h-3 w-3 text-amber-600 shrink-0" />
                      )}
                      {last?.channel === 'APPOINTMENT' && (
                        <Calendar className="h-3 w-3 text-emerald-600 shrink-0" />
                      )}
                      <p className="truncate text-xs text-slate-500">
                        {last?.body || 'Nouvelle conversation'}
                      </p>
                    </div>

                    {item.contact.company && (
                      <p className="mt-0.5 truncate text-[10px] text-slate-400">
                        {item.contact.company}
                      </p>
                    )}

                    {item.contact.aiPausedAt && (
                      <div className="mt-1 flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                        <AlertCircle className="h-2.5 w-2.5 shrink-0 text-amber-600" />
                        <span className="truncate">Relais humain (IA en pause)</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* VOLET 2 : FIL CHRONOLOGIQUE ET COMPOSITEUR OMNICANAL           */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className="flex flex-1 flex-col overflow-hidden bg-white">
        {activeConversation ? (
          <>
            {/* Thread Header */}
            <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-700 text-xs">
                  {getContactInitials(activeConversation.contact)}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    {activeConversation.contact.firstName || activeConversation.contact.lastName
                      ? `${activeConversation.contact.firstName || ''} ${activeConversation.contact.lastName || ''}`.trim()
                      : activeConversation.contact.email ||
                        activeConversation.contact.phone ||
                        'Contact'}
                  </h2>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    {activeConversation.contact.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3 text-slate-400" />
                        {activeConversation.contact.phone}
                      </span>
                    )}
                    {activeConversation.contact.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3 text-slate-400" />
                        {activeConversation.contact.email}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/app/contacts/${activeConversation.contact.id}`}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <User className="h-3.5 w-3.5 text-slate-500" />
                  Fiche CRM
                  <ExternalLink className="h-3 w-3 text-slate-400" />
                </Link>
              </div>
            </header>

            {/* Banner: AI Handover active */}
            {activeConversation.contact.aiPausedAt && (
              <div className="flex items-center justify-between border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    <strong>Relais humain actif :</strong> L&apos;agent IA a passé la main sur cette
                    conversation
                    {activeConversation.contact.aiPausedAt
                      ? ` (${new Date(activeConversation.contact.aiPausedAt).toLocaleDateString(
                          'fr-FR',
                          {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          },
                        )})`
                      : ''}
                    .
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleResumeAI(activeConversation.contact.id)}
                  disabled={resumingAi}
                  className="inline-flex items-center gap-1.5 rounded bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-50"
                >
                  <Bot className="h-3.5 w-3.5" />
                  {resumingAi ? 'Réactivation...' : "Réactiver l'IA Closer"}
                </button>
              </div>
            )}

            {/* Chronological Messages Timeline */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
              {activeConversation.messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400">
                  <MessageSquare className="h-10 w-10 text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    Aucun message pour le moment
                  </p>
                  <p className="mt-1 text-xs text-slate-500 max-w-sm">
                    Utilisez le compositeur ci-dessous pour envoyer le premier SMS ou Email à ce
                    contact.
                  </p>
                </div>
              ) : (
                activeConversation.messages.map((msg) => {
                  const isOutbound = msg.direction === 'OUTBOUND';
                  const time = new Date(msg.createdAt).toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const date = new Date(msg.createdAt).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                  });

                  if (msg.channel === 'FORM') {
                    return (
                      <div
                        key={msg.id}
                        className="mx-auto my-2 max-w-md rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs shadow-sm"
                      >
                        <div className="flex items-center justify-between text-amber-900 font-semibold">
                          <span className="flex items-center gap-1.5">
                            <FileText className="h-4 w-4 text-amber-600" />
                            {msg.title}
                          </span>
                          <span className="text-[10px] text-amber-700 font-normal">
                            {date} à {time}
                          </span>
                        </div>
                        <div className="mt-2 whitespace-pre-wrap rounded-lg bg-white/80 p-2.5 font-mono text-[11px] text-slate-700 border border-amber-100">
                          {msg.body}
                        </div>
                      </div>
                    );
                  }

                  if (msg.channel === 'APPOINTMENT') {
                    return (
                      <div
                        key={msg.id}
                        className="mx-auto my-2 max-w-md rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs shadow-sm"
                      >
                        <div className="flex items-center justify-between text-emerald-900 font-semibold">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-4 w-4 text-emerald-600" />
                            {msg.title}
                          </span>
                          <span className="text-[10px] text-emerald-700 font-normal">
                            {date} à {time}
                          </span>
                        </div>
                        <p className="mt-1 text-emerald-800">{msg.body}</p>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isOutbound ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-lg rounded-2xl p-4 shadow-sm text-xs ${
                          isOutbound
                            ? 'bg-gradient-to-r from-brand-600 to-cyan-600 text-white rounded-br-none'
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-3 text-[10px] opacity-80">
                          <span className="flex items-center gap-1 font-semibold">
                            {msg.channel === 'SMS' ? (
                              <Phone className="h-2.5 w-2.5" />
                            ) : (
                              <Mail className="h-2.5 w-2.5" />
                            )}
                            {msg.channel} {isOutbound ? '· Sortant' : '· Entrant'}
                          </span>
                          <span>{time}</span>
                        </div>
                        {msg.title && (
                          <p className="mb-1 font-semibold underline decoration-white/30">
                            {msg.title}
                          </p>
                        )}
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.body}</p>
                      </div>

                      <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                        <span>
                          {date} à {time}
                        </span>
                        {isOutbound && (
                          <>
                            <span>·</span>
                            {msg.status === 'SENT' ? (
                              <span className="flex items-center gap-0.5 text-emerald-600">
                                <Check className="h-3 w-3" /> Envoyé
                              </span>
                            ) : msg.status === 'FAILED' ? (
                              <span className="flex items-center gap-0.5 text-red-500">
                                <AlertCircle className="h-3 w-3" /> Échec
                              </span>
                            ) : (
                              <span className="flex items-center gap-0.5 text-amber-500">
                                <Clock className="h-3 w-3" /> En attente
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Omnichannel Composer */}
            <div className="border-t border-slate-200 bg-white p-4">
              {sendSuccess && (
                <div className="mb-3 flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  {sendSuccess}
                </div>
              )}
              {sendError && (
                <div className="mb-3 flex items-center gap-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-800 border border-red-200">
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                  {sendError}
                </div>
              )}

              {/* Channel Selector & Snippets Toolbar */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex rounded-lg border border-slate-200 p-0.5 bg-slate-100">
                  <button
                    type="button"
                    onClick={() => setSendChannel('SMS')}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
                      sendChannel === 'SMS'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Phone className="h-3 w-3 text-cyan-600" />
                    SMS
                  </button>
                  <button
                    type="button"
                    onClick={() => setSendChannel('EMAIL')}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
                      sendChannel === 'EMAIL'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Mail className="h-3 w-3 text-teal-600" />
                    Email
                  </button>
                </div>

                {snippets.length > 0 && (
                  <select
                    onChange={(e) => {
                      const s = snippets.find((x) => x.id === e.target.value);
                      if (s) insertSnippet(s.body);
                      e.target.value = '';
                    }}
                    defaultValue=""
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:border-slate-300 focus:outline-none"
                  >
                    <option value="" disabled>
                      + Insérer un modèle (Snippet)...
                    </option>
                    {snippets.map((sn) => (
                      <option key={sn.id} value={sn.id}>
                        {sn.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Message Inputs */}
              <form onSubmit={handleSendMessage} className="space-y-2">
                {sendChannel === 'EMAIL' && (
                  <input
                    type="text"
                    placeholder="Objet de l'email..."
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:outline-none"
                  />
                )}

                <div className="relative">
                  <textarea
                    rows={3}
                    placeholder={
                      sendChannel === 'SMS'
                        ? `Écrire un SMS à ${activeConversation.contact.phone || 'ce contact'}...`
                        : `Rédiger un email à ${activeConversation.contact.email || 'ce contact'}...`
                    }
                    value={sendChannel === 'SMS' ? smsBody : emailBody}
                    onChange={(e) => {
                      if (sendChannel === 'SMS') setSmsBody(e.target.value);
                      else setEmailBody(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        void handleSendMessage();
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 p-3 pr-20 text-xs text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:outline-none resize-none"
                  />

                  <div className="absolute right-3 bottom-3 flex items-center gap-2">
                    {sendChannel === 'SMS' && (
                      <span className="text-[10px] text-slate-400">
                        {smsBody.length} / 160 ({Math.ceil(smsBody.length / 160) || 1} SMS)
                      </span>
                    )}
                    <button
                      type="submit"
                      disabled={
                        sending || (sendChannel === 'SMS' ? !smsBody.trim() : !emailBody.trim())
                      }
                      className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
                    >
                      <Send className="h-3 w-3" />
                      {sending ? 'Envoi...' : 'Envoyer'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
                  <span>
                    Raccourci : <strong>Ctrl + Entrée</strong> pour expédier
                  </span>
                  <span>
                    Canal actif :{' '}
                    <strong>
                      {sendChannel === 'SMS' ? 'SMS multi-opérateurs' : 'Email (Resend/SMTP)'}
                    </strong>
                  </span>
                </div>
              </form>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-slate-400">
            <InboxIcon className="h-12 w-12 text-slate-300" />
            <p className="mt-3 text-base font-semibold text-slate-700">
              Sélectionnez une conversation
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Choisissez un contact à gauche pour afficher son historique et lui répondre.
            </p>
          </div>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* VOLET 3 : FICHE CONTEXTUELLE CRM GHL                           */}
      {/* ───────────────────────────────────────────────────────────── */}
      {activeConversation && (
        <aside className="hidden w-80 flex-col overflow-y-auto border-l border-slate-200 bg-white p-5 xl:flex">
          {/* Contact Profile Header */}
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-cyan-700 text-lg font-bold text-white shadow-md">
              {getContactInitials(activeConversation.contact)}
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-900">
              {activeConversation.contact.firstName || activeConversation.contact.lastName
                ? `${activeConversation.contact.firstName || ''} ${activeConversation.contact.lastName || ''}`.trim()
                : activeConversation.contact.company || 'Contact'}
            </h3>
            {activeConversation.contact.jobTitle && (
              <p className="text-xs text-slate-500">{activeConversation.contact.jobTitle}</p>
            )}
            <div className="mt-2">
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                  STAGE_LABELS[activeConversation.contact.stage]?.color ||
                  'bg-slate-100 text-slate-700'
                }`}
              >
                {STAGE_LABELS[activeConversation.contact.stage]?.label ||
                  activeConversation.contact.stage}
              </span>
            </div>
          </div>

          {/* Quick Details */}
          <div className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Mail className="h-3.5 w-3.5" /> Email
              </span>
              <span className="font-medium text-slate-800 truncate max-w-[150px]">
                {activeConversation.contact.email || '—'}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Phone className="h-3.5 w-3.5" /> Téléphone
              </span>
              <span className="font-medium text-slate-800">
                {activeConversation.contact.phone || '—'}
              </span>
            </div>

            <div className="flex items-center justify-between text-slate-600">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Building className="h-3.5 w-3.5" /> Entreprise
              </span>
              <span className="font-medium text-slate-800 truncate max-w-[150px]">
                {activeConversation.contact.company || '—'}
              </span>
            </div>
          </div>

          {/* Tags */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Tag className="h-3.5 w-3.5 text-slate-400" />
              Tags
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {activeConversation.contact.tags.length === 0 ? (
                <p className="text-[11px] text-slate-400">Aucun tag</p>
              ) : (
                activeConversation.contact.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                  >
                    {t}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Deals Pipeline */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                Opportunités ({activeConversation.deals.length})
              </span>
            </div>
            <div className="mt-2 space-y-2">
              {activeConversation.deals.length === 0 ? (
                <p className="text-[11px] text-slate-400">Aucun deal en cours</p>
              ) : (
                activeConversation.deals.map((d) => (
                  <div key={d.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                    <p className="font-semibold text-slate-800 text-xs">{d.title}</p>
                    <div className="mt-1 flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-900">
                        {d.valueCents
                          ? `${(d.valueCents / 100).toLocaleString('fr-FR')} ${d.currency}`
                          : '—'}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[9px] font-semibold text-white"
                        style={{ backgroundColor: d.stageColor }}
                      >
                        {d.stageName}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Upcoming Appointments */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Rendez-vous
            </div>
            <div className="mt-2 space-y-1.5">
              {activeConversation.appointments.length === 0 ? (
                <p className="text-[11px] text-slate-400">Aucun rendez-vous prévu</p>
              ) : (
                activeConversation.appointments.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-lg bg-emerald-50/60 p-2 text-xs border border-emerald-100"
                  >
                    <p className="font-medium text-emerald-900">{a.title}</p>
                    <p className="text-[10px] text-emerald-700">
                      {new Date(a.startAt).toLocaleString('fr-FR')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Notes */}
          {activeConversation.contact.notes && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-700">Notes internes</p>
              <p className="mt-1 rounded-lg bg-amber-50/70 p-2 text-[11px] text-slate-700 border border-amber-100 whitespace-pre-wrap">
                {activeConversation.contact.notes}
              </p>
            </div>
          )}

          {/* Button to open full CRM contact page */}
          <div className="mt-auto pt-6">
            <Link
              href={`/app/contacts/${activeConversation.contact.id}`}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              Ouvrir la fiche contact
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      )}
    </div>
  );
}
