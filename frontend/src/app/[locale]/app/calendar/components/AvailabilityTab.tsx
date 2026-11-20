'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, Clock, Globe, Calendar as CalendarIcon, Loader2, Save } from 'lucide-react';

interface DayConfig {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

interface OverrideConfig {
  date: string;
  isUnavailable: boolean;
  startTime?: string | null;
  endTime?: string | null;
}

interface ScheduleData {
  id: string;
  name: string;
  timezone: string;
  isDefault: boolean;
  days: DayConfig[];
  overrides: OverrideConfig[];
  _count?: { calendars: number };
}

const DAY_NAMES = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

export function AvailabilityTab() {
  const [, setSchedules] = useState<ScheduleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeScheduleId, setActiveScheduleId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Édition locale
  const [scheduleName, setScheduleName] = useState('Heures de travail');
  const [timezone, setTimezone] = useState('Africa/Abidjan');
  const [days, setDays] = useState<DayConfig[]>([
    { dayOfWeek: 0, startTime: '08:00', endTime: '17:00', isActive: false },
    { dayOfWeek: 1, startTime: '08:00', endTime: '17:00', isActive: true },
    { dayOfWeek: 2, startTime: '08:00', endTime: '19:00', isActive: true },
    { dayOfWeek: 3, startTime: '08:00', endTime: '17:00', isActive: true },
    { dayOfWeek: 4, startTime: '08:00', endTime: '17:00', isActive: true },
    { dayOfWeek: 5, startTime: '08:00', endTime: '17:00', isActive: true },
    { dayOfWeek: 6, startTime: '08:00', endTime: '17:00', isActive: false },
  ]);
  const [overrides, setOverrides] = useState<OverrideConfig[]>([]);

  // Modal ajout override
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideDate, setOverrideDate] = useState('');
  const [overrideUnavailable, setOverrideUnavailable] = useState(true);

