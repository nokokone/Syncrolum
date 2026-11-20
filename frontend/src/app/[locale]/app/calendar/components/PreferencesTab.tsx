'use client';

import { useState, useEffect } from 'react';
import { Save, Check, Loader2 } from 'lucide-react';

interface PreferencesTabProps {
  onSaved?: () => void;
}

export function PreferencesTab({ onSaved }: PreferencesTabProps) {
  const [subTab, setSubTab] = useState<'MY' | 'ACCOUNT'>('MY');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // My preferences
  const [meetingLocation, setMeetingLocation] = useState('CUSTOM');
  const [customMeetingLocation, setCustomMeetingLocation] = useState(
    'Google Meet ou Lien WhatsApp',
  );
  const [userTimezone, setUserTimezone] = useState('Africa/Abidjan');

  // Account preferences
  const [weekStartsOn, setWeekStartsOn] = useState<'SUNDAY' | 'MONDAY'>('SUNDAY');
  const [serviceMenuEnabled, setServiceMenuEnabled] = useState(true);
  const [roomsEnabled, setRoomsEnabled] = useState(false);
  const [equipmentEnabled, setEquipmentEnabled] = useState(false);
  const [widgetLanguage, setWidgetLanguage] = useState('fr');
  const [timeFormat, setTimeFormat] = useState<'12H' | '24H'>('24H');

  useEffect(() => {
    async function loadPrefs() {
      try {
        setLoading(true);
        const res = await fetch('/api/syncrolum/calendar-preferences');
        if (res.ok) {
          const data = await res.json();
          if (data.accountPreferences) {
            setWeekStartsOn(data.accountPreferences.weekStartsOn || 'SUNDAY');
            setServiceMenuEnabled(data.accountPreferences.serviceMenuEnabled ?? true);
            setRoomsEnabled(data.accountPreferences.roomsEnabled ?? false);
            setEquipmentEnabled(data.accountPreferences.equipmentEnabled ?? false);
            setWidgetLanguage(data.accountPreferences.widgetLanguage || 'fr');
            setTimeFormat(data.accountPreferences.timeFormat || '24H');
          }
          if (data.userPreferences) {
            setMeetingLocation(data.userPreferences.meetingLocation || 'CUSTOM');
            setCustomMeetingLocation(data.userPreferences.customMeetingLocation || '');
            setUserTimezone(data.userPreferences.userTimezone || 'Africa/Abidjan');
          }
        }
      } finally {
        setLoading(false);
      }
    }
    void loadPrefs();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/syncrolum/calendar-preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekStartsOn,
          serviceMenuEnabled,
          roomsEnabled,
          equipmentEnabled,
          widgetLanguage,
          timeFormat,
          meetingLocation,
          customMeetingLocation,
          userTimezone,
        }),
      });

      if (res.ok) {
        setSuccessMessage('Préférences enregistrées avec succès.');
        setTimeout(() => setSuccessMessage(null), 3000);
        onSaved?.();
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-12 text-center text-ink-500">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-brand-600 mb-2" />
        Chargement des préférences...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sous-onglets de navigation */}
      <div className="flex border-b border-ink-100 gap-6">
        <button
          type="button"
          onClick={() => setSubTab('MY')}
          className={`pb-3 text-sm font-bold border-b-2 transition ${
            subTab === 'MY'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          Mes préférences
        </button>
        <button
          type="button"
          onClick={() => setSubTab('ACCOUNT')}
          className={`pb-3 text-sm font-bold border-b-2 transition ${
            subTab === 'ACCOUNT'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          Préférences du compte
        </button>
      </div>

      {successMessage && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-600" />
          {successMessage}
        </div>
      )}

      {/* Mes préférences */}
      {subTab === 'MY' && (
        <div className="card p-6 sm:p-8 space-y-8 max-w-3xl">
          <div>
            <h2 className="text-base font-bold text-ink-900">Préférences utilisateur</h2>
            <p className="mt-1 text-xs text-ink-500">
              Définissez vos options de réunion et votre fuseau horaire personnel.
            </p>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div>
                <label className="text-sm font-semibold text-ink-800">
                  Options de planification
                </label>
              </div>
              <div className="md:col-span-2 space-y-4">
                <div>
                  <label className="text-xs font-medium text-ink-600">Lieu de la réunion</label>
                  <select
                    value={meetingLocation}
                    onChange={(e) => setMeetingLocation(e.target.value)}
                    className="mt-1 select text-sm w-full"
                  >
                    <option value="CUSTOM">Personnalisé (Custom)</option>
                    <option value="ZOOM">Zoom</option>
                    <option value="GOOGLE_MEET">Google Meet</option>
                    <option value="PHONE">Appel téléphonique</option>
                    <option value="FULL_ADDRESS">Adresse physique complète</option>
                    <option value="TEAMS">Microsoft Teams</option>
                  </select>
                </div>

                {meetingLocation === 'CUSTOM' && (
                  <div>
                    <label className="text-xs font-medium text-ink-600">
                      Lieu personnalisé ou instructions
                    </label>
                    <input
                      type="text"
                      value={customMeetingLocation}
                      onChange={(e) => setCustomMeetingLocation(e.target.value)}
                      placeholder="Ex: Lien WhatsApp https://wa.me/... ou adresse"
                      className="mt-1 input text-sm w-full"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start pt-6 border-t border-ink-100">
              <div>
                <label className="text-sm font-semibold text-ink-800">
                  Affichage de l&apos;agenda
                </label>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-xs font-medium text-ink-600">Fuseau horaire</label>
                <select
                  value={userTimezone}
                  onChange={(e) => setUserTimezone(e.target.value)}
                  className="select text-sm w-full"
                >
                  <option value="Africa/Abidjan">
                    GMT+00:00 Africa/Abidjan (Abidjan, Dakar, Bamako)
                  </option>
                  <option value="Africa/Lagos">GMT+01:00 Africa/Lagos (Lagos, Douala)</option>
                  <option value="Europe/Paris">GMT+01:00 Europe/Paris (Paris, Bruxelles)</option>
                  <option value="America/Phoenix">GMT-07:00 America/Phoenix (MST)</option>
                  <option value="America/New_York">GMT-05:00 America/New_York (EST)</option>
                </select>
                <p className="text-xs text-ink-400 leading-relaxed">
                  Ce fuseau horaire sera utilisé pour afficher l&apos;heure de vos rendez-vous dans
                  l&apos;application et dans vos notifications email.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-ink-100 flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn btn-primary text-xs py-2 px-5 flex items-center gap-1.5"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Enregistrer les préférences
            </button>
          </div>
        </div>
      )}

      {/* Préférences du compte */}
      {subTab === 'ACCOUNT' && (
        <div className="card p-6 sm:p-8 space-y-8 max-w-3xl">
          <div>
            <h2 className="text-base font-bold text-ink-900">Préférences de l&apos;application</h2>
            <p className="mt-1 text-xs text-ink-500">
              Paramètres globaux appliqués à l&apos;organisation et au widget public.
            </p>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div>
                <label className="text-sm font-semibold text-ink-800">Options de vue</label>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-medium text-ink-600">La semaine commence le</label>
                <select
                  value={weekStartsOn}
                  onChange={(e) => setWeekStartsOn(e.target.value as 'SUNDAY' | 'MONDAY')}
                  className="mt-1 select text-sm w-full"
                >
                  <option value="SUNDAY">Dimanche (Sunday)</option>
                  <option value="MONDAY">Lundi (Monday)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start pt-6 border-t border-ink-100">
              <div>
                <label className="text-sm font-semibold text-ink-800">Modules de services</label>
                <p className="text-xs text-ink-400 mt-1">
                  Activez les modules nécessaires à votre activité.
                </p>
              </div>
              <div className="md:col-span-2 space-y-3">
                <label className="flex items-center justify-between p-3 rounded-xl border border-ink-100 hover:bg-ink-50/50 cursor-pointer">
                  <div>
                    <span className="text-sm font-medium text-ink-800">Menu de services</span>
                    <p className="text-xs text-ink-500">
                      Permet de grouper plusieurs calendriers en catalogue
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={serviceMenuEnabled}
                    onChange={(e) => setServiceMenuEnabled(e.target.checked)}
                    className="toggle rounded border-ink-300 text-brand-600 focus:ring-brand-500 h-5 w-5"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl border border-ink-100 hover:bg-ink-50/50 cursor-pointer">
                  <div>
                    <span className="text-sm font-medium text-ink-800">Salles (Rooms)</span>
                    <p className="text-xs text-ink-500">
                      Gestion de la capacité physique des locaux
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={roomsEnabled}
                    onChange={(e) => setRoomsEnabled(e.target.checked)}
                    className="toggle rounded border-ink-300 text-brand-600 focus:ring-brand-500 h-5 w-5"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl border border-ink-100 hover:bg-ink-50/50 cursor-pointer">
                  <div>
                    <span className="text-sm font-medium text-ink-800">
                      Équipements (Equipment)
                    </span>
                    <p className="text-xs text-ink-500">
                      Gestion des quantités et appareils en service
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={equipmentEnabled}
                    onChange={(e) => setEquipmentEnabled(e.target.checked)}
                    className="toggle rounded border-ink-300 text-brand-600 focus:ring-brand-500 h-5 w-5"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start pt-6 border-t border-ink-100">
              <div>
                <label className="text-sm font-semibold text-ink-800">Widget public</label>
              </div>
              <div className="md:col-span-2 space-y-4">
                <div>
                  <label className="text-xs font-medium text-ink-600">Langue par défaut</label>
                  <select
                    value={widgetLanguage}
                    onChange={(e) => setWidgetLanguage(e.target.value)}
                    className="mt-1 select text-sm w-full"
                  >
                    <option value="fr">Français</option>
                    <option value="en">English</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-ink-600">Format de l&apos;heure</label>
                  <select
                    value={timeFormat}
                    onChange={(e) => setTimeFormat(e.target.value as '12H' | '24H')}
                    className="mt-1 select text-sm w-full"
                  >
                    <option value="24H">Format 24 Heures (14:30)</option>
                    <option value="12H">Format 12 Heures (02:30 PM)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-ink-100 flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn btn-primary text-xs py-2 px-5 flex items-center gap-1.5"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Enregistrer les préférences du compte
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
