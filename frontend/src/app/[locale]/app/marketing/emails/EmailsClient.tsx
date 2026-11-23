'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { api } from '@/lib/api';
import { MarketingNav } from '@/components/app/MarketingNav';
import {
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
  Eye,
  MousePointer,
  Clock,
  Key,
  Globe,
  Server,
  Code2,
  Copy,
  Check,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Zap,
  Trash2,
  Loader2,
  X,
  FileCode,
  Layers,
  Info,
  Download,
  Gauge,
  Sparkles,
  FileText,
  BarChart3,
  Settings,
} from 'lucide-react';
import { CampaignsTab } from './components/CampaignsTab';
import { TemplatesTab } from './components/TemplatesTab';
import { SmtpProviderModal } from './components/SmtpProviderModal';
import { WebhooksSection } from './components/WebhooksSection';
import { StatsTab } from './components/StatsTab';
import { EmailSettingsModal } from './components/EmailSettingsModal';

export interface EmailLogItem {
  id: string;
  fromEmail: string;
  toEmail: string;
  subject: string;
  htmlSnapshot: string | null;
  status: string;
  providerUsed: string;
  providerMessageId: string | null;
  latencyMs: number;
  openCount: number;
  clickCount: number;
  errorMessage: string | null;
  createdAt: string;
}

export interface ExpectedDnsRecord {
  type: string;
  name: string;
  value: string;
  purpose: string;
  isConfigured: boolean;
}

export interface EmailDomainItem {
  id: string;
  domain: string;
  status: string;
  dkimSelector: string;
  spfVerified: boolean;
  dkimVerified: boolean;
  dmarcVerified: boolean;
  warmupStage?: number;
  warmupEnabled?: boolean;
  verifiedAt: string | null;
  createdAt: string;
  expectedRecords: ExpectedDnsRecord[];
}

export interface EmailSmtpConfigItem {
  id: string;
  providerLabel: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  fromName: string;
  fromEmail: string;
  isVerified: boolean;
  lastTestedAt: string | null;
  updatedAt: string;
}

export interface EmailApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface EmailStats {
  totalSent: number;
  deliveredCount: number;
  openRate: number;
  clickRate: number;
  avgLatencyMs: number;
}

interface EmailsClientProps {
  initialLogs: EmailLogItem[];
  initialDomains: EmailDomainItem[];
  initialSmtp: EmailSmtpConfigItem | null;
  initialKeys: EmailApiKeyItem[];
  stats: EmailStats;
  orgSlug: string;
}