  const loadSchedules = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/calendar-schedules');
      if (res.ok) {
        const data = await res.json();
        setSchedules(data.items || []);
        if (data.items?.length > 0) {
          const first = data.items[0];
          setActiveScheduleId(first.id);
          setScheduleName(first.name);
          setTimezone(first.timezone);
          if (first.days?.length > 0) {
            setDays(first.days);
          }
          if (first.overrides?.length > 0) {
            setOverrides(first.overrides);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSchedules();
  }, []);

  const handleDayToggle = (dayOfWeek: number) => {
    setDays((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, isActive: !d.isActive } : d)),
    );
  };

  const handleTimeChange = (dayOfWeek: number, field: 'startTime' | 'endTime', value: string) => {
    setDays((prev) => prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, [field]: value } : d)));
  };

  const handleAddOverride = () => {
    if (!overrideDate) return;
    setOverrides((prev) => [
      ...prev,
      {
        date: overrideDate,
        isUnavailable: overrideUnavailable,
        startTime: overrideUnavailable ? null : '09:00',
        endTime: overrideUnavailable ? null : '15:00',
      },
    ]);
    setShowOverrideModal(false);
    setOverrideDate('');
  };

  const handleSaveSchedule = async () => {
    setSaving(true);
    try {
      await fetch('/api/syncrolum/calendar-schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeScheduleId || undefined,
          name: scheduleName,
          timezone,
          isDefault: true,
          days,
          overrides,
        }),
      });
      void loadSchedules();
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-12 text-center text-ink-500">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-brand-600 mb-2" />
        Chargement des plages de disponibilité...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête Disponibilité */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink-900">Horaires et disponibilités</h2>
          <p className="mt-1 text-xs text-ink-500">
            Les plages horaires centralisées définissent quand vous êtes disponible pour vos
            rendez-vous.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveSchedule}
          disabled={saving}
          className="btn btn-primary text-xs py-2 px-4 flex items-center gap-1.5"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Enregistrer les modifications
        </button>
      </div>

      {/* Barre de configuration de la plage horaire active */}
      <div className="card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <input
              type="text"
              value={scheduleName}
              onChange={(e) => setScheduleName(e.target.value)}
              className="text-base font-bold text-ink-900 bg-transparent border-b border-dashed border-ink-300 focus:border-brand-600 focus:outline-none"
            />
            <p className="text-xs text-ink-500 mt-0.5">Plage horaire par défaut</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-ink-400" />
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="select text-xs py-1.5"
          >
            <option value="Africa/Abidjan">GMT+00:00 Africa/Abidjan (MST/GMT)</option>
            <option value="Africa/Lagos">GMT+01:00 Africa/Lagos</option>
            <option value="Europe/Paris">GMT+01:00 Europe/Paris</option>
            <option value="America/Phoenix">GMT-07:00 America/Phoenix</option>
          </select>
        </div>
      </div>

      {/* 2 Colonnes : Heures hebdomadaires vs Heures spécifiques (Overrides) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Colonne Gauche : Heures hebdomadaires */}
        <div className="lg:col-span-7 card p-6 space-y-4">
          <h3 className="text-sm font-bold text-ink-900">Heures de travail hebdomadaires</h3>
          <p className="text-xs text-ink-500">
            Cochez les jours ouvrés et configurez vos heures de début et de fin.
          </p>

          <div className="space-y-3 pt-2">
            {days.map((d) => (
              <div
                key={d.dayOfWeek}
                className={`p-3 rounded-xl border flex items-center justify-between transition ${
                  d.isActive
                    ? 'border-ink-200 bg-white'
                    : 'border-ink-100 bg-ink-50/40 text-ink-400'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={d.isActive}
                    onChange={() => handleDayToggle(d.dayOfWeek)}
                    className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span
                    className={`text-xs font-bold w-12 ${d.isActive ? 'text-ink-900' : 'text-ink-400'}`}
                  >
                    {DAY_NAMES[d.dayOfWeek]}
                  </span>
                </div>

                {d.isActive ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={d.startTime}
                      onChange={(e) => handleTimeChange(d.dayOfWeek, 'startTime', e.target.value)}
                      className="input text-xs py-1 px-2 w-24 text-center"
                    />
                    <span className="text-xs text-ink-400">à</span>
                    <input
                      type="time"
                      value={d.endTime}
                      onChange={(e) => handleTimeChange(d.dayOfWeek, 'endTime', e.target.value)}
                      className="input text-xs py-1 px-2 w-24 text-center"
                    />
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-ink-400">Indisponible</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Colonne Droite : Dates spécifiques / Congés */}
        <div className="lg:col-span-5 card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-ink-900">Dates spécifiques & Congés</h3>
              <p className="text-xs text-ink-500">
                Remplacez vos horaires habituels pour des dates particulières.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowOverrideModal(true)}
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> + Date
            </button>
          </div>

          {overrides.length === 0 ? (
            <div className="p-8 text-center bg-ink-50/50 rounded-2xl border border-dashed border-ink-200">
              <CalendarIcon className="mx-auto h-8 w-8 text-ink-300 mb-2" />
              <p className="text-xs font-semibold text-ink-700">Aucune date spécifique ajoutée</p>
              <p className="mt-1 text-[11px] text-ink-400 max-w-xs mx-auto">
                Vous pouvez marquer des jours fériés ou des disponibilités exceptionnelles.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {overrides.map((ov, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-ink-100 bg-white flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-ink-900">{ov.date}</span>
                    <p className="text-[11px] text-ink-500">
                      {ov.isUnavailable
                        ? 'Indisponible toute la journée'
                        : `${ov.startTime} - ${ov.endTime}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOverrides((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1 text-ink-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal Ajout Override */}
      {showOverrideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 backdrop-blur-xs p-4">
          <div className="card w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-ink-900">Ajouter une date spécifique</h3>
            <div>
              <label className="text-xs font-medium text-ink-600">Date concernée</label>
              <input
                type="date"
                value={overrideDate}
                onChange={(e) => setOverrideDate(e.target.value)}
                className="mt-1 input text-sm w-full"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-ink-700 cursor-pointer">
              <input
                type="checkbox"
                checked={overrideUnavailable}
                onChange={(e) => setOverrideUnavailable(e.target.checked)}
                className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
              />
              <span>Marquer comme totalement indisponible (congé / jour férié)</span>
            </label>
            <div className="pt-4 border-t border-ink-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowOverrideModal(false)}
                className="btn btn-secondary text-xs"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleAddOverride}
                disabled={!overrideDate}
                className="btn btn-primary text-xs"
              >
                Ajouter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
