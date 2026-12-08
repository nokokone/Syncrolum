'use client';

import { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Calendar as CalendarIcon,
  Loader2,
  Info,
  Copy,
  Pencil,
  X,
  Check,
} from 'lucide-react';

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

const DAYS_ORDER = [
  { dayOfWeek: 0, label: 'Sun' },
  { dayOfWeek: 1, label: 'Mon' },
  { dayOfWeek: 2, label: 'Tue' },
  { dayOfWeek: 3, label: 'Wed' },
  { dayOfWeek: 4, label: 'Thu' },
  { dayOfWeek: 5, label: 'Fri' },
  { dayOfWeek: 6, label: 'Sat' },
];

export function AvailabilityTab() {
  const [, setSchedules] = useState<ScheduleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeScheduleId, setActiveScheduleId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showBanner, setShowBanner] = useState(true);
  const [selectedStaff, setSelectedStaff] = useState('me');

  // Configuration locale du planning
  const [scheduleName, setScheduleName] = useState('Work Hours');
  const [timezone, setTimezone] = useState('GMT-07:00 America/Phoenix (MST)');
  const [activeCalendarsCount, setActiveCalendarsCount] = useState(2);
  const [days, setDays] = useState<DayConfig[]>([
    { dayOfWeek: 0, startTime: '08:00', endTime: '17:00', isActive: false },
    { dayOfWeek: 1, startTime: '08:00', endTime: '17:00', isActive: false },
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
          setScheduleName(first.name || 'Work Hours');
          if (first.timezone) setTimezone(first.timezone);
          if (first.days?.length > 0) {
            setDays(first.days);
          }
          if (first.overrides?.length > 0) {
            setOverrides(first.overrides);
          }
          if (first._count?.calendars !== undefined) {
            setActiveCalendarsCount(first._count.calendars);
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

  const handleCopyDayToAll = (sourceDayOfWeek: number) => {
    const source = days.find((d) => d.dayOfWeek === sourceDayOfWeek);
    if (!source) return;
    setDays((prev) =>
      prev.map((d) =>
        d.dayOfWeek === 0 || d.dayOfWeek === 6
          ? d // ne pas écraser le weekend automatiquement
          : { ...d, startTime: source.startTime, endTime: source.endTime, isActive: true },
      ),
    );
  };

  const handleAddOverride = () => {
    if (!overrideDate) return;
    setOverrides((prev) => [
      ...prev,
      {
        date: overrideDate,
        isUnavailable: overrideUnavailable,
        startTime: overrideUnavailable ? null : '09:00',
        endTime: overrideUnavailable ? null : '17:00',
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
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      void loadSchedules();
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-12 text-center text-[#6E7A74]">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#0E1512] mb-2" />
        Loading availability schedules...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top Banner conforme capture 6 & 7 */}
      {showBanner && (
        <div className="p-3.5 rounded-xl bg-[#FAF8F4]/70 border border-blue-100 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-[#0E1512]">
            <span className="font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-md text-[11px]">
              New
            </span>
            <span>Simplify your availability with schedules!</span>
            <button
              type="button"
              onClick={() => alert('Guide des horaires centralisés Syncrolum.')}
              className="text-[#0E1512] hover:text-[#0B5D35] font-semibold underline underline-offset-2"
            >
              Learn more
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            className="text-[#6E7A74] hover:text-[#4A5550] p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Staff Selector & Save changes Button (conforme capture 6) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#0E1512]">Schedules</h2>
          <p className="text-xs text-[#6E7A74] mt-0.5">
            Schedules let you manage availability centrally and apply it across multiple calendars
          </p>
          <div className="flex items-center gap-2 mt-3">
            <div className="h-6 w-6 rounded-full bg-[#1FD67A]/20 text-[#0B5D35] font-bold text-[10px] flex items-center justify-center">
              KN
            </div>
            <select
              value={selectedStaff}
              onChange={(e) => setSelectedStaff(e.target.value)}
              className="select text-xs py-1 pl-2 pr-7 font-medium text-[#0E1512] border-[#E3DDD2] bg-white"
            >
              <option value="me">Kone Noko (Moi)</option>
              <option value="team">Équipe Syncrolum</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {savedSuccess && (
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <Check className="h-3.5 w-3.5" /> Saved
            </span>
          )}
          <button
            type="button"
            onClick={handleSaveSchedule}
            disabled={saving}
            className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs py-2 px-5 font-semibold"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save changes'}
          </button>
        </div>
      </div>

      {/* Schedule Tabs & Details (Work Hours Default + Create schedule) */}
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3DDD2] pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="px-3 py-1.5 rounded-lg bg-[#1FD67A]/15 text-[#0B5D35] text-xs font-bold border border-[#1FD67A]/30 flex items-center gap-1.5"
            >
              <span>{scheduleName}</span>
              <span className="text-[10px] font-medium text-[#6E7A74]">Default</span>
            </button>
            <button
              type="button"
              onClick={() => alert('Création d’un planning secondaire')}
              className="text-xs font-semibold text-[#0E1512] hover:text-[#0B5D35] flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> Create schedule
            </button>
          </div>

          <div className="flex items-center gap-2 text-[#6E7A74]">
            <button
              type="button"
              onClick={() => {
                const name = prompt('Rename schedule:', scheduleName);
                if (name) setScheduleName(name);
              }}
              title="Edit schedule name"
              className="p-1 hover:text-[#0E1512] rounded transition"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => alert('Schedule duplicated.')}
              title="Duplicate schedule"
              className="p-1 hover:text-[#0E1512] rounded transition"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => alert('Default schedule cannot be deleted.')}
              title="Delete schedule"
              className="p-1 hover:text-rose-600 rounded transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Active on & Timezone Dropdowns (conforme capture 6) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-[#0E1512] flex items-center gap-1 mb-1">
              Active on <Info className="h-3 w-3 text-[#6E7A74]" />
            </label>
            <select
              value={activeCalendarsCount}
              onChange={(e) => setActiveCalendarsCount(parseInt(e.target.value, 10))}
              className="select text-xs w-full font-medium"
            >
              <option value={2}>2 calendars</option>
              <option value={1}>1 calendar</option>
              <option value={5}>All calendars</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0E1512] flex items-center gap-1 mb-1">
              Timezone <Info className="h-3 w-3 text-[#6E7A74]" />
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="select text-xs w-full font-medium"
            >
              <option value="GMT-07:00 America/Phoenix (MST)">
                GMT-07:00 America/Phoenix (MST)
              </option>
              <option value="GMT+00:00 Africa/Abidjan">GMT+00:00 Africa/Abidjan (MST/GMT)</option>
              <option value="GMT+01:00 Europe/Paris">GMT+01:00 Europe/Paris (CET)</option>
            </select>
          </div>
        </div>

        {/* 2 Colonnes : Weekly working hours vs Date specific hours */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
          {/* Colonne Gauche : Weekly working hours */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#0E1512]">Weekly working hours</h3>
              <p className="text-xs text-[#6E7A74] mt-0.5">
                Set working days and hours here to determine when availability appears on calendars
              </p>
            </div>

            <div className="space-y-3 pt-2">
              {DAYS_ORDER.map(({ dayOfWeek, label }) => {
                const day = days.find((d) => d.dayOfWeek === dayOfWeek) || {
                  dayOfWeek,
                  startTime: '08:00',
                  endTime: '17:00',
                  isActive: false,
                };

                return (
                  <div key={dayOfWeek} className="flex items-center gap-3 text-xs">
                    {/* Checkbox + Day Label */}
                    <div className="flex items-center gap-2.5 w-20 shrink-0">
                      <input
                        type="checkbox"
                        checked={day.isActive}
                        onChange={() => handleDayToggle(dayOfWeek)}
                        className="h-4 w-4 rounded border-[#E3DDD2] text-[#0E1512] focus:ring-[#1FD67A]/20"
                      />
                      <span
                        className={`font-semibold ${day.isActive ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`}
                      >
                        {label}
                      </span>
                    </div>

                    {day.isActive ? (
                      <div className="flex items-center gap-2 flex-wrap flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-[#6E7A74]">Start time</span>
                          <input
                            type="time"
                            value={day.startTime}
                            onChange={(e) =>
                              handleTimeChange(dayOfWeek, 'startTime', e.target.value)
                            }
                            className="input text-xs py-1 px-2 w-24 text-center font-medium"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-[#6E7A74]">End time</span>
                          <input
                            type="time"
                            value={day.endTime}
                            onChange={(e) => handleTimeChange(dayOfWeek, 'endTime', e.target.value)}
                            className="input text-xs py-1 px-2 w-24 text-center font-medium"
                          />
                        </div>

                        {/* Actions boutons : Add interval (+), Duplicate to other days (copy), Delete (trash) */}
                        <div className="flex items-center gap-1 text-[#6E7A74] ml-auto">
                          <button
                            type="button"
                            onClick={() =>
                              alert('Ajout d’une 2nde plage horaire dans la même journée.')
                            }
                            title="Add interval"
                            className="p-1 hover:text-[#0E1512] transition"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyDayToAll(dayOfWeek)}
                            title="Copy to all active days"
                            className="p-1 hover:text-[#0E1512] transition"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDayToggle(dayOfWeek)}
                            title="Make unavailable"
                            className="p-1 hover:text-rose-600 transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-[#6E7A74] font-medium italic">Unavailable</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Colonne Droite : Date specific hours */}
          <div className="lg:col-span-5 space-y-4 border-l border-[#E3DDD2] lg:pl-8">
            <div>
              <h3 className="text-sm font-bold text-[#0E1512]">Date specific hours</h3>
              <p className="text-xs text-[#6E7A74] mt-0.5">
                Override weekly hours by marking availability/unavailability for specific dates.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowOverrideModal(true)}
              className="btn bg-white hover:bg-[#FAF8F4] text-[#0E1512] font-medium border border-[#E3DDD2] px-3 py-1.5 rounded-[10px] text-xs transition cursor-pointer text-xs py-1.5 px-3 flex items-center gap-1.5 w-full justify-center"
            >
              <Plus className="h-3.5 w-3.5 text-[#4A5550]" /> Add date specific hours
            </button>

            {overrides.length === 0 ? (
              <div className="p-8 text-center bg-[#FAF8F4]/50 rounded-2xl border border-dashed border-[#E3DDD2] mt-4 space-y-2">
                <div className="mx-auto h-16 w-16 rounded-full bg-[#FAF8F4] text-[#0E1512] flex items-center justify-center">
                  <CalendarIcon className="h-8 w-8 text-[#0E1512]" />
                </div>
                <h4 className="text-xs font-bold text-[#0E1512]">No date specific time added</h4>
                <p className="text-[11px] text-[#6E7A74] max-w-xs mx-auto">
                  You can add/remove specific date and time to your availability.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pt-2">
                {overrides.map((ov, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-[#E3DDD2] bg-white flex items-center justify-between text-xs shadow-2xs"
                  >
                    <div>
                      <span className="font-bold text-[#0E1512]">{ov.date}</span>
                      <p className="text-[11px] text-[#6E7A74]">
                        {ov.isUnavailable
                          ? 'Unavailable all day'
                          : `${ov.startTime} - ${ov.endTime}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOverrides((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-[#6E7A74] hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Ajout Date Spécifique */}
      {showOverrideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/60 backdrop-blur-xs p-4">
          <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0E1512]">Add date specific hours</h3>
            <div>
              <label className="text-xs font-medium text-[#4A5550]">Select Date</label>
              <input
                type="date"
                value={overrideDate}
                onChange={(e) => setOverrideDate(e.target.value)}
                className="mt-1 input text-sm w-full"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[#0E1512] cursor-pointer">
              <input
                type="checkbox"
                checked={overrideUnavailable}
                onChange={(e) => setOverrideUnavailable(e.target.checked)}
                className="h-4 w-4 rounded border-[#E3DDD2] text-[#0E1512] focus:ring-[#1FD67A]/20"
              />
              <span>Mark as totally unavailable (Vacation / Holiday)</span>
            </label>
            <div className="pt-4 border-t border-[#E3DDD2] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowOverrideModal(false)}
                className="btn bg-white hover:bg-[#FAF8F4] text-[#0E1512] font-medium border border-[#E3DDD2] px-3 py-1.5 rounded-[10px] text-xs transition cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddOverride}
                disabled={!overrideDate}
                className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
