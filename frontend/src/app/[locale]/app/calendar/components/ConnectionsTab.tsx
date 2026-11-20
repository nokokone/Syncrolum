'use client';

import { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Video, Globe, Lock, ExternalLink, Loader2 } from 'lucide-react';

interface ConnectionItem {
  id: string;
  provider: string;
  isActive: boolean;
  accountEmail: string | null;
}

export function ConnectionsTab() {
  const [subTab, setSubTab] = useState<'CALENDARS' | 'VIDEO' | 'ORGANIC'>('CALENDARS');
  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [privateMode, setPrivateMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingPrivate, setSavingPrivate] = useState(false);

  const loadConnections = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/calendar-connections');
      if (res.ok) {
        const data = await res.json();
        setConnections(data.connections || []);
        setPrivateMode(data.privateMode ?? false);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadConnections();
  }, []);

  const handleToggleConnection = async (provider: string, isConnected: boolean) => {
    try {
      await fetch('/api/syncrolum/calendar-connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          isActive: isConnected,
          accountEmail: isConnected ? 'compte@exemple.com' : null,
        }),
      });
      void loadConnections();
    } catch {
      /* ignore */
    }
  };

  const handleSavePrivateMode = async () => {
    setSavingPrivate(true);
    try {
      await fetch('/api/syncrolum/calendar-connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ privateMode }),
      });
    } finally {
      setSavingPrivate(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-12 text-center text-ink-500">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-brand-600 mb-2" />
        Chargement des intégrations...
      </div>
    );
  }

  const isConnected = (p: string) => connections.some((c) => c.provider === p && c.isActive);

  return (
    <div className="space-y-6">
      {/* Sous-onglets Connections */}
      <div className="flex border-b border-ink-100 gap-6">
        <button
          type="button"
          onClick={() => setSubTab('CALENDARS')}
          className={`pb-3 text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
            subTab === 'CALENDARS'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <CalendarIcon className="h-4 w-4" /> Calendriers connectés
        </button>
        <button
          type="button"
          onClick={() => setSubTab('VIDEO')}
          className={`pb-3 text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
            subTab === 'VIDEO'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <Video className="h-4 w-4" /> Visioconférence
        </button>
        <button
          type="button"
          onClick={() => setSubTab('ORGANIC')}
          className={`pb-3 text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
            subTab === 'ORGANIC'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <Globe className="h-4 w-4" /> Google Organic Booking
        </button>
      </div>

      {/* Calendriers Connectés */}
      {subTab === 'CALENDARS' && (
        <div className="space-y-6 max-w-3xl">
          <div className="card p-6 sm:p-8 space-y-4">
            <h3 className="text-base font-bold text-ink-900">Calendriers externes</h3>
            <p className="text-xs text-ink-500 leading-relaxed">
              Synchronisez vos calendriers tiers pour bloquer automatiquement vos créneaux occupés
              et éviter toute double réservation.
            </p>

            <div className="divide-y divide-ink-100 pt-2">
              {/* Google Calendar */}
              <div className="py-4 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-ink-900">Google Calendar</h4>
                  <p className="text-xs text-ink-500">
                    Synchronisez vos rendez-vous Gmail et Workspace
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleToggleConnection('GOOGLE_CALENDAR', !isConnected('GOOGLE_CALENDAR'))
                  }
                  className={`btn text-xs py-1.5 px-4 ${
                    isConnected('GOOGLE_CALENDAR')
                      ? 'btn-secondary text-emerald-600'
                      : 'btn-primary'
                  }`}
                >
                  {isConnected('GOOGLE_CALENDAR') ? 'Connecté (Déconnecter)' : 'Connecter'}
                </button>
              </div>

              {/* Outlook */}
              <div className="py-4 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-ink-900">Outlook Calendar</h4>
                  <p className="text-xs text-ink-500">
                    Connectez vos calendriers Office 365, Live ou Hotmail
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleConnection('OUTLOOK', !isConnected('OUTLOOK'))}
                  className={`btn text-xs py-1.5 px-4 ${
                    isConnected('OUTLOOK') ? 'btn-secondary text-emerald-600' : 'btn-primary'
                  }`}
                >
                  {isConnected('OUTLOOK') ? 'Connecté (Déconnecter)' : 'Connecter'}
                </button>
              </div>

              {/* iCloud */}
              <div className="py-4 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-ink-900">iCloud Calendar</h4>
                  <p className="text-xs text-ink-500">
                    Synchronisez vos événements personnels Apple iCloud
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleConnection('ICLOUD', !isConnected('ICLOUD'))}
                  className={`btn text-xs py-1.5 px-4 ${
                    isConnected('ICLOUD') ? 'btn-secondary text-emerald-600' : 'btn-primary'
                  }`}
                >
                  {isConnected('ICLOUD') ? 'Connecté (Déconnecter)' : 'Connecter'}
                </button>
              </div>

              {/* Calendly */}
              <div className="py-4 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-ink-900">Calendly</h4>
                  <p className="text-xs text-ink-500">
                    Importez automatiquement vos réservations Calendly
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleConnection('CALENDLY', !isConnected('CALENDLY'))}
                  className={`btn text-xs py-1.5 px-4 ${
                    isConnected('CALENDLY') ? 'btn-secondary text-emerald-600' : 'btn-primary'
                  }`}
                >
                  {isConnected('CALENDLY') ? 'Connecté (Déconnecter)' : 'Connecter'}
                </button>
              </div>
            </div>
          </div>

          {/* Mode Privé */}
          <div className="card p-6 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-ink-100 text-ink-700 flex items-center justify-center shrink-0">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-ink-900">
                  Mode privé pour les événements synchronisés
                </h4>
                <p className="text-xs text-ink-500 mt-0.5">
                  Masquer les détails des événements tiers (les autres membres de l&apos;équipe
                  verront uniquement &quot;Occupé&quot;).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={privateMode}
                onChange={(e) => setPrivateMode(e.target.checked)}
                className="h-5 w-5 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
              />
              <button
                type="button"
                onClick={handleSavePrivateMode}
                disabled={savingPrivate}
                className="btn btn-secondary text-xs py-1 px-3"
              >
                {savingPrivate ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Visioconférence */}
      {subTab === 'VIDEO' && (
        <div className="card p-6 sm:p-8 space-y-4 max-w-3xl">
          <h3 className="text-base font-bold text-ink-900">Visioconférence automatique</h3>
          <p className="text-xs text-ink-500">
            Générez automatiquement des liens de visioconférence uniques pour chaque nouveau
            rendez-vous.
          </p>

          <div className="divide-y divide-ink-100 pt-2">
            <div className="py-4 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-ink-900">Google Meet</h4>
                <p className="text-xs text-ink-500">
                  Lien généré via votre compte Google Workspace
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleConnection('GOOGLE_MEET', !isConnected('GOOGLE_MEET'))}
                className="btn btn-secondary text-xs py-1.5 px-4"
              >
                {isConnected('GOOGLE_MEET') ? 'Actif' : 'Activer'}
              </button>
            </div>

            <div className="py-4 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-ink-900">Zoom</h4>
                <p className="text-xs text-ink-500">
                  Création automatique de salles de réunion Zoom
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleConnection('ZOOM', !isConnected('ZOOM'))}
                className="btn btn-primary text-xs py-1.5 px-4"
              >
                {isConnected('ZOOM') ? 'Connecté' : 'Connecter'}
              </button>
            </div>

            <div className="py-4 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-ink-900">Microsoft Teams</h4>
                <p className="text-xs text-ink-500">
                  Génération de liens d&apos;entretien Microsoft Teams
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleToggleConnection('MICROSOFT_TEAMS', !isConnected('MICROSOFT_TEAMS'))
                }
                className="btn btn-primary text-xs py-1.5 px-4"
              >
                {isConnected('MICROSOFT_TEAMS') ? 'Connecté' : 'Connecter'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Organic Booking */}
      {subTab === 'ORGANIC' && (
        <div className="card p-6 sm:p-8 space-y-4 max-w-3xl">
          <h3 className="text-base font-bold text-ink-900">Google Organic Booking</h3>
          <p className="text-xs text-ink-500 leading-relaxed">
            Permettez aux prospects de réserver vos rendez-vous directement depuis la recherche
            Google et Google Maps via votre profil Google Business.
          </p>

          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between gap-4 mt-4">
            <div>
              <p className="text-xs font-semibold text-blue-900">Compte Google non connecté</p>
              <p className="text-xs text-blue-700 mt-0.5">
                Liez votre compte Google pour synchroniser vos profils d&apos;entreprise et vos
                services.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary text-xs py-1.5 px-4 flex items-center gap-1"
            >
              Connecter <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