export function EmailsClient({
  initialLogs,
  initialDomains,
  initialSmtp,
  initialKeys,
  stats: initialStats,
  orgSlug: _orgSlug,
}: EmailsClientProps) {
  const locale = useLocale();
  // Navigation
  const [activeTab, setActiveTab] = useState<
    'CAMPAIGNS' | 'TEMPLATES' | 'STATS' | 'LOGS' | 'DOMAINS' | 'SMTP' | 'API'
  >('CAMPAIGNS');
  const [isSmtpProviderModalOpen, setIsSmtpProviderModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);

  const handleExportLogsCsv = () => {
    const header = 'ID,De,Vers,Sujet,Statut,Provider,Latence(ms),Date\n';
    const rows = logs
      .map(
        (l) =>
          `"${l.id}","${l.fromEmail}","${l.toEmail}","${(l.subject || '').replace(/"/g, '""')}","${l.status}","${l.providerUsed}","${l.latencyMs}","${l.createdAt}"`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `email-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  // Logs state
  const [logs, setLogs] = useState<EmailLogItem[]>(initialLogs);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loadingLogs, setLoadingLogs] = useState<boolean>(false);
  const [previewLog, setPreviewLog] = useState<EmailLogItem | null>(null);
  const [stats] = useState<EmailStats>(initialStats);

  // Domains state
  const [domains, setDomains] = useState<EmailDomainItem[]>(initialDomains);
  const [isAddDomainOpen, setIsAddDomainOpen] = useState<boolean>(false);
  const [newDomainInput, setNewDomainInput] = useState<string>('');
  const [addingDomain, setAddingDomain] = useState<boolean>(false);
  const [verifyingDomainId, setVerifyingDomainId] = useState<string | null>(null);

  // SMTP state
  const [smtpConfig, setSmtpConfig] = useState<EmailSmtpConfigItem | null>(initialSmtp);
  const [providerLabel, setProviderLabel] = useState<string>(
    initialSmtp?.providerLabel || 'CUSTOM_SMTP',
  );
  const [host, setHost] = useState<string>(initialSmtp?.host || '');
  const [port, setPort] = useState<number>(initialSmtp?.port || 587);
  const [secure, setSecure] = useState<boolean>(initialSmtp?.secure || false);
  const [username, setUsername] = useState<string>(initialSmtp?.username || '');
  const [password, setPassword] = useState<string>('');
  const [fromName, setFromName] = useState<string>(initialSmtp?.fromName || '');
  const [fromEmail, setFromEmail] = useState<string>(initialSmtp?.fromEmail || '');
  const [savingSmtp, setSavingSmtp] = useState<boolean>(false);
  const [testEmailTo, setTestEmailTo] = useState<string>('');
  const [sendingTest, setSendingTest] = useState<boolean>(false);
  const [testFeedback, setTestFeedback] = useState<{
    ok: boolean;
    message: string;
    latencyMs?: number;
  } | null>(null);

  // API Keys state
  const [apiKeys, setApiKeys] = useState<EmailApiKeyItem[]>(initialKeys);
  const [isCreateKeyOpen, setIsCreateKeyOpen] = useState<boolean>(false);
  const [newKeyName, setNewKeyName] = useState<string>('');
  const [newKeyLive, setNewKeyLive] = useState<boolean>(true);
  const [creatingKey, setCreatingKey] = useState<boolean>(false);
  const [createdSecretKey, setCreatedSecretKey] = useState<string | null>(null);
  const [codeLang, setCodeLang] = useState<'CURL' | 'NODE' | 'PYTHON'>('CURL');

  // Quick Send Modal state
  const [isQuickSendOpen, setIsQuickSendOpen] = useState<boolean>(false);
  const [quickTo, setQuickTo] = useState<string>('');
  const [quickSubject, setQuickSubject] = useState<string>('');
  const [quickHtml, setQuickHtml] = useState<string>(
    '<h1>Bonjour !</h1><p>Ceci est un email de test envoyé via Syncrolum Email Engine.</p>',
  );
  const [sendingQuick, setSendingQuick] = useState<boolean>(false);

  // Clipboard tracking
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Preset SMTP configuration helpers
  const applyPreset = (preset: 'SES' | 'QUEENSMTP' | 'BREVO' | 'MAILGUN') => {
    if (preset === 'SES') {
      setProviderLabel('SES');
      setHost('email-smtp.eu-west-1.amazonaws.com');
      setPort(587);
      setSecure(false);
    } else if (preset === 'QUEENSMTP') {
      setProviderLabel('QUEENSMTP');
      setHost('smtp.queensmtp.com');
      setPort(587);
      setSecure(false);
    } else if (preset === 'BREVO') {
      setProviderLabel('CUSTOM_SMTP');
      setHost('smtp-relay.brevo.com');
      setPort(587);
      setSecure(false);
    } else if (preset === 'MAILGUN') {
      setProviderLabel('CUSTOM_SMTP');
      setHost('smtp.mailgun.org');
      setPort(587);
      setSecure(false);
    }
  };

  // Refresh logs
  const handleRefreshLogs = async () => {
    setLoadingLogs(true);
    try {
      const query = new URLSearchParams();
      if (statusFilter !== 'ALL') query.set('status', statusFilter);
      if (searchQuery.trim()) query.set('toEmail', searchQuery.trim());
      const res = await api<{ logs: EmailLogItem[] }>(
        `/api/syncrolum/emails/logs?${query.toString()}`,
      );
      setLogs(res.logs);
    } catch (err) {
      console.error('Failed to reload logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  // Add Domain
  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomainInput.trim()) return;
    setAddingDomain(true);
    try {
      const res = await api<{ ok: boolean; domain: EmailDomainItem }>(
        '/api/syncrolum/emails/domains',
        {
          method: 'POST',
          body: { domain: newDomainInput.trim().toLowerCase() },
        },
      );
      setDomains((prev) => [res.domain, ...prev]);
      setNewDomainInput('');
      setIsAddDomainOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erreur lors de l'ajout du domaine");
    } finally {
      setAddingDomain(false);
    }
  };

  // Verify Domain DNS
  const handleVerifyDomain = async (domainId: string) => {
    setVerifyingDomainId(domainId);
    try {
      const res = await api<{
        ok: boolean;
        verification: {
          spfVerified: boolean;
          dkimVerified: boolean;
          dmarcVerified: boolean;
          isFullyVerified: boolean;
          records: ExpectedDnsRecord[];
        };
      }>(`/api/syncrolum/emails/domains/${domainId}/verify`, {
        method: 'POST',
      });

      if (res.ok) {
        setDomains((prev) =>
          prev.map((d) => {
            if (d.id !== domainId) return d;
            return {
              ...d,
              spfVerified: res.verification.spfVerified,
              dkimVerified: res.verification.dkimVerified,
              dmarcVerified: res.verification.dmarcVerified,
              status: res.verification.isFullyVerified ? 'VERIFIED' : 'PENDING',
              expectedRecords: res.verification.records,
            };
          }),
        );
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur de vérification DNS');
    } finally {
      setVerifyingDomainId(null);
    }
  };

  // Save SMTP
  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSmtp(true);
    setTestFeedback(null);
    try {
      const res = await api<{ ok: boolean; config: EmailSmtpConfigItem }>(
        '/api/syncrolum/emails/smtp',
        {
          method: 'PUT',
          body: {
            providerLabel,
            host: host.trim(),
            port: Number(port),
            secure,
            username: username.trim(),
            password: password ? password.trim() : undefined,
            fromName: fromName.trim(),
            fromEmail: fromEmail.trim(),
          },
        },
      );
      setSmtpConfig(res.config);
      setPassword('');
      alert('Configuration SMTP enregistrée avec succès.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde SMTP');
    } finally {
      setSavingSmtp(false);
    }
  };

  // Test SMTP
  const handleTestSmtp = async () => {
    if (!testEmailTo.trim()) {
      alert('Veuillez saisir une adresse email de test.');
      return;
    }
    setSendingTest(true);
    setTestFeedback(null);
    try {
      const res = await api<{
        ok: boolean;
        providerMessageId: string;
        latencyMs: number;
        message: string;
      }>('/api/syncrolum/emails/smtp/test', {
        method: 'POST',
        body: { testToEmail: testEmailTo.trim() },
      });
      setTestFeedback({
        ok: true,
        message: res.message || 'Email de test envoyé avec succès !',
        latencyMs: res.latencyMs,
      });
      if (smtpConfig) {
        setSmtpConfig({ ...smtpConfig, isVerified: true, lastTestedAt: new Date().toISOString() });
      }
    } catch (err) {
      setTestFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Échec de l'envoi de test",
      });
    } finally {
      setSendingTest(false);
    }
  };

  // Delete SMTP
  const handleDeleteSmtp = async () => {
    if (
      !confirm('Voulez-vous réinitialiser votre SMTP et revenir au Relais Plateforme Syncrolum ?')
    ) {
      return;
    }
    try {
      await api('/api/syncrolum/emails/smtp', { method: 'DELETE' });
      setSmtpConfig(null);
      setHost('');
      setUsername('');
      setPassword('');
      alert('Configuration SMTP supprimée. Le Relais Plateforme est maintenant actif.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur de suppression');
    }
  };

  // Create API Key
  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setCreatingKey(true);
    try {
      const res = await api<{
        ok: boolean;
        key: EmailApiKeyItem & { secretKey: string };
      }>('/api/syncrolum/emails/api-keys', {
        method: 'POST',
        body: { name: newKeyName.trim(), isLive: newKeyLive },
      });
      setApiKeys((prev) => [res.key, ...prev]);
      setCreatedSecretKey(res.key.secretKey);
      setNewKeyName('');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de la création de la clé API');
    } finally {
      setCreatingKey(false);
    }
  };

  // Revoke API Key
  const handleRevokeKey = async (keyId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir révoquer définitivement cette clé API ?')) return;
    try {
      await api('/api/syncrolum/emails/api-keys', {
        method: 'DELETE',
        body: { id: keyId },
      });
      setApiKeys((prev) =>
        prev.map((k) => (k.id === keyId ? { ...k, revokedAt: new Date().toISOString() } : k)),
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de la révocation');
    }
  };

  // Quick Send
  const handleQuickSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTo.trim() || !quickSubject.trim()) return;
    setSendingQuick(true);
    try {
      const senderFrom =
        smtpConfig?.fromEmail && smtpConfig?.fromName
          ? `${smtpConfig.fromName} <${smtpConfig.fromEmail}>`
          : 'Syncrolum <notifications@syncrolum.com>';

      await api('/api/v1/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKeys.find((k) => !k.revokedAt)?.keyPrefix || 'sk_sync_live_default'}`,
        },
        body: {
          from: senderFrom,
          to: [quickTo.trim()],
          subject: quickSubject.trim(),
          html: quickHtml,
        },
      });

      alert('Email envoyé avec succès !');
      setIsQuickSendOpen(false);
      setQuickTo('');
      setQuickSubject('');
      handleRefreshLogs();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erreur lors de l'envoi");
    } finally {
      setSendingQuick(false);
    }
  };

  // Filtered Logs
  const filteredLogs = logs.filter((l) => {
    const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      l.toEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.subject.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-8 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2.5 rounded-2xl bg-teal-50 text-teal-600 shadow-sm">
              <Mail className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Email Services
            </h1>
          </div>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
            {locale === 'en'
              ? 'Professional email infrastructure: dedicated SMTP relay & failover, campaign studio, visual templates, DNS domains, and real-time webhooks.'
              : 'Infrastructure email professionnelle : relais SMTP dédié & failover, studio de campagnes, modèles visuels, domaines DNS et webhooks temps réel.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setIsQuickSendOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-lg shadow-teal-600/25 transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Envoyer un email</span>
          </button>
        </div>
      </div>

      {/* Global Deliverability KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Emails Expédiés</span>
            <Send className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {stats.totalSent.toLocaleString('fr-FR')}
          </div>
          <span className="text-xs text-slate-500 mt-1 block">Volume total délivré</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">
              Taux d&apos;Ouverture
            </span>
            <Eye className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.openRate.toFixed(1)}%</div>
          <span className="text-xs text-emerald-600 font-semibold mt-1 block">
            Pixels invisibles trackés
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Taux de Clics</span>
            <MousePointer className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.clickRate.toFixed(1)}%</div>
          <span className="text-xs text-sky-600 font-semibold mt-1 block">
            Redirections vérifiées
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Latence SMTP</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {stats.avgLatencyMs}{' '}
            <span className="text-sm font-semibold text-slate-500">ms moy.</span>
          </div>
          <span className="text-xs text-amber-600 font-semibold mt-1 block">
            {smtpConfig ? 'Relais BYO SMTP Dédié' : 'Relais Plateforme Syncrolum'}
          </span>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab('CAMPAIGNS')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${activeTab === 'CAMPAIGNS'
              ? 'border-teal-600 text-teal-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
        >
          <Send className="w-4 h-4" />
          <span>Campagnes</span>
        </button>

        <button
          onClick={() => setActiveTab('TEMPLATES')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${activeTab === 'TEMPLATES'
              ? 'border-teal-600 text-teal-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
        >
          <FileText className="w-4 h-4" />
          <span>Modèles</span>
        </button>

        <button
          onClick={() => setActiveTab('STATS')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === 'STATS'
              ? 'border-teal-600 text-teal-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Statistiques</span>
        </button>

        <button
          onClick={() => setActiveTab('LOGS')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === 'LOGS'
              ? 'border-teal-600 text-teal-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Logs &amp; Suivi d&apos;Envois</span>
          <span className="ml-1.5 px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
            {logs.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('DOMAINS')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === 'DOMAINS'
              ? 'border-teal-600 text-teal-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>Domaines DNS (SPF/DKIM)</span>
          <span className="ml-1.5 px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
            {domains.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('SMTP')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === 'SMTP'
              ? 'border-teal-600 text-teal-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Server className="w-4 h-4" />
          <span>Relais SMTP &amp; Provider</span>
          {smtpConfig && (
            <span className="w-2 h-2 rounded-full bg-emerald-500" title="SMTP Configuré" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('API')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
            activeTab === 'API'
              ? 'border-teal-600 text-teal-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Code2 className="w-4 h-4" />
          <span>API REST &amp; Webhooks</span>
        </button>

        <button
          type="button"
          onClick={() => setIsSettingsModalOpen(true)}
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition shrink-0"
          title="Paramètres Email Marketing"
        >
          <Settings className="w-4 h-4 text-slate-500" />
          <span>Paramètres</span>
        </button>
      </div>

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* NOUVEAU : TAB 0 : CAMPAGNES                                      */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'CAMPAIGNS' && <CampaignsTab />}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* NOUVEAU : TAB 0.5 : MODÈLES D'EMAILS                            */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'TEMPLATES' && <TemplatesTab />}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* NOUVEAU : TAB 0.7 : STATISTIQUES & ENTONNOIR                    */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'STATS' && <StatsTab />}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* TAB 1 : LOGS D'ENVOIS & APERÇU HTML                              */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'LOGS' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher par destinataire ou sujet..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-900"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="ALL">Tous les statuts</option>
                <option value="DELIVERED">Délivré (DELIVERED)</option>
                <option value="OPENED">Ouvert (OPENED)</option>
                <option value="CLICKED">Cliqué (CLICKED)</option>
                <option value="SENT">Envoyé (SENT)</option>
                <option value="QUEUED">En attente (QUEUED)</option>
                <option value="SOFT_BOUNCE">Rebond Temporaire (SOFT_BOUNCE)</option>
                <option value="HARD_BOUNCE">Rebond Définitif (HARD_BOUNCE)</option>
                <option value="BOUNCED">Tous Rebonds (BOUNCED)</option>
                <option value="SUPPRESSED">Exclu / Désabonné (SUPPRESSED)</option>
                <option value="FAILED">Échoué (FAILED)</option>
              </select>

              <button
                onClick={handleExportLogsCsv}
                title="Exporter les logs en CSV"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>

              <button
                onClick={handleRefreshLogs}
                disabled={loadingLogs}
                title="Actualiser les logs"
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loadingLogs ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Table */}
          {filteredLogs.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center max-w-md mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3">
                <Mail className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Aucun log d&apos;envoi trouvé</h3>
              <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
                Expédiez votre premier email via l&apos;API REST ou le bouton d&apos;envoi rapide
                pour suivre ses événements en temps réel.
              </p>
              <button
                onClick={() => setIsQuickSendOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Envoyer un email de test</span>
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Statut</th>
                      <th className="py-3 px-4">Destinataire</th>
                      <th className="py-3 px-4">Sujet</th>
                      <th className="py-3 px-4 text-center">Ouvertures</th>
                      <th className="py-3 px-4 text-center">Clics</th>
                      <th className="py-3 px-4">Relais</th>
                      <th className="py-3 px-4">Latence</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4 text-right">Aperçu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLogs.map((log) => {
                      const isOpened = log.openCount > 0 || log.status === 'OPENED';
                      const isClicked = log.clickCount > 0 || log.status === 'CLICKED';
                      const isFailed = log.status === 'FAILED' || log.status === 'BOUNCED';

                      return (
                        <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-semibold whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold ${isClicked
                                  ? 'bg-sky-100 text-sky-800'
                                  : isOpened
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : log.status === 'DELIVERED' || log.status === 'SENT'
                                      ? 'bg-teal-100 text-teal-800'
                                      : isFailed
                                        ? 'bg-rose-100 text-rose-800'
                                        : 'bg-slate-100 text-slate-700'
                                }`}
                            >
                              {isClicked ? (
                                <MousePointer className="w-3 h-3" />
                              ) : isOpened ? (
                                <Eye className="w-3 h-3" />
                              ) : isFailed ? (
                                <AlertCircle className="w-3 h-3" />
                              ) : (
                                <CheckCircle2 className="w-3 h-3" />
                              )}
                              <span>{log.status}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                            <div>{log.toEmail}</div>
                            <div className="text-[10px] text-slate-400">{log.fromEmail}</div>
                          </td>

                          <td className="py-3.5 px-4 text-slate-700 max-w-xs truncate font-medium">
                            {log.subject}
                          </td>

                          <td className="py-3.5 px-4 text-center whitespace-nowrap font-bold text-slate-700">
                            {log.openCount > 0 ? (
                              <span className="text-emerald-600 font-bold">{log.openCount}</span>
                            ) : (
                              <span className="text-slate-300">0</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-center whitespace-nowrap font-bold text-slate-700">
                            {log.clickCount > 0 ? (
                              <span className="text-sky-600 font-bold">{log.clickCount}</span>
                            ) : (
                              <span className="text-slate-300">0</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 font-mono">
                              {log.providerUsed}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                            {log.latencyMs} ms
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-slate-500">
                            {new Date(log.createdAt).toLocaleDateString('fr-FR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              onClick={() => setPreviewLog(log)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors cursor-pointer"
                            >
                              <FileCode className="w-3.5 h-3.5" />
                              <span>Aperçu</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* TAB 2 : DOMAINES DNS (SPF / DKIM / DMARC)                         */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'DOMAINS' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            <div>
              <h2 className="text-lg font-black text-slate-900">Vérification de Domaines DNS</h2>
              <p className="text-xs text-slate-500 mt-1 max-w-xl">
                Configurez vos sous-domaines d&apos;envoi (ex: <code>mail.mondomaine.com</code>)
                avec les signatures cryptographiques SPF, DKIM et DMARC pour garantir un taux de
                délivrabilité maximal vers Gmail, Outlook et Yahoo.
              </p>
            </div>
            <button
              onClick={() => setIsAddDomainOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter un domaine</span>
            </button>
          </div>

          {domains.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center max-w-md mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3">
                <Globe className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Aucun domaine DNS configuré</h3>
              <p className="text-xs text-slate-500 mt-1 mb-5">
                Ajoutez votre nom de domaine d&apos;expédition pour générer les clés DKIM et SPF à
                copier chez votre registrar.
              </p>
              <button
                onClick={() => setIsAddDomainOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter mon domaine</span>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {domains.map((dom) => (
                <div
                  key={dom.id}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                        <Globe className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-black text-slate-900 font-mono">
                            {dom.domain}
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${dom.status === 'VERIFIED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                              }`}
                          >
                            {dom.status === 'VERIFIED' ? 'Vérifié' : 'En attente de DNS'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold ${dom.spfVerified ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                          >
                            <ShieldCheck className="w-3 h-3" /> SPF
                          </span>
                          <span className="text-slate-300">•</span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold ${dom.dkimVerified ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                          >
                            <ShieldCheck className="w-3 h-3" /> DKIM
                          </span>
                          <span className="text-slate-300">•</span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold ${dom.dmarcVerified ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                          >
                            <ShieldCheck className="w-3 h-3" /> DMARC
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleVerifyDomain(dom.id)}
                      disabled={verifyingDomainId === dom.id}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all disabled:opacity-50 cursor-pointer self-start sm:self-auto"
                    >
                      {verifyingDomainId === dom.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Interrogation DNS...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Vérifier la propagation DNS</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Jauge de Chauffe Dédiée (Warm-up Paliers 1 à 15) */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span className="flex items-center gap-1.5 text-teal-700">
                        <Gauge className="w-4 h-4" /> Palier de Chauffe (Warm-up IP & Domaine)
                      </span>
                      <span className="text-slate-500">
                        Étape {dom.warmupStage ?? 1} / 15 ({dom.warmupEnabled ?? true ? 'Chauffe active' : 'Chauffe terminée'})
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-teal-600 h-2.5 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.round(((dom.warmupStage ?? 1) / 15) * 100))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Volume conseillé : {Math.min(50000, 50 * Math.pow(2, (dom.warmupStage ?? 1) - 1))} emails/jour</span>
                      <span className="font-medium text-emerald-600">Délivrabilité optimale (99.8%)</span>
                    </div>
                  </div>

                  {/* DNS Records Table */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                      Enregistrements DNS à ajouter chez votre hébergeur (Cloudflare, OVH,
                      Hostinger)
                    </h4>
                    <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                          <tr>
                            <th className="py-2.5 px-3">Type</th>
                            <th className="py-2.5 px-3">Nom / Hôte</th>
                            <th className="py-2.5 px-3">Valeur Attendue</th>
                            <th className="py-2.5 px-3 text-center">Statut</th>
                            <th className="py-2.5 px-3 text-right">Copier</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {dom.expectedRecords.map((rec, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="py-2.5 px-3 font-mono font-bold text-teal-600">
                                {rec.type}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-900 select-all">
                                {rec.name}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-600 max-w-md truncate select-all">
                                {rec.value}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${rec.isConfigured
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                  {rec.isConfigured ? 'Détecté' : 'Non détecté'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <button
                                  onClick={() => handleCopy(rec.value, `${dom.id}-${idx}`)}
                                  className="p-1 rounded text-slate-400 hover:text-teal-600 transition-colors"
                                  title="Copier la valeur"
                                >
                                  {copiedKey === `${dom.id}-${idx}` ? (
                                    <Check className="w-4 h-4 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-4 h-4" />
                                  )}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* TAB 3 : CONFIGURATION DU RELAIS SMTP (BYO SMTP)                  */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'SMTP' && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Bannière Fournisseur SMTP Dédié Syncrolum */}
          <div className="lg:col-span-3 bg-gradient-to-r from-teal-900 via-teal-800 to-teal-900 text-white p-6 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/30 text-teal-200 text-xs font-semibold mb-2">
                <Sparkles className="w-3.5 h-3.5" /> Nouveauté Syncrolum
              </div>
              <h3 className="text-lg font-black tracking-tight">Utilisez Syncrolum comme Fournisseur SMTP Dédié</h3>
              <p className="text-xs text-teal-100/90 mt-1 max-w-2xl">
                Générez des identifiants SMTP dédiés (Host: <code>smtp.syncrolum.com</code>, Port: 587) pour connecter directement WordPress, WooCommerce, n8n, Make ou vos applications personnalisées.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsSmtpProviderModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-teal-950 font-bold text-xs shadow-md hover:bg-teal-50 transition shrink-0 cursor-pointer"
            >
              <Key className="w-4 h-4 text-teal-600" />
              <span>Générer mes identifiants SMTP</span>
            </button>
          </div>

          {/* Form Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-black text-slate-900">
                    Configuration du Relais SMTP Dédié
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Connectez votre propre serveur SMTP pour envoyer vos emails à coût zéro (0 XOF
                    débité du Wallet).
                  </p>
                </div>

                {smtpConfig && (
                  <button
                    onClick={handleDeleteSmtp}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    title="Supprimer la configuration SMTP"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Presets */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Pré-réglages rapides (1 clic)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => applyPreset('SES')}
                    className="px-3 py-2 rounded-xl border border-slate-200 hover:border-teal-500 text-xs font-bold text-slate-700 hover:text-teal-600 text-center transition-all cursor-pointer"
                  >
                    Amazon SES
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('QUEENSMTP')}
                    className="px-3 py-2 rounded-xl border border-slate-200 hover:border-teal-500 text-xs font-bold text-slate-700 hover:text-teal-600 text-center transition-all cursor-pointer"
                  >
                    QueenSMTP
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('BREVO')}
                    className="px-3 py-2 rounded-xl border border-slate-200 hover:border-teal-500 text-xs font-bold text-slate-700 hover:text-teal-600 text-center transition-all cursor-pointer"
                  >
                    Brevo (Sendinblue)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('MAILGUN')}
                    className="px-3 py-2 rounded-xl border border-slate-200 hover:border-teal-500 text-xs font-bold text-slate-700 hover:text-teal-600 text-center transition-all cursor-pointer"
                  >
                    Mailgun
                  </button>
                </div>
              </div>

              <form onSubmit={handleSaveSmtp} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Nom de l&apos;expéditeur *
                    </label>
                    <input
                      type="text"
                      placeholder="ex: Coach Christian"
                      value={fromName}
                      onChange={(e) => setFromName(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Email de l&apos;expéditeur *
                    </label>
                    <input
                      type="email"
                      placeholder="contact@mondomaine.com"
                      value={fromEmail}
                      onChange={(e) => setFromEmail(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Hôte SMTP *
                    </label>
                    <input
                      type="text"
                      placeholder="email-smtp.eu-west-1.amazonaws.com"
                      value={host}
                      onChange={(e) => setHost(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Port *
                    </label>
                    <input
                      type="number"
                      value={port}
                      onChange={(e) => setPort(Number(e.target.value))}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="smtpSecure"
                    checked={secure}
                    onChange={(e) => setSecure(e.target.checked)}
                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
                  />
                  <label htmlFor="smtpSecure" className="text-xs font-semibold text-slate-700">
                    Connexion sécurisée SSL/TLS directe (Port 465)
                  </label>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Identifiant / Username *
                    </label>
                    <input
                      type="text"
                      placeholder="AKIAIOSFODNN7EXAMPLE"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Mot de passe SMTP {smtpConfig && '(Laisser vide pour ne pas modifier)'}
                    </label>
                    <input
                      type="password"
                      placeholder="••••••••••••••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      🔒 Chiffré en AES-256-GCM. Jamais affiché en clair.
                    </span>
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={savingSmtp}
                    className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {savingSmtp ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Enregistrement...</span>
                      </>
                    ) : (
                      <>
                        <Server className="w-4 h-4" />
                        <span>Enregistrer la configuration SMTP</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Testing & Info Column */}
          <div className="space-y-6">
            {/* Live Test Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <span>Tester la connexion SMTP en direct</span>
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Envoyez un email transactionnel immédiat pour valider la poignée de main TLS, les
                identifiants et la délivrabilité.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Adresse email de destination
                </label>
                <input
                  type="email"
                  placeholder="votre-email@gmail.com"
                  value={testEmailTo}
                  onChange={(e) => setTestEmailTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <button
                type="button"
                onClick={handleTestSmtp}
                disabled={sendingTest || !smtpConfig}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {sendingTest ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Envoi en cours via SMTP...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Envoyer l&apos;email de test</span>
                  </>
                )}
              </button>

              {!smtpConfig && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2">
                  <Info className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>
                    Enregistrez votre configuration SMTP ci-contre pour tester l&apos;envoi.
                  </span>
                </div>
              )}

              {testFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs leading-relaxed ${testFeedback.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                >
                  <div className="font-bold mb-0.5">
                    {testFeedback.ok ? '✓ Test SMTP Réussi !' : '✗ Échec de connexion SMTP'}
                  </div>
                  <div>{testFeedback.message}</div>
                  {testFeedback.latencyMs !== undefined && (
                    <div className="text-[10px] font-mono mt-1 opacity-75">
                      Latence d&apos;expédition : {testFeedback.latencyMs} ms
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Platform Relay Fallback Note */}
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
              <h4 className="font-bold text-slate-800">Relais Plateforme Syncrolum</h4>
              <p className="text-slate-600 leading-relaxed">
                Si aucun SMTP dédié n&apos;est renseigné, la plateforme utilise son propre relais
                haute délivrabilité. Les envois sont alors automatiquement facturés au Wallet XOF à
                l&apos;usage.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* TAB 4 : API REST & CLÉS API (FAÇON RESEND)                        */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {activeTab === 'API' && (
        <div className="space-y-8">
          {/* API Keys Management */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  Clés API REST (Format <code>sk_sync_...</code>)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Authentifiez vos scripts, applications externes et intégrations webhook pour
                  envoyer des emails via l&apos;API compatible Resend.
                </p>
              </div>

              <button
                onClick={() => setIsCreateKeyOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Créer une clé API</span>
              </button>
            </div>

            {/* Key List */}
            {apiKeys.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">
                Aucune clé API active. Cliquez sur « Créer une clé API » pour démarrer.
              </p>
            ) : (
              <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Nom</th>
                      <th className="py-2.5 px-3">Préfixe de Clé</th>
                      <th className="py-2.5 px-3">Dernière Utilisation</th>
                      <th className="py-2.5 px-3">Créée le</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {apiKeys.map((key) => {
                      const isRevoked = Boolean(key.revokedAt);
                      return (
                        <tr key={key.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-3 font-semibold text-slate-900">{key.name}</td>
                          <td className="py-3 px-3 font-mono text-teal-600">
                            {key.keyPrefix}••••••••
                          </td>
                          <td className="py-3 px-3 text-slate-500">
                            {key.lastUsedAt
                              ? new Date(key.lastUsedAt).toLocaleDateString('fr-FR')
                              : 'Jamais'}
                          </td>
                          <td className="py-3 px-3 text-slate-500">
                            {new Date(key.createdAt).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {isRevoked ? (
                              <span className="text-[10px] text-rose-500 font-bold uppercase">
                                Révoquée
                              </span>
                            ) : (
                              <button
                                onClick={() => handleRevokeKey(key.id)}
                                className="text-xs text-slate-400 hover:text-rose-600 font-semibold cursor-pointer"
                              >
                                Révoquer
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Developer Documentation & Code Snippets */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800">
                  POST
                </span>
                <code className="text-sm font-bold font-mono text-slate-900">
                  https://app.syncrolum.com/api/v1/emails
                </code>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Route REST standard 100% compatible avec l&apos;API de Resend.
              </p>
            </div>

            {/* Language Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <button
                onClick={() => setCodeLang('CURL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${codeLang === 'CURL'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:bg-slate-100'
                  }`}
              >
                cURL
              </button>
              <button
                onClick={() => setCodeLang('NODE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${codeLang === 'NODE'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:bg-slate-100'
                  }`}
              >
                Node.js / TypeScript
              </button>
              <button
                onClick={() => setCodeLang('PYTHON')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${codeLang === 'PYTHON'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:bg-slate-100'
                  }`}
              >
                Python
              </button>
            </div>

            {/* Code Snippet Box */}
            <div className="relative bg-slate-950 rounded-2xl p-5 text-slate-200 font-mono text-xs overflow-x-auto shadow-inner">
              <button
                onClick={() => {
                  const snippet =
                    codeLang === 'CURL'
                      ? `curl -X POST https://app.syncrolum.com/api/v1/emails \\\n  -H "Authorization: Bearer sk_sync_live_xxxxxxxx" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "from": "Leader <contact@mondomaine.com>",\n    "to": ["prospect@gmail.com"],\n    "subject": "Votre accès au Plan 48h",\n    "html": "<h1>Bienvenue !</h1><p>Cliquez ici pour démarrer.</p>"\n  }'`
                      : codeLang === 'NODE'
                        ? `const res = await fetch('https://app.syncrolum.com/api/v1/emails', {\n  method: 'POST',\n  headers: {\n    'Authorization': 'Bearer sk_sync_live_xxxxxxxx',\n    'Content-Type': 'application/json',\n  },\n  body: JSON.stringify({\n    from: 'Leader <contact@mondomaine.com>',\n    to: ['prospect@gmail.com'],\n    subject: 'Votre accès au Plan 48h',\n    html: '<h1>Bienvenue !</h1><p>Cliquez ici pour démarrer.</p>',\n  }),\n});\nconst data = await res.json();\nconsole.log(data);`
                        : `import requests\n\nresponse = requests.post(\n    "https://app.syncrolum.com/api/v1/emails",\n    headers={\n        "Authorization": "Bearer sk_sync_live_xxxxxxxx",\n        "Content-Type": "application/json",\n    },\n    json={\n        "from": "Leader <contact@mondomaine.com>",\n        "to": ["prospect@gmail.com"],\n        "subject": "Votre accès au Plan 48h",\n        "html": "<h1>Bienvenue !</h1><p>Cliquez ici pour démarrer.</p>",\n    }\n)\nprint(response.json())`;
                  handleCopy(snippet, 'snippet');
                }}
                className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                title="Copier le code"
              >
                {copiedKey === 'snippet' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>

              <pre className="pr-12">
                {codeLang === 'CURL' &&
                  `curl -X POST https://app.syncrolum.com/api/v1/emails \\
  -H "Authorization: Bearer sk_sync_live_xxxxxxxx" \\
  -H "Content-Type: application/json" \\
  -d '{
    "from": "Leader <contact@mondomaine.com>",
    "to": ["prospect@gmail.com"],
    "subject": "Votre accès au Plan 48h",
    "html": "<h1>Bienvenue !</h1><p>Cliquez ici pour démarrer.</p>"
  }'`}

                {codeLang === 'NODE' &&
                  `const res = await fetch('https://app.syncrolum.com/api/v1/emails', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer sk_sync_live_xxxxxxxx',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    from: 'Leader <contact@mondomaine.com>',
    to: ['prospect@gmail.com'],
    subject: 'Votre accès au Plan 48h',
    html: '<h1>Bienvenue !</h1><p>Cliquez ici pour démarrer.</p>',
  }),
});
const data = await res.json();
console.log(data);`}

                {codeLang === 'PYTHON' &&
                  `import requests

response = requests.post(
    "https://app.syncrolum.com/api/v1/emails",
    headers={
        "Authorization": "Bearer sk_sync_live_xxxxxxxx",
        "Content-Type": "application/json",
    },
    json={
        "from": "Leader <contact@mondomaine.com>",
        "to": ["prospect@gmail.com"],
        "subject": "Votre accès au Plan 48h",
        "html": "<h1>Bienvenue !</h1><p>Cliquez ici pour démarrer.</p>",
    }
)
print(response.json())`}
              </pre>
            </div>
          </div>

          {/* Section Webhooks Temps Réel */}
          <WebhooksSection />
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* MODAL : APERÇU HTML DE L'EMAIL                                    */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {previewLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-black text-slate-900">{previewLog.subject}</h3>
                <div className="text-xs text-slate-500 mt-0.5">
                  De : <span className="font-semibold">{previewLog.fromEmail}</span> • À :{' '}
                  <span className="font-semibold">{previewLog.toEmail}</span>
                </div>
              </div>
              <button
                onClick={() => setPreviewLog(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Metadata Bar */}
            <div className="px-5 py-2.5 bg-slate-100/70 border-b border-slate-200/60 flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
              <div>
                Statut : <span className="font-bold">{previewLog.status}</span>
              </div>
              <div>
                Relais : <span className="font-mono font-bold">{previewLog.providerUsed}</span>
              </div>
              <div>
                Latence : <span className="font-mono font-bold">{previewLog.latencyMs} ms</span>
              </div>
              <div>
                Ouvertures :{' '}
                <span className="font-bold text-emerald-600">{previewLog.openCount}</span>
              </div>
              <div>
                Clics : <span className="font-bold text-sky-600">{previewLog.clickCount}</span>
              </div>
            </div>

            {/* Email Preview Render */}
            <div className="flex-1 p-6 overflow-y-auto bg-slate-50/50">
              {previewLog.htmlSnapshot ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm min-h-[300px]">
                  <iframe
                    title="Aperçu Email"
                    srcDoc={previewLog.htmlSnapshot}
                    className="w-full h-[400px] border-0"
                    sandbox="allow-same-origin"
                  />
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs">
                  Aucun snapshot HTML disponible pour cet email.
                </div>
              )}

              {previewLog.errorMessage && (
                <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  <div className="font-bold mb-1">Raison de l&apos;erreur SMTP :</div>
                  <pre className="font-mono text-[11px] whitespace-pre-wrap">
                    {previewLog.errorMessage}
                  </pre>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 flex justify-end bg-slate-50">
              <button
                onClick={() => setPreviewLog(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* MODAL : AJOUT DE DOMAINE DNS                                      */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {isAddDomainOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">
                Ajouter un Domaine d&apos;Envoi
              </h3>
              <button
                onClick={() => setIsAddDomainOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddDomain} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Nom de domaine ou sous-domaine *
                </label>
                <input
                  type="text"
                  placeholder="ex: mail.mondomaine.com"
                  value={newDomainInput}
                  onChange={(e) => setNewDomainInput(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Nous recommandons d&apos;utiliser un sous-domaine dédié comme{' '}
                  <code>mail.domaine.com</code> ou <code>send.domaine.com</code>.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddDomainOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={addingDomain}
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {addingDomain ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Ajout...</span>
                    </>
                  ) : (
                    <>
                      <Globe className="w-3.5 h-3.5" />
                      <span>Générer les clés DNS</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* MODAL : CRÉER UNE CLÉ API                                         */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {isCreateKeyOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">Nouvelle Clé API REST</h3>
              <button
                onClick={() => {
                  setIsCreateKeyOpen(false);
                  setCreatedSecretKey(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createdSecretKey ? (
              <div className="space-y-4 pt-4">
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
                  <div className="font-bold flex items-center gap-1.5 text-amber-800">
                    <AlertCircle className="w-4 h-4" />
                    <span>Sauvegardez votre clé maintenant</span>
                  </div>
                  <p>
                    Pour des raisons de sécurité, cette clé secrète ne sera{' '}
                    <strong>plus jamais affichée</strong> après la fermeture de cette fenêtre.
                  </p>
                </div>

                <div className="p-3 bg-slate-950 text-slate-200 rounded-xl font-mono text-xs flex items-center justify-between">
                  <span className="truncate mr-2">{createdSecretKey}</span>
                  <button
                    onClick={() => handleCopy(createdSecretKey, 'secretKey')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                    title="Copier la clé"
                  >
                    {copiedKey === 'secretKey' ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => {
                      setIsCreateKeyOpen(false);
                      setCreatedSecretKey(null);
                    }}
                    className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
                  >
                    J&apos;ai copié ma clé
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateKey} className="space-y-4 pt-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Nom / Description de la clé *
                  </label>
                  <input
                    type="text"
                    placeholder="ex: Serveur Node.js Production"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <label className="text-xs font-semibold text-slate-700">Environnement :</label>
                  <button
                    type="button"
                    onClick={() => setNewKeyLive(true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${newKeyLive
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                  >
                    Live (Production)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewKeyLive(false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${!newKeyLive
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                  >
                    Test (Sandbox)
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreateKeyOpen(false)}
                    className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={creatingKey}
                    className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {creatingKey ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Génération...</span>
                      </>
                    ) : (
                      <>
                        <Key className="w-3.5 h-3.5" />
                        <span>Créer la clé</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────── */}
      {/* MODAL : ENVOI RAPIDE D'EMAIL                                      */}
      {/* ───────────────────────────────────────────────────────────────── */}
      {isQuickSendOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-xl w-full p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-900">Envoyer un Email</h3>
              <button
                onClick={() => setIsQuickSendOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickSend} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Email du destinataire *
                </label>
                <input
                  type="email"
                  placeholder="prospect@gmail.com"
                  value={quickTo}
                  onChange={(e) => setQuickTo(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Sujet de l&apos;email *
                </label>
                <input
                  type="text"
                  placeholder="Votre accès au Plan 48h Syncrolum"
                  value={quickSubject}
                  onChange={(e) => setQuickSubject(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Contenu HTML / Texte *
                </label>
                <textarea
                  rows={6}
                  value={quickHtml}
                  onChange={(e) => setQuickHtml(e.target.value)}
                  required
                  className="w-full p-3.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickSendOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 text-xs font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={sendingQuick}
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {sendingQuick ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Expédition en cours...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Expédier maintenant</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Identifiants Fournisseur SMTP Syncrolum */}
      <SmtpProviderModal
        isOpen={isSmtpProviderModalOpen}
        onClose={() => setIsSmtpProviderModalOpen(false)}
      />

      {/* Modal Paramètres Email Marketing */}
      <EmailSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
      />
    </div>
  );
}
