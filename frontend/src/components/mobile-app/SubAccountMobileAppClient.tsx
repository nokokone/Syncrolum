'use client';

import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Copy,
  Check,
  Send,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldAlert,
  Apple,
} from 'lucide-react';
import { SmartphonePreview } from './SmartphonePreview';

interface SubAccountMobileInfo {
  showDownloadLink: boolean;
  appType: 'CUSTOM_BRAND' | 'GENERIC' | 'PLATFORM';
  appName: string;
  iosUrl: string;
  androidUrl: string;
  primaryColor: string;
  iconUrl: string | null;
  autoInviteNewUsers: boolean;
  members: Array<{
    memberId: string;
    userId: string;
    name: string;
    email: string;
    phone?: string | null;
    role: string;
  }>;
  invitations: Array<{
    id: string;
    email: string;
    phone?: string | null;
    status: string;
    sentAt: string;
    appTypeUsed: string;
  }>;
}

export function SubAccountMobileAppClient({ locale }: { locale: string }) {
  const [data, setData] = useState<SubAccountMobileInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [searchMember, setSearchMember] = useState('');
  const [copiedLink, setCopiedLink] = useState<'ios' | 'android' | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchMobileInfo();
  }, []);

  const fetchMobileInfo = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/app/mobile-app');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      } else {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erreur lors du chargement des informations');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Impossible de charger les paramètres mobiles.');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const copyToClipboard = (url: string, type: 'ios' | 'android') => {
    navigator.clipboard.writeText(url);
    setCopiedLink(type);
    showToast(`Lien ${type === 'ios' ? 'iOS' : 'Android'} copié dans le presse-papiers.`);
    setTimeout(() => setCopiedLink(null), 2500);
  };

  const handleToggleAutoInvite = async (checked: boolean) => {
    if (!data) return;
    try {
      setSavingSettings(true);
      const res = await fetch('/api/syncrolum/app/mobile-app', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autoInviteNewUsers: checked }),
      });

      if (!res.ok) throw new Error('Erreur de mise à jour');
      setData({ ...data, autoInviteNewUsers: checked });
      showToast(
        checked
          ? 'Invitation automatique activée pour les nouveaux membres.'
          : 'Invitation automatique désactivée.',
      );
    } catch (err: any) {
      setErrorMessage(err?.message || 'Impossible de mettre à jour le paramètre.');
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleSelectMember = (memberId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const selectAllMembers = () => {
    if (!data) return;
    const filtered = data.members.filter(
      (m) =>
        m.name.toLowerCase().includes(searchMember.toLowerCase()) ||
        m.email.toLowerCase().includes(searchMember.toLowerCase()),
    );
    setSelectedMembers(filtered.map((m) => m.memberId));
  };

  const deselectAllMembers = () => {
    setSelectedMembers([]);
  };

  const handleSendInvitations = async () => {
    if (selectedMembers.length === 0) return;
    try {
      setSending(true);
      setErrorMessage(null);

      const res = await fetch('/api/syncrolum/app/mobile-app/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberIds: selectedMembers }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Erreur lors de l'envoi des invitations.");
      }

      const result = await res.json();
      showToast(
        `${result.sentCount} invitation${result.sentCount > 1 ? 's' : ''} envoyée${
          result.sentCount > 1 ? 's' : ''
        } avec succès !`,
      );
      setSelectedMembers([]);
      fetchMobileInfo();
    } catch (err: any) {
      setErrorMessage(err?.message || "Impossible d'envoyer les invitations.");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
          <p className="text-sm text-slate-500 font-medium">Chargement de l'espace mobile...</p>
        </div>
      </div>
    );
  }

  // If agency disabled mobile download link for clients
  if (data && !data.showDownloadLink) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Smartphone className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Application mobile temporairement restreinte
          </h2>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            L'accès au téléchargement direct de l'application mobile est actuellement configuré et géré directement par l'administrateur de votre agence.
          </p>
          <div className="mt-6">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              <ShieldAlert className="h-4 w-4" />
              Diffusion sous contrôle agence
            </span>
          </div>
        </div>
      </div>
    );
  }

  const filteredMembers = (data?.members || []).filter(
    (m) =>
      m.name.toLowerCase().includes(searchMember.toLowerCase()) ||
      m.email.toLowerCase().includes(searchMember.toLowerCase()),
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 shadow-xl transition animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-600/20">
            {data?.appName || 'Syncrolum Mobile'}
          </span>
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs font-medium text-slate-500">Applications iOS & Android</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Application Mobile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Téléchargez l'application mobile pour emporter votre CRM partout et invitez les membres de votre équipe.
        </p>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Grid: SubAccount Controls (Left) + Interactive Preview (Right) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Download Links & Team Invitations (7 Cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Section 1: Store Download Cards */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="h-10 w-10 rounded-xl flex items-center justify-center text-white shadow-xs"
                style={{ backgroundColor: data?.primaryColor || '#0D9488' }}
              >
                {data?.iconUrl ? (
                  <img
                    src={data.iconUrl}
                    alt={data.appName}
                    className="h-full w-full object-cover rounded-xl"
                  />
                ) : (
                  <Smartphone className="h-5 w-5" />
                )}
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Télécharger {data?.appName || 'l’application'}
                </h2>
                <p className="text-xs text-slate-500">
                  Compatible iPhone (iOS 15+) et smartphones Android (v10+).
                </p>
              </div>
            </div>

            {/* Official Buttons Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mt-4">
              {/* Apple App Store Button */}
              <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <a
                  href={data?.iosUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-3 rounded-lg bg-black px-4 py-3 text-white transition hover:bg-slate-800 shadow-xs"
                >
                  <Apple className="h-6 w-6 shrink-0 fill-current" />
                  <div className="text-left leading-tight">
                    <p className="text-[10px] text-slate-300 uppercase tracking-wider">
                      Télécharger sur
                    </p>
                    <p className="text-sm font-bold">App Store</p>
                  </div>
                </a>

                <div className="flex items-center justify-between text-xs pt-1 px-1">
                  <span className="text-slate-500 truncate max-w-[170px]">
                    {data?.iosUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(data?.iosUrl || '', 'ios')}
                    className="flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-800"
                  >
                    {copiedLink === 'ios' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copié
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copier
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Google Play Store Button */}
              <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <a
                  href={data?.androidUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-3 rounded-lg bg-black px-4 py-3 text-white transition hover:bg-slate-800 shadow-xs"
                >
                  <div className="h-6 w-6 shrink-0 flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                      <path d="M3.609 1.814L13.792 12 3.61 22.186a2.001 2.001 0 0 1-.61-1.424V3.238c0-.53.22-1.025.609-1.424zM15.207 13.414l2.585 2.585-11.41 6.551 8.825-9.136zM15.207 10.586L6.382 1.45l11.41 6.55-2.585 2.586zM16.621 12l3.77-2.164a1.75 1.75 0 0 1 0 3.033L16.621 12z" />
                    </svg>
                  </div>
                  <div className="text-left leading-tight">
                    <p className="text-[10px] text-slate-300 uppercase tracking-wider">
                      DISPONIBLE SUR
                    </p>
                    <p className="text-sm font-bold">Google Play</p>
                  </div>
                </a>

                <div className="flex items-center justify-between text-xs pt-1 px-1">
                  <span className="text-slate-500 truncate max-w-[170px]">
                    {data?.androidUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(data?.androidUrl || '', 'android')}
                    className="flex items-center gap-1 font-semibold text-teal-700 hover:text-teal-800"
                  >
                    {copiedLink === 'android' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copié
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copier
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Team Members & Auto-Invite */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Inviter votre équipe commerciale
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Envoyez un email d'invitation avec les liens de téléchargement directs aux collaborateurs.
                  </p>
                </div>

                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700 border border-teal-200">
                  {data?.members.length || 0} membres
                </span>
              </div>
            </div>

            {/* Auto Invite Checkbox */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 flex items-start gap-3">
              <input
                type="checkbox"
                id="autoInvite"
                checked={data?.autoInviteNewUsers ?? false}
                onChange={(e) => handleToggleAutoInvite(e.target.checked)}
                disabled={savingSettings}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
              />
              <label htmlFor="autoInvite" className="text-xs text-slate-700 cursor-pointer">
                <span className="font-semibold text-slate-900 block">
                  Inviter automatiquement les nouveaux utilisateurs
                </span>
                Envoyer immédiatement les liens de téléchargement par email dès qu'un nouveau membre rejoint ce sous-compte.
              </label>
            </div>

            {/* Member Selection Controls */}
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchMember}
                    onChange={(e) => setSearchMember(e.target.value)}
                    placeholder="Rechercher un membre par nom ou email..."
                    className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  />
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={selectAllMembers}
                    className="font-medium text-teal-700 hover:underline"
                  >
                    Tout sélectionner
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={deselectAllMembers}
                    className="font-medium text-slate-500 hover:underline"
                  >
                    Désélectionner
                  </button>
                </div>
              </div>

              {/* Members List */}
              <div className="max-h-60 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100 bg-white">
                {filteredMembers.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    Aucun membre trouvé.
                  </div>
                ) : (
                  filteredMembers.map((m) => {
                    const isSelected = selectedMembers.includes(m.memberId);
                    return (
                      <div
                        key={m.memberId}
                        onClick={() => toggleSelectMember(m.memberId)}
                        className={`flex items-center justify-between p-3 cursor-pointer transition ${
                          isSelected ? 'bg-teal-50/50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}} // Handled by div click
                            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          />
                          <div>
                            <p className="text-xs font-semibold text-slate-900">{m.name}</p>
                            <p className="text-[11px] text-slate-500">{m.email}</p>
                          </div>
                        </div>

                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          {m.role}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Action Button: Send Invitations */}
            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-xs text-slate-500">
                {selectedMembers.length} membre{selectedMembers.length > 1 ? 's' : ''} sélectionné{selectedMembers.length > 1 ? 's' : ''}
              </span>

              <button
                type="button"
                onClick={handleSendInvitations}
                disabled={sending || selectedMembers.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-40 transition"
              >
                {sending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Envoyer les invitations ({selectedMembers.length})
                  </>
                )}
              </button>
            </div>

            {/* Recent Invitations History */}
            {data?.invitations && data.invitations.length > 0 && (
              <div className="border-t border-slate-100 pt-4 space-y-2">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Dernières invitations envoyées
                </h3>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-100 bg-slate-50/50">
                  {data.invitations.slice(0, 5).map((inv) => (
                    <div
                      key={inv.id}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="font-medium text-slate-800">{inv.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-400 text-[11px]">
                        <span>{new Date(inv.sentAt).toLocaleDateString(locale)}</span>
                        <span className="rounded bg-emerald-100 px-1.5 py-0.2 text-[10px] font-bold text-emerald-800">
                          {inv.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live Smartphone Preview (5 Cols) */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Aperçu mobile
              </span>
              <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                {data?.appName || 'Syncrolum Mobile'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Découvrez les écrans de travail disponibles sur smartphone
              </p>
            </div>

            <SmartphonePreview
              brandName={data?.appName}
              primaryColor={data?.primaryColor}
              iconUrl={data?.iconUrl}
              isCustomBrand={data?.appType === 'CUSTOM_BRAND'}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
