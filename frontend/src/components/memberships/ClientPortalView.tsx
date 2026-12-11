'use client';

import { useState, useEffect } from 'react';
import {
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  UserPlus,
  Mail,
  Globe,
  Palette,
  ShieldCheck,
  Languages,
  MessageSquare,
  Smartphone,
  Save,
  Loader2,
  Users,
  CheckCircle2,
  QrCode,
  Send,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export interface PortalConfigData {
  id: string;
  portalSlug: string;
  customDomain: string | null;
  portalName: string;
  description: string | null;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  appPermissionsJson: Record<string, boolean>;
  defaultLanguage: string;
  chatWidgetEnabled: boolean;
  emailSettingsJson: Record<string, boolean>;
}

interface ClientPortalViewProps {
  initialConfig: PortalConfigData;
  stats: {
    totalMembers: number;
    activeMembers: number;
    coursesCount: number;
    communitiesCount: number;
    certificatesCount: number;
  };
  recentMembers: Array<{
    id: string;
    email: string;
    fullName: string | null;
    status: string;
    createdAt: string;
  }>;
  subTab?: 'dashboard' | 'settings' | 'mobile';
  onSubTabChange?: (tab: 'dashboard' | 'settings' | 'mobile') => void;
}

export function ClientPortalView({
  initialConfig,
  stats,
  recentMembers,
  subTab = 'dashboard',
  onSubTabChange,
}: ClientPortalViewProps) {
  const { toast } = useToast();
  const [config, setConfig] = useState<PortalConfigData>(initialConfig);
  const [portalStats, setPortalStats] = useState(stats);
  const [membersList, setMembersList] = useState(recentMembers);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Modales d'actions
  const [magicLinkModal, setMagicLinkModal] = useState(false);
  const [magicEmail, setMagicEmail] = useState('');
  const [generatedMagicLink, setGeneratedMagicLink] = useState<string | null>(null);
  const [generatingMagic, setGeneratingMagic] = useState(false);

  const [inviteModal, setInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState(false);

  // Modale envoyer un email de connexion
  const [sendLoginModal, setSendLoginModal] = useState(false);
  const [loginTargetEmail, setLoginTargetEmail] = useState('');
  const [sendingLogin, setSendingLogin] = useState(false);
  const [loginGeneratedLink, setLoginGeneratedLink] = useState<string | null>(null);

  // Email settings active tab
  const [emailTab, setEmailTab] = useState<'portal' | 'communities' | 'certificates' | 'courses'>(
    'portal',
  );

  const origin = mounted && typeof window !== 'undefined' ? window.location.origin : '';
  const portalUrl = origin
    ? `${origin}/portal/${config.portalSlug}`
    : `/portal/${config.portalSlug}`;

  function handleCopyPortalUrl() {
    if (typeof window !== 'undefined') {
      const fullUrl = `${window.location.origin}/portal/${config.portalSlug}`;
      navigator.clipboard.writeText(fullUrl);
      setCopiedUrl(true);
      toast('URL du portail client copiée dans le presse-papier !', 'success');
      setTimeout(() => setCopiedUrl(false), 2500);
    }
  }

  async function handleSaveSettings() {
    setSavingSettings(true);
    setSettingsSuccess(false);
    try {
      const res = await api<{ config: PortalConfigData }>('/api/syncrolum/memberships/portal', {
        method: 'PATCH',
        body: JSON.stringify({
          portalSlug: config.portalSlug,
          customDomain: config.customDomain,
          portalName: config.portalName.slice(0, 20),
          description: config.description ? config.description.slice(0, 50) : null,
          primaryColor: config.primaryColor,
          secondaryColor: config.secondaryColor,
          logoUrl: config.logoUrl,
          faviconUrl: config.faviconUrl,
          appPermissionsJson: config.appPermissionsJson,
          defaultLanguage: config.defaultLanguage,
          chatWidgetEnabled: config.chatWidgetEnabled,
          emailSettingsJson: config.emailSettingsJson,
        }),
      });
      if (res.config) {
        setConfig(res.config);
        setSettingsSuccess(true);
        toast('Paramètres du portail client enregistrés avec succès !', 'success');
        setTimeout(() => setSettingsSuccess(false), 3000);
      }
    } catch (err: any) {
      console.error('Erreur sauvegarde paramètres portail:', err);
      toast(err?.message || 'Erreur lors de la sauvegarde des paramètres.', 'error');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleGenerateMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!magicEmail.trim()) return;
    setGeneratingMagic(true);
    try {
      const res = await api<{ magicLink: string }>('/api/syncrolum/memberships/portal/magic-link', {
        method: 'POST',
        body: JSON.stringify({ email: magicEmail.trim() }),
      });
      if (res.magicLink) {
        const fullLink =
          typeof window !== 'undefined'
            ? `${window.location.origin}${res.magicLink}`
            : res.magicLink;
        setGeneratedMagicLink(fullLink);
        toast('Lien magique généré avec succès !', 'success');
      }
    } catch (err: any) {
      console.error(err);
      toast(err?.message || 'Erreur lors de la génération du lien magique.', 'error');
    } finally {
      setGeneratingMagic(false);
    }
  }

  async function handleSendInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await api<{ success: boolean; member: any; invitationUrl: string }>(
        '/api/syncrolum/memberships/portal/invite',
        {
          method: 'POST',
          body: JSON.stringify({
            email: inviteEmail.trim(),
            fullName: inviteName.trim() || undefined,
          }),
        },
      );
      setInviteSuccess(true);
      toast(`Invitation envoyée avec succès à ${inviteEmail.trim()} !`, 'success');

      if (res.member) {
        setMembersList((prev) => [
          {
            id: res.member.id,
            email: res.member.email,
            fullName: res.member.fullName,
            status: res.member.status,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
        setPortalStats((prev) => ({
          ...prev,
          totalMembers: prev.totalMembers + 1,
        }));
      }

      setTimeout(() => {
        setInviteSuccess(false);
        setInviteModal(false);
        setInviteEmail('');
        setInviteName('');
      }, 1500);
    } catch (err: any) {
      console.error(err);
      toast(err?.message || 'Erreur lors de l’envoi de l’invitation.', 'error');
    } finally {
      setInviting(false);
    }
  }

  async function handleSendLoginEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!loginTargetEmail.trim()) return;
    setSendingLogin(true);
    try {
      const res = await api<{ magicLink: string }>('/api/syncrolum/memberships/portal/magic-link', {
        method: 'POST',
        body: JSON.stringify({ email: loginTargetEmail.trim() }),
      });
      if (res.magicLink) {
        const fullLink =
          typeof window !== 'undefined'
            ? `${window.location.origin}${res.magicLink}`
            : res.magicLink;
        setLoginGeneratedLink(fullLink);
        toast(`Lien de connexion envoyé avec succès à ${loginTargetEmail.trim()} !`, 'success');
      }
    } catch (err: any) {
      console.error(err);
      toast(err?.message || 'Erreur lors de l’envoi de l’email de connexion.', 'error');
    } finally {
      setSendingLogin(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Sous-navigation Portail Client */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onSubTabChange?.('dashboard')}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              subTab === 'dashboard'
                ? 'bg-teal-50 text-teal-700 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            Tableau de bord
          </button>
          <button
            onClick={() => onSubTabChange?.('settings')}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              subTab === 'settings'
                ? 'bg-teal-50 text-teal-700 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            Paramètres (6 cartes)
          </button>
          <button
            onClick={() => onSubTabChange?.('mobile')}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              subTab === 'mobile'
                ? 'bg-teal-50 text-teal-700 font-semibold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            Application mobile (PWA)
          </button>
        </div>

        {/* Lien direct portail */}
        <div className="flex items-center gap-2">
          <span
            suppressHydrationWarning
            className="text-xs text-slate-500 font-mono hidden md:inline truncate max-w-xs"
          >
            {portalUrl}
          </span>
          <button
            type="button"
            onClick={handleCopyPortalUrl}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 transition"
          >
            {copiedUrl ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedUrl ? 'Copié !' : 'Copier l’URL'}
          </button>
          <a
            href={portalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-teal-700 bg-teal-50 rounded hover:bg-teal-100 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Ouvrir
          </a>
        </div>
      </div>

      {/* VUE 1 : TABLEAU DE BORD */}
      {subTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Bannière de lien public */}
          <div className="p-4 bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 rounded-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <h3 className="text-sm font-semibold text-slate-900">
                  Portail Client Actif & En Ligne
                </h3>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Vos apprenants et membres de communauté accèdent à l’ensemble de leurs contenus via
                votre URL unique.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                suppressHydrationWarning
                value={portalUrl}
                className="text-xs font-mono bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 w-64 select-all"
              />
              <button
                type="button"
                onClick={handleCopyPortalUrl}
                className="px-3 py-1.5 text-xs font-medium bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition flex items-center gap-1.5"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedUrl ? 'Copié !' : 'Copier'}
              </button>
            </div>
          </div>

          {/* 2 KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Membres Invités
                </span>
                <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                  <UserPlus className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <span className="text-3xl font-bold text-slate-900">
                  {portalStats.totalMembers}
                </span>
                <span className="text-xs text-slate-500 ml-2">comptes provisionnés</span>
              </div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Utilisateurs Actifs
                </span>
                <span className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <span className="text-3xl font-bold text-teal-700">
                  {portalStats.activeMembers}
                </span>
                <span className="text-xs text-emerald-600 font-medium ml-2">
                  En apprentissage continu
                </span>
              </div>
            </div>
          </div>

          {/* Bloc Actions Rapides */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h4 className="text-sm font-semibold text-slate-900 mb-4">
              Actions Rapides sur le Portail
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div
                onClick={() => setMagicLinkModal(true)}
                className="p-4 border border-slate-200 rounded-lg hover:border-teal-500 hover:shadow-sm cursor-pointer transition group"
              >
                <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600 mb-2 group-hover:bg-teal-600 group-hover:text-white transition">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h5 className="text-sm font-semibold text-slate-900">Générer un lien magique</h5>
                <p className="text-xs text-slate-500 mt-1">
                  Créez un accès direct sans mot de passe pour un apprenant ou client.
                </p>
              </div>

              <div
                onClick={() => setInviteModal(true)}
                className="p-4 border border-slate-200 rounded-lg hover:border-teal-500 hover:shadow-sm cursor-pointer transition group"
              >
                <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600 mb-2 group-hover:bg-teal-600 group-hover:text-white transition">
                  <UserPlus className="w-4 h-4" />
                </div>
                <h5 className="text-sm font-semibold text-slate-900">Inviter au portail client</h5>
                <p className="text-xs text-slate-500 mt-1">
                  Envoyez une invitation par email avec accès automatique à vos cours.
                </p>
              </div>

              <div
                onClick={() => setSendLoginModal(true)}
                className="p-4 border border-slate-200 rounded-lg hover:border-teal-500 hover:shadow-sm cursor-pointer transition group"
              >
                <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600 mb-2 group-hover:bg-teal-600 group-hover:text-white transition">
                  <Mail className="w-4 h-4" />
                </div>
                <h5 className="text-sm font-semibold text-slate-900">
                  Envoyer un email de connexion
                </h5>
                <p className="text-xs text-slate-500 mt-1">
                  Renvoie les coordonnées et les liens d’accès sécurisés à vos membres.
                </p>
              </div>
            </div>
          </div>

          {/* Liste des membres récents */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-900">
                Derniers Membres Inscrits ({membersList.length})
              </h4>
            </div>
            {membersList.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                Aucun membre n’a encore rejoint votre portail client. Utilisez le bouton
                d’invitation ci-dessus.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {membersList.map((m) => (
                  <div
                    key={m.id}
                    className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-xs uppercase">
                        {(m.fullName || m.email).slice(0, 2)}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-900">
                          {m.fullName || 'Membre Apprenant'}
                        </div>
                        <div className="text-xs text-slate-500">{m.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium ${
                          m.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {m.status === 'ACTIVE' ? 'Actif' : 'Invité'}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(m.createdAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VUE 2 : PARAMÈTRES DU PORTAIL (6 CARTES DÉDIÉES) */}
      {subTab === 'settings' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Paramètres Complets du Portail Membre
              </h3>
              <p className="text-xs text-slate-500">
                Personnalisez votre URL, votre identité de marque et vos permissions.
              </p>
            </div>
            <button
              onClick={handleSaveSettings}
              disabled={savingSettings}
              className="px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700 transition flex items-center gap-2 shadow-sm"
            >
              {savingSettings ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {savingSettings ? 'Enregistrement...' : 'Enregistrer les paramètres'}
            </button>
          </div>

          {settingsSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Paramètres du portail enregistrés avec succès !
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* CARTE 1 : CONFIGURATION DU DOMAINE */}
            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Globe className="w-4 h-4 text-teal-600" />
                1. Configuration du Domaine & URL
              </div>
              <p className="text-xs text-slate-500">
                Définissez l’identifiant URL unique (slug) ou connectez votre propre nom de domaine.
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Slug du Portail (Unique)
                </label>
                <div className="flex items-center rounded-lg border border-slate-200 overflow-hidden text-xs">
                  <span className="bg-slate-50 px-3 py-2 text-slate-500 border-r border-slate-200">
                    /portal/
                  </span>
                  <input
                    type="text"
                    value={config.portalSlug}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        portalSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                      })
                    }
                    className="flex-1 px-3 py-2 outline-none font-medium text-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Domaine Personnalisé (Optionnel)
                </label>
                <input
                  type="text"
                  placeholder="ex: academie.votredomaine.com"
                  value={config.customDomain || ''}
                  onChange={(e) =>
                    setConfig({ ...config, customDomain: e.target.value.trim() || null })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>
            </div>

            {/* CARTE 2 : BRANDING */}
            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Palette className="w-4 h-4 text-teal-600" />
                2. Branding & Couleurs de Marque
              </div>
              <p className="text-xs text-slate-500">
                Personnalisez le nom affiché (max 20 car.) et la description brève (max 50 car.).
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nom du portail ({config.portalName.length}/20)
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={config.portalName}
                    onChange={(e) =>
                      setConfig({ ...config, portalName: e.target.value.slice(0, 20) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Description ({(config.description || '').length}/50)
                  </label>
                  <input
                    type="text"
                    maxLength={50}
                    value={config.description || ''}
                    onChange={(e) =>
                      setConfig({ ...config, description: e.target.value.slice(0, 50) })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Couleur primaire
                  </label>
                  <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1.5">
                    <input
                      type="color"
                      value={config.primaryColor}
                      onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                      className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                    />
                    <span className="text-xs font-mono">{config.primaryColor}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Couleur secondaire
                  </label>
                  <div className="flex items-center gap-2 border border-slate-200 rounded-lg p-1.5">
                    <input
                      type="color"
                      value={config.secondaryColor}
                      onChange={(e) => setConfig({ ...config, secondaryColor: e.target.value })}
                      className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                    />
                    <span className="text-xs font-mono">{config.secondaryColor}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* CARTE 3 : PERMISSIONS D'APPLICATIONS */}
            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                3. Permissions d’Applications
              </div>
              <p className="text-xs text-slate-500">
                Activez ou désactivez les sections visibles par les membres dans leur portail.
              </p>
              <div className="space-y-2.5">
                {[
                  { key: 'courses', label: 'Formations & Cours en ligne (LMS)' },
                  { key: 'communities', label: 'Espaces Communautaires & Groupes' },
                  { key: 'certificates', label: 'Certificats & Badges de réussite' },
                  { key: 'affiliates', label: 'Espace Affiliation & Commissions' },
                ].map((item) => {
                  const checked = config.appPermissionsJson[item.key] !== false;
                  return (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            appPermissionsJson: {
                              ...config.appPermissionsJson,
                              [item.key]: e.target.checked,
                            },
                          })
                        }
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* CARTE 4 : LANGUE PAR DÉFAUT */}
            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Languages className="w-4 h-4 text-teal-600" />
                4. Langue du Portail
              </div>
              <p className="text-xs text-slate-500">
                Langue par défaut affichée pour l’interface publique apprenant.
              </p>
              <select
                value={config.defaultLanguage}
                onChange={(e) => setConfig({ ...config, defaultLanguage: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500 bg-white"
              >
                <option value="fr">Français (par défaut)</option>
                <option value="en">English</option>
                <option value="es">Español</option>
              </select>
            </div>

            {/* CARTE 5 : CHAT WIDGET */}
            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                  <MessageSquare className="w-4 h-4 text-teal-600" />
                  5. Widget de Chat Intégré
                </div>
                <input
                  type="checkbox"
                  checked={config.chatWidgetEnabled}
                  onChange={(e) => setConfig({ ...config, chatWidgetEnabled: e.target.checked })}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 h-4 w-4"
                />
              </div>
              <p className="text-xs text-slate-500">
                Affiche la bulle de support omnicanal Syncrolum sur l’espace membre (WhatsApp, SMS,
                LiveChat).
              </p>
            </div>

            {/* CARTE 6 : PARAMÈTRES D'EMAILS */}
            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
                <Mail className="w-4 h-4 text-teal-600" />
                6. Paramètres d’Emails Automatiques
              </div>
              <div className="flex border-b border-slate-200 text-xs">
                {(['portal', 'communities', 'certificates', 'courses'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setEmailTab(tab)}
                    className={`px-2.5 py-1.5 font-medium border-b-2 capitalize transition ${
                      emailTab === tab
                        ? 'border-teal-600 text-teal-700 font-semibold'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab === 'portal'
                      ? 'Portail'
                      : tab === 'communities'
                        ? 'Communautés'
                        : tab === 'certificates'
                          ? 'Certificats'
                          : 'Cours'}
                  </button>
                ))}
              </div>
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg text-xs space-y-2">
                <div className="font-medium text-slate-800">
                  {emailTab === 'portal' && 'Template : Bienvenue & Connexion au Portail'}
                  {emailTab === 'communities' &&
                    'Template : Notification de nouveau message & post'}
                  {emailTab === 'certificates' &&
                    'Template : Félicitations pour votre certification'}
                  {emailTab === 'courses' && 'Template : Progression & Module débloqué'}
                </div>
                <p className="text-slate-500 italic">
                  « Bonjour {'{contact.name}'}, votre accès à l’espace {config.portalName} est
                  disponible avec vos identifiants sécurisés... »
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VUE 3 : APPLICATION MOBILE (PWA) */}
      {subTab === 'mobile' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 max-w-2xl mx-auto space-y-6 shadow-sm">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto shadow-sm">
              <Smartphone className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Application Mobile Apprenant (PWA)</h3>
            <p className="text-xs text-slate-600 leading-relaxed max-w-lg mx-auto">
              Votre portail client est doté d’une Progressive Web App (PWA) installable en 1 clic
              sur iOS et Android, sans passer par les stores d'applications, avec accès hors-ligne
              et notifications push.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                Installation iOS (Safari)
              </span>
              <p className="text-xs text-slate-700">
                1. Ouvrez l'URL du portail sur Safari.
                <br />
                2. Cliquez sur l’icône <strong>Partager</strong> en bas.
                <br />
                3. Sélectionnez <strong>« Sur l'écran d'accueil »</strong>.
              </p>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                Installation Android (Chrome)
              </span>
              <p className="text-xs text-slate-700">
                1. Ouvrez l'URL du portail sur Chrome.
                <br />
                2. Cliquez sur les 3 points en haut à droite.
                <br />
                3. Cliquez sur <strong>« Installer l'application »</strong>.
              </p>
            </div>
          </div>

          <div className="p-4 bg-teal-50/50 border border-teal-200 rounded-xl flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-teal-900">Manifeste PWA Dynamique</div>
              <div className="text-[11px] font-mono text-teal-700">
                /portal/{config.portalSlug}/manifest.webmanifest
              </div>
            </div>
            <a
              href={`/portal/${config.portalSlug}/manifest.webmanifest`}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 bg-white border border-teal-300 text-teal-800 text-xs font-semibold rounded-lg hover:bg-teal-50 transition shadow-2xs"
            >
              Consulter le manifeste JSON
            </a>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
            <button
              type="button"
              onClick={handleCopyPortalUrl}
              className="px-5 py-2.5 bg-teal-600 text-white text-xs font-bold rounded-xl hover:bg-teal-700 transition shadow-xs flex items-center justify-center gap-2"
            >
              <Copy className="w-4 h-4" />
              Copier le lien d’installation PWA
            </button>
            <a
              href={portalUrl}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-2.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200 transition flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              Tester l’affichage mobile
            </a>
          </div>
        </div>
      )}

      {/* MODALE 1 : GÉNÉRER UN LIEN MAGIQUE */}
      {magicLinkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-600" />
                Générer un Lien Magique
              </h4>
              <button
                type="button"
                onClick={() => {
                  setMagicLinkModal(false);
                  setGeneratedMagicLink(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Permet à un apprenant de se connecter instantanément à son espace de formation sans
              mot de passe.
            </p>
            <form onSubmit={handleGenerateMagicLink} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email de l’apprenant
                </label>
                <input
                  type="email"
                  required
                  placeholder="exemple@domaine.com"
                  value={magicEmail}
                  onChange={(e) => setMagicEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-teal-500"
                />
              </div>
              <button
                type="submit"
                disabled={generatingMagic}
                className="w-full py-2.5 bg-teal-600 text-white rounded-xl text-xs font-bold hover:bg-teal-700 transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                {generatingMagic ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                Générer le lien sécurisé
              </button>
            </form>

            {generatedMagicLink && (
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl space-y-2">
                <div className="text-xs font-medium text-teal-800">
                  Lien magique généré (Valable 48h) :
                </div>
                <input
                  type="text"
                  readOnly
                  suppressHydrationWarning
                  value={generatedMagicLink}
                  className="w-full text-xs font-mono bg-white border border-teal-300 rounded-lg px-2 py-1 select-all"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(generatedMagicLink);
                    setCopiedUrl(true);
                    toast('Lien magique copié !', 'success');
                    setTimeout(() => setCopiedUrl(false), 2000);
                  }}
                  className="w-full py-1.5 text-xs font-semibold text-teal-800 bg-teal-100 rounded-lg hover:bg-teal-200 transition"
                >
                  {copiedUrl ? 'Copié dans le presse-papier !' : 'Copier le lien'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODALE 2 : INVITER UN MEMBRE */}
      {inviteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-teal-600" />
                Inviter un Membre au Portail
              </h4>
              <button
                type="button"
                onClick={() => setInviteModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSendInvite} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nom complet</label>
                <input
                  type="text"
                  placeholder="Jean Dupont"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  placeholder="jean.dupont@domaine.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-teal-500"
                />
              </div>

              {inviteSuccess ? (
                <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Invitation envoyée avec succès !
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={inviting}
                  className="w-full py-2.5 bg-teal-600 text-white rounded-xl text-xs font-bold hover:bg-teal-700 transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  {inviting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  Envoyer l’invitation
                </button>
              )}
            </form>
          </div>
        </div>
      )}

      {/* MODALE 3 : ENVOYER UN EMAIL DE CONNEXION */}
      {sendLoginModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Mail className="w-4 h-4 text-teal-600" />
                Envoyer un Email de Connexion
              </h4>
              <button
                type="button"
                onClick={() => {
                  setSendLoginModal(false);
                  setLoginGeneratedLink(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Sélectionnez un membre inscrit ou saisissez une adresse email pour lui envoyer un lien
              de reconnexion sécurisé.
            </p>

            <form onSubmit={handleSendLoginEmail} className="space-y-3">
              {membersList.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Membres récents
                  </label>
                  <select
                    onChange={(e) => setLoginTargetEmail(e.target.value)}
                    value={loginTargetEmail}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none bg-white focus:border-teal-500"
                  >
                    <option value="">Sélectionner un membre inscrit...</option>
                    {membersList.map((m) => (
                      <option key={m.id} value={m.email}>
                        {m.fullName || m.email} ({m.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email destinataire *
                </label>
                <input
                  type="email"
                  required
                  placeholder="adresse@domaine.com"
                  value={loginTargetEmail}
                  onChange={(e) => setLoginTargetEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-teal-500"
                />
              </div>

              <button
                type="submit"
                disabled={sendingLogin || !loginTargetEmail.trim()}
                className="w-full py-2.5 bg-teal-600 text-white rounded-xl text-xs font-bold hover:bg-teal-700 transition flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
              >
                {sendingLogin ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Envoyer le lien de connexion
              </button>
            </form>

            {loginGeneratedLink && (
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl space-y-2">
                <div className="text-xs font-medium text-teal-800">
                  Lien généré & prêt à partager :
                </div>
                <input
                  type="text"
                  readOnly
                  suppressHydrationWarning
                  value={loginGeneratedLink}
                  className="w-full text-xs font-mono bg-white border border-teal-300 rounded-lg px-2 py-1 select-all"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(loginGeneratedLink);
                    toast('Lien copié dans le presse-papier !', 'success');
                  }}
                  className="w-full py-1.5 text-xs font-semibold text-teal-800 bg-teal-100 rounded-lg hover:bg-teal-200 transition"
                >
                  Copier le lien direct
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
