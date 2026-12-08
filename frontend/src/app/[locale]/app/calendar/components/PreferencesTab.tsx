'use client';

import { useState, useEffect } from 'react';
import { Check, Loader2 } from 'lucide-react';

interface PreferencesTabProps {
  onSaved?: () => void;
}

export function PreferencesTab({ onSaved }: PreferencesTabProps) {
  const [subTab, setSubTab] = useState<'MY' | 'ACCOUNT'>('MY');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // My preferences (conforme captures 5 & 9)
  const [meetingLocation, setMeetingLocation] = useState('Custom');
  const [customMeetingLocation, setCustomMeetingLocation] = useState('Meeting location');
  const [userTimezone, setUserTimezone] = useState('Business timezone');

  // Account preferences (conforme capture 8)
  const [weekStartsOn, setWeekStartsOn] = useState<'Sunday' | 'Monday'>('Sunday');
  const [serviceMenuEnabled, setServiceMenuEnabled] = useState(true);
  const [roomsEnabled, setRoomsEnabled] = useState(true);
  const [equipmentEnabled, setEquipmentEnabled] = useState(true);
  const [widgetLanguage, setWidgetLanguage] = useState('English');
  const [timeFormat, setTimeFormat] = useState('1:30 PM');

  useEffect(() => {
    async function loadPrefs() {
      try {
        setLoading(true);
        const res = await fetch('/api/syncrolum/calendar-preferences');
        if (res.ok) {
          const data = await res.json();
          if (data.accountPreferences) {
            setWeekStartsOn(
              data.accountPreferences.weekStartsOn === 'MONDAY' ? 'Monday' : 'Sunday',
            );
            setServiceMenuEnabled(data.accountPreferences.serviceMenuEnabled ?? true);
            setRoomsEnabled(data.accountPreferences.roomsEnabled ?? true);
            setEquipmentEnabled(data.accountPreferences.equipmentEnabled ?? true);
            setWidgetLanguage(
              data.accountPreferences.widgetLanguage === 'fr' ? 'Français' : 'English',
            );
            setTimeFormat(data.accountPreferences.timeFormat === '24H' ? '13:30' : '1:30 PM');
          }
          if (data.userPreferences) {
            setMeetingLocation(data.userPreferences.meetingLocation || 'Custom');
            setCustomMeetingLocation(
              data.userPreferences.customMeetingLocation || 'Meeting location',
            );
            setUserTimezone(data.userPreferences.userTimezone || 'Business timezone');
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
          weekStartsOn: weekStartsOn.toUpperCase(),
          serviceMenuEnabled,
          roomsEnabled,
          equipmentEnabled,
          widgetLanguage: widgetLanguage === 'Français' ? 'fr' : 'en',
          timeFormat: timeFormat === '13:30' ? '24H' : '12H',
          meetingLocation,
          customMeetingLocation,
          userTimezone,
        }),
      });

      if (res.ok) {
        setSuccessMessage('Preferences saved successfully.');
        setTimeout(() => setSuccessMessage(null), 3000);
        onSaved?.();
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-12 text-center text-[#6E7A74]">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#0E1512] mb-2" />
        Loading preferences...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Sub-tabs Preferences */}
      <div className="flex border-b border-[#E3DDD2] gap-8">
        <button
          type="button"
          onClick={() => setSubTab('MY')}
          className={`pb-3 text-sm font-semibold border-b-2 transition ${
            subTab === 'MY'
              ? 'border-[#0E1512] text-[#0E1512] font-semibold'
              : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
          }`}
        >
          My preference
        </button>
        <button
          type="button"
          onClick={() => setSubTab('ACCOUNT')}
          className={`pb-3 text-sm font-semibold border-b-2 transition ${
            subTab === 'ACCOUNT'
              ? 'border-[#0E1512] text-[#0E1512] font-semibold'
              : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
          }`}
        >
          Account preference
        </button>
      </div>

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
          {successMessage}
        </div>
      )}

      {/* MY PREFERENCE (conforme captures 5 & 9) */}
      {subTab === 'MY' && (
        <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-6 sm:p-8 space-y-8">
          <div>
            <h2 className="text-base font-bold text-[#0E1512]">User preferences</h2>
            <p className="mt-0.5 text-xs text-[#6E7A74]">Set your preferences for your account.</p>
          </div>

          <div className="space-y-6 pt-2">
            {/* Scheduling options */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start border-b border-[#E3DDD2] pb-6">
              <div>
                <label className="text-xs font-semibold text-[#0E1512]">Scheduling options</label>
              </div>
              <div className="md:col-span-2 space-y-4">
                <div>
                  <label className="text-xs text-[#4A5550] block mb-1">Meeting location</label>
                  <select
                    value={meetingLocation}
                    onChange={(e) => setMeetingLocation(e.target.value)}
                    className="select text-sm w-full font-medium"
                  >
                    <option value="Custom">Custom</option>
                    <option value="Zoom">Zoom</option>
                    <option value="Google Meet">Google Meet</option>
                    <option value="Phone">Phone</option>
                    <option value="Full address">Full address</option>
                    <option value="Microsoft Teams">Microsoft Teams</option>
                  </select>
                </div>

                {meetingLocation === 'Custom' && (
                  <div>
                    <label className="text-xs text-[#4A5550] block mb-1">
                      Custom meeting location
                    </label>
                    <input
                      type="text"
                      value={customMeetingLocation}
                      onChange={(e) => setCustomMeetingLocation(e.target.value)}
                      placeholder="Meeting location"
                      className="input text-sm w-full"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* View appointments in Timezone */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start border-b border-[#E3DDD2] pb-6">
              <div>
                <label className="text-xs font-semibold text-[#0E1512]">View appointments in</label>
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-xs text-[#4A5550] block">Timezone</label>
                <select
                  value={userTimezone}
                  onChange={(e) => setUserTimezone(e.target.value)}
                  className="select text-sm w-full font-medium"
                >
                  <option value="Business timezone">Business timezone</option>
                  <option value="Africa/Abidjan">GMT+00:00 Africa/Abidjan (MST/GMT)</option>
                  <option value="Africa/Dakar">GMT+00:00 Africa/Dakar</option>
                  <option value="America/Phoenix">GMT-07:00 America/Phoenix (MST)</option>
                  <option value="Europe/Paris">GMT+01:00 Europe/Paris (CET)</option>
                </select>
                <p className="text-xs text-[#6E7A74] leading-relaxed pt-1">
                  We&apos;ll use this timezone to display appointment times throughout the app and
                  in your appointment-related emails — just for you. It won&apos;t affect your
                  availability or how others book with you.
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-start pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs py-2 px-5 font-semibold"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save preferences'}
            </button>
          </div>
        </div>
      )}

      {/* ACCOUNT PREFERENCE (conforme capture 8) */}
      {subTab === 'ACCOUNT' && (
        <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-6 sm:p-8 space-y-8">
          <div>
            <h2 className="text-base font-bold text-[#0E1512]">In app preferences</h2>
            <p className="mt-0.5 text-xs text-[#6E7A74]">
              Set preferences like start day for the app
            </p>
          </div>

          <div className="space-y-6 pt-2">
            {/* View options: Week starts on */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center border-b border-[#E3DDD2] pb-6">
              <div>
                <label className="text-xs font-semibold text-[#0E1512]">View options</label>
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-[#4A5550] block mb-1">Week starts on</label>
                <select
                  value={weekStartsOn}
                  onChange={(e) => setWeekStartsOn(e.target.value as 'Sunday' | 'Monday')}
                  className="select text-sm w-full max-w-sm font-medium"
                >
                  <option value="Sunday">Sunday</option>
                  <option value="Monday">Monday</option>
                </select>
              </div>
            </div>

            {/* Services toggles */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start border-b border-[#E3DDD2] pb-6">
              <div>
                <label className="text-xs font-semibold text-[#0E1512]">Services</label>
              </div>
              <div className="md:col-span-2 space-y-4">
                {/* Service menu */}
                <div className="flex items-center justify-between max-w-md">
                  <span className="text-sm font-medium text-[#0E1512]">Service menu</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={serviceMenuEnabled}
                      onChange={(e) => setServiceMenuEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#EAE5DC] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#E3DDD2] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#1FD67A]"></div>
                  </label>
                </div>

                {/* Rooms */}
                <div className="flex items-center justify-between max-w-md">
                  <span className="text-sm font-medium text-[#0E1512]">Rooms</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomsEnabled}
                      onChange={(e) => setRoomsEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#EAE5DC] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#E3DDD2] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#1FD67A]"></div>
                  </label>
                </div>

                {/* Equipments */}
                <div className="flex items-center justify-between max-w-md">
                  <span className="text-sm font-medium text-[#0E1512]">Equipments</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={equipmentEnabled}
                      onChange={(e) => setEquipmentEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-[#EAE5DC] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#E3DDD2] after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#1FD67A]"></div>
                  </label>
                </div>
              </div>
            </div>

            {/* Widget preferences */}
            <div className="pt-2">
              <h2 className="text-base font-bold text-[#0E1512]">Widget preferences</h2>
              <p className="mt-0.5 text-xs text-[#6E7A74] mb-4">
                Set preferences like language for widget
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                <div>
                  <label className="text-xs font-semibold text-[#0E1512]">
                    Language and region
                  </label>
                </div>
                <div className="md:col-span-2 space-y-4">
                  <div>
                    <label className="text-xs text-[#4A5550] block mb-1">Language</label>
                    <select
                      value={widgetLanguage}
                      onChange={(e) => setWidgetLanguage(e.target.value)}
                      className="select text-sm w-full max-w-sm font-medium"
                    >
                      <option value="English">English</option>
                      <option value="Français">Français</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-[#4A5550] block mb-1">Time format</label>
                    <select
                      value={timeFormat}
                      onChange={(e) => setTimeFormat(e.target.value)}
                      className="select text-sm w-full max-w-sm font-medium"
                    >
                      <option value="1:30 PM">1:30 PM</option>
                      <option value="13:30">13:30</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-start pt-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs py-2 px-5 font-semibold"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save preferences'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
