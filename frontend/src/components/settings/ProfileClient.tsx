'use client';

import React, { useState, useEffect } from 'react';
import { User, Lock, Upload, Save, KeyRound, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export function ProfileClient() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [profile, setProfile] = useState({
    email: '',
    name: '',
    firstName: '',
    lastName: '',
    phone: '',
    extension: '',
    avatarUrl: '',
    platformLanguage: 'fr',
    role: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    async function load() {
      try {
        const res = await api<{ profile: any }>('/api/syncrolum/settings/profile');
        if (res?.profile) {
          const u = res.profile;
          const m = u.member || {};
          setProfile({
            email: u.email || '',
            name: u.name || '',
            firstName: u.firstName || '',
            lastName: u.lastName || '',
            phone: m.phone || '',
            extension: m.extension || '',
            avatarUrl: m.avatarUrl || '',
            platformLanguage: 'fr',
            role: m.role || u.role || 'ACCOUNT_USER',
          });
        }
      } catch {
        toast('Impossible de charger votre profil', 'error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api('/api/syncrolum/settings/profile', {
        method: 'PATCH',
        body: {
          name: `${profile.firstName} ${profile.lastName}`.trim(),
          phone: profile.phone || null,
          extension: profile.extension || null,
          avatarUrl: profile.avatarUrl || null,
          platformLanguage: profile.platformLanguage,
        },
      });
      toast('Profil personnel mis à jour avec succès !', 'success');
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la mise à jour', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast('Les nouveaux mots de passe ne correspondent pas', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await api('/api/syncrolum/settings/profile/password', {
        method: 'POST',
        body: {
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        },
      });
      toast('Mot de passe changé avec succès !', 'success');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      toast(err?.message || 'Erreur lors du changement de mot de passe', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-teal-700">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <User className="w-5 h-5 text-teal-700" />
          <span>Mon Profil</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Gérez votre avatar utilisateur, vos coordonnées directes et vos identifiants d’accès.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Colonne 1: Données personnelles */}
        <form
          onSubmit={handleUpdateProfile}
          className="p-5 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm"
        >
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Données Personnelles</h2>
                <p className="text-[11px] text-slate-500">Identité et coordonnées de contact</p>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-teal-100 text-teal-800 rounded-full">
              {profile.role}
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Photo de profil (512 × 512 px)
            </label>
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-full border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <input
                type="text"
                placeholder="URL de votre avatar (https://...)"
                value={profile.avatarUrl}
                onChange={(e) => setProfile({ ...profile, avatarUrl: e.target.value })}
                className="flex-1 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Prénom</label>
              <input
                type="text"
                value={profile.firstName}
                onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nom</label>
              <input
                type="text"
                value={profile.lastName}
                onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Adresse Email</label>
            <input
              type="email"
              disabled
              value={profile.email}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-500 cursor-not-allowed"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              L’email est lié à votre compte d'authentification principal.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Téléphone</label>
              <input
                type="text"
                placeholder="+225 07..."
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Poste / Ext.</label>
              <input
                type="text"
                placeholder="101"
                value={profile.extension}
                onChange={(e) => setProfile({ ...profile, extension: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Langue de l'interface
            </label>
            <select
              value={profile.platformLanguage}
              onChange={(e) => setProfile({ ...profile, platformLanguage: e.target.value })}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
            >
              <option value="fr">Français (FR)</option>
              <option value="en">English (EN)</option>
            </select>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {savingProfile ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Mettre à jour le profil</span>
            </button>
          </div>
        </form>

        {/* Colonne 2: Changer le mot de passe */}
        <form
          onSubmit={handleUpdatePassword}
          className="p-5 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm h-fit"
        >
          <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Changer le mot de passe</h2>
              <p className="text-[11px] text-slate-500">
                Mettez à jour vos informations de sécurité
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Mot de passe actuel *
            </label>
            <input
              type="password"
              required
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
              }
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nouveau mot de passe *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Au moins 8 caractères, incluant lettres et chiffres.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Confirmer le nouveau mot de passe *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
              }
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingPassword}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {savingPassword ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <KeyRound className="w-4 h-4" />
              )}
              <span>Mettre à jour le mot de passe</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
