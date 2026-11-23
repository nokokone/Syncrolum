'use client';

import { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Video,
  Globe,
  Lock,
  ExternalLink,
  Loader2,
  Plus,
  ArrowLeft,
  AlertTriangle,
  Info,
  BookOpen,
  FileText,
} from 'lucide-react';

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
  const [showAddCalendarsList, setShowAddCalendarsList] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState('me');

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
        Chargement des connexions...
      </div>
    );
  }

  const isConnected = (p: string) => connections.some((c) => c.provider === p && c.isActive);
  const hasConnectedCalendars = connections.some(
    (c) =>
      c.isActive &&
      ['GOOGLE_CALENDAR', 'OUTLOOK', 'ICLOUD', 'CALENDLY'].includes(c.provider.toUpperCase()),
  );

  return (
    <div className="space-y-6">
      {/* Sélecteur de staff & Activity log (conforme captures GHL) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-ink-700 flex items-center gap-1">
            My staff <Info className="h-3.5 w-3.5 text-ink-400" />
          </label>
          <div className="relative">
            <select
              value={selectedStaff}
              onChange={(e) => setSelectedStaff(e.target.value)}
              className="select text-xs py-1.5 pl-3 pr-8 font-medium text-ink-900 border-ink-200 bg-white shadow-2xs"
            >
              <option value="me">Kone Noko (Moi)</option>
              <option value="team">Équipe Support Syncrolum</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => alert('Journal des activités des synchronisations de calendrier.')}
          className="text-xs font-medium text-ink-600 hover:text-ink-900 flex items-center gap-1 transition"
        >
          <BookOpen className="h-3.5 w-3.5 text-ink-400" /> Activity log
        </button>
      </div>

      {/* Navigation des 3 sous-onglets Connections */}
      <div className="flex border-b border-ink-200 gap-8">
        <button
          type="button"
          onClick={() => {
            setSubTab('CALENDARS');
            setShowAddCalendarsList(false);
          }}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            subTab === 'CALENDARS'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <CalendarIcon className="h-4 w-4" /> Calendars
        </button>
        <button
          type="button"
          onClick={() => setSubTab('VIDEO')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            subTab === 'VIDEO'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <Video className="h-4 w-4" /> Video conferencing
        </button>
        <button
          type="button"
          onClick={() => setSubTab('ORGANIC')}
          className={`pb-3 text-sm font-semibold border-b-2 transition flex items-center gap-2 ${
            subTab === 'ORGANIC'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <Globe className="h-4 w-4" /> Google organic booking
        </button>
      </div>

      {/* 1. CALENDARS TAB */}
      {subTab === 'CALENDARS' && (
        <div className="space-y-6 max-w-4xl">
          {/* Si affichage de la liste de sélection suite au clic sur "+ Add new" ou s'il y a des connexions actives */}
          {showAddCalendarsList || hasConnectedCalendars ? (
            <div className="space-y-6">
              <div className="card p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowAddCalendarsList(false)}
                      className="text-xs font-semibold text-ink-600 hover:text-ink-900 flex items-center gap-1 mb-2 transition"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Back
                    </button>
                    <h3 className="text-base font-bold text-ink-900">Connected calendars</h3>
                    <p className="text-xs text-ink-500 mt-0.5">
                      Easily connect your third-party calendar(s) to check availability, update
                      appointments as they&apos;re scheduled and avoid double bookings.
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-ink-100 pt-1">
                  {/* Google Calendar */}
                  <div className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                        <span className="text-blue-500">📅</span> Google calendar{' '}
                        <Info className="h-3.5 w-3.5 text-ink-400" />
                      </h4>
                      <p className="text-xs text-ink-500">Connect your Google calendar</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (isConnected('GOOGLE_CALENDAR')) {
                          void handleToggleConnection('GOOGLE_CALENDAR', false);
                        } else {
                          window.location.href = '/api/syncrolum/oauth/google-calendar/authorize';
                        }
                      }}
                      className={`btn text-xs py-1.5 px-4 ${
                        isConnected('GOOGLE_CALENDAR')
                          ? 'btn-secondary text-emerald-600 font-semibold'
                          : 'btn-primary'
                      }`}
                    >
                      {isConnected('GOOGLE_CALENDAR') ? 'Connected (Disconnect)' : 'Connect'}
                    </button>
                  </div>

                  {/* Outlook */}
                  <div className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                        <span className="text-blue-600">✉️</span> Outlook calendar{' '}
                        <Info className="h-3.5 w-3.5 text-ink-400" />
                      </h4>
                      <p className="text-xs text-ink-500">
                        Connect your Office 365, Outlook.com, live.com, or hotmail calendar
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleConnection('OUTLOOK', !isConnected('OUTLOOK'))}
                      className={`btn text-xs py-1.5 px-4 ${
                        isConnected('OUTLOOK')
                          ? 'btn-secondary text-emerald-600 font-semibold'
                          : 'btn-primary'
                      }`}
                    >
                      {isConnected('OUTLOOK') ? 'Connected' : 'Connect'}
                    </button>
                  </div>

                  {/* iCloud */}
                  <div className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                        <span className="text-sky-500">☁️</span> iCloud calendar{' '}
                        <Info className="h-3.5 w-3.5 text-ink-400" />
                      </h4>
                      <p className="text-xs text-ink-500">Connect your iCloud calendar</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleConnection('ICLOUD', !isConnected('ICLOUD'))}
                      className={`btn text-xs py-1.5 px-4 ${
                        isConnected('ICLOUD')
                          ? 'btn-secondary text-emerald-600 font-semibold'
                          : 'btn-primary'
                      }`}
                    >
                      {isConnected('ICLOUD') ? 'Connected' : 'Connect'}
                    </button>
                  </div>

                  {/* Calendly */}
                  <div className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                        <span className="text-blue-500">🔄</span> Calendly{' '}
                        <Info className="h-3.5 w-3.5 text-ink-400" />
                      </h4>
                      <p className="text-xs text-ink-500">
                        Connect your Calendly account to sync all calendly events into the system
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleConnection('CALENDLY', !isConnected('CALENDLY'))}
                      className={`btn text-xs py-1.5 px-4 ${
                        isConnected('CALENDLY')
                          ? 'btn-secondary text-emerald-600 font-semibold'
                          : 'btn-primary'
                      }`}
                    >
                      {isConnected('CALENDLY') ? 'Connected' : 'Connect'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Video Conferencing inclus sous Connected calendars conforme Capture 4 */}
              <div className="card p-6 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-base font-bold text-ink-900">Video conferencing</h3>
                  <p className="text-xs text-ink-500 mt-0.5">
                    Automatically generate unique meeting links and share them whenever an
                    appointment is scheduled.
                  </p>
                </div>

                {/* Alerte Google Meet if Google Calendar non connecté */}
                {!isConnected('GOOGLE_CALENDAR') && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-800">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>
                        Google meet requires Google calendar to be connected. Please connect your
                        Google calendar to proceed.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        window.location.href = '/api/syncrolum/oauth/google-calendar/authorize';
                      }}
                      className="btn btn-primary text-xs py-1 px-3 whitespace-nowrap"
                    >
                      Connect Google calendar
                    </button>
                  </div>
                )}

                <div className="divide-y divide-ink-100 pt-2">
                  {/* Google Meet */}
                  <div className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                        <span className="text-emerald-500">📹</span> Google meet{' '}
                        <Info className="h-3.5 w-3.5 text-ink-400" />
                      </h4>
                      <p className="text-xs text-ink-500">
                        Connect Google meet to generate a unique meeting link each time
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!isConnected('GOOGLE_CALENDAR')}
                      onClick={() =>
                        handleToggleConnection('GOOGLE_MEET', !isConnected('GOOGLE_MEET'))
                      }
                      className={`btn text-xs py-1.5 px-4 ${
                        !isConnected('GOOGLE_CALENDAR')
                          ? 'btn-secondary opacity-50 cursor-not-allowed'
                          : isConnected('GOOGLE_MEET')
                            ? 'btn-secondary text-emerald-600 font-semibold'
                            : 'btn-primary'
                      }`}
                    >
                      {isConnected('GOOGLE_MEET') ? 'Connected' : 'Connect'}
                    </button>
                  </div>

                  {/* Zoom */}
                  <div className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                        <span className="text-blue-500">🎥</span> Zoom{' '}
                        <Info className="h-3.5 w-3.5 text-ink-400" />
                      </h4>
                      <p className="text-xs text-ink-500">
                        Connect Zoom to generate a unique meeting link each time
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleConnection('ZOOM', !isConnected('ZOOM'))}
                      className={`btn text-xs py-1.5 px-4 ${
                        isConnected('ZOOM')
                          ? 'btn-secondary text-emerald-600 font-semibold'
                          : 'btn-primary'
                      }`}
                    >
                      {isConnected('ZOOM') ? 'Connected' : 'Connect'}
                    </button>
                  </div>

                  {/* Microsoft Teams */}
                  <div className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                        <span className="text-teal-600">👥</span> Microsoft teams{' '}
                        <Info className="h-3.5 w-3.5 text-ink-400" />
                      </h4>
                      <p className="text-xs text-ink-500">
                        Connect Teams to generate a unique meeting link each time
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleConnection('MICROSOFT_TEAMS', !isConnected('MICROSOFT_TEAMS'))
                      }
                      className={`btn text-xs py-1.5 px-4 ${
                        isConnected('MICROSOFT_TEAMS')
                          ? 'btn-secondary text-emerald-600 font-semibold'
                          : 'btn-primary'
                      }`}
                    >
                      {isConnected('MICROSOFT_TEAMS') ? 'Connected' : 'Connect'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* État vide conforme Capture 2 */
            <div className="card p-12 text-center space-y-4">
              <h3 className="text-sm font-bold text-ink-900 text-left">Connected calendars</h3>
              <div className="py-8 space-y-3">
                <div className="mx-auto h-20 w-20 rounded-full bg-blue-50 text-brand-600 flex items-center justify-center shadow-inner">
                  <CalendarIcon className="h-9 w-9 text-brand-500" />
                </div>
                <h4 className="text-base font-bold text-ink-900">No connections found</h4>
                <p className="text-xs text-ink-500 max-w-sm mx-auto">
                  Connect your third-party calendar(s) to sync bookings and check availability
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddCalendarsList(true)}
                    className="btn btn-primary text-xs py-2 px-5 flex items-center gap-1.5 mx-auto"
                  >
                    <Plus className="h-4 w-4" /> Add new
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Mode Privé pour événements synchronisés (conforme Capture 2) */}
          <div className="card p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-ink-100 text-ink-700 flex items-center justify-center shrink-0">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-ink-900">Private mode for synced events</h4>
                <div className="flex items-center gap-2 mt-2">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={privateMode}
                      onChange={(e) => setPrivateMode(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-ink-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-ink-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-600"></div>
                  </label>
                  <span className="text-xs font-semibold text-ink-800">Hide event details</span>
                </div>
                <p className="text-xs text-ink-500 mt-1">
                  When turned on, only you can see your third-party calendar details, and others
                  won&apos;t be able to.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSavePrivateMode}
              disabled={savingPrivate}
              className="btn btn-secondary text-xs py-1.5 px-4 font-semibold"
            >
              {savingPrivate ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Save'}
            </button>
          </div>
        </div>
      )}

      {/* 2. VIDEO CONFERENCING TAB (conforme Capture 4) */}
      {subTab === 'VIDEO' && (
        <div className="card p-6 sm:p-8 space-y-6 max-w-4xl">
          <div>
            <h3 className="text-base font-bold text-ink-900">Video conferencing</h3>
            <p className="text-xs text-ink-500 mt-0.5">
              Automatically generate unique meeting links and share them whenever an appointment is
              scheduled.
            </p>
          </div>

          {/* Alerte Google Meet if Google Calendar non connecté */}
          {!isConnected('GOOGLE_CALENDAR') && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-800">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  Google meet requires Google calendar to be connected. Please connect your Google
                  calendar to proceed.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  window.location.href = '/api/syncrolum/oauth/google-calendar/authorize';
                }}
                className="btn btn-primary text-xs py-1 px-3 whitespace-nowrap"
              >
                Connect Google calendar
              </button>
            </div>
          )}

          <div className="divide-y divide-ink-100 pt-2">
            {/* Google Meet */}
            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                  <span className="text-emerald-500">📹</span> Google meet{' '}
                  <Info className="h-3.5 w-3.5 text-ink-400" />
                </h4>
                <p className="text-xs text-ink-500">
                  Connect Google meet to generate a unique meeting link each time
                </p>
              </div>
              <button
                type="button"
                disabled={!isConnected('GOOGLE_CALENDAR')}
                onClick={() => handleToggleConnection('GOOGLE_MEET', !isConnected('GOOGLE_MEET'))}
                className={`btn text-xs py-1.5 px-4 ${
                  !isConnected('GOOGLE_CALENDAR')
                    ? 'btn-secondary opacity-50 cursor-not-allowed'
                    : isConnected('GOOGLE_MEET')
                      ? 'btn-secondary text-emerald-600 font-semibold'
                      : 'btn-primary'
                }`}
              >
                {isConnected('GOOGLE_MEET') ? 'Connected' : 'Connect'}
              </button>
            </div>

            {/* Zoom */}
            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                  <span className="text-blue-500">🎥</span> Zoom{' '}
                  <Info className="h-3.5 w-3.5 text-ink-400" />
                </h4>
                <p className="text-xs text-ink-500">
                  Connect Zoom to generate unique meeting link each time
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggleConnection('ZOOM', !isConnected('ZOOM'))}
                className={`btn text-xs py-1.5 px-4 ${
                  isConnected('ZOOM')
                    ? 'btn-secondary text-emerald-600 font-semibold'
                    : 'btn-primary'
                }`}
              >
                {isConnected('ZOOM') ? 'Connected' : 'Connect'}
              </button>
            </div>

            {/* Microsoft Teams */}
            <div className="py-4 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-ink-900 flex items-center gap-1.5">
                  <span className="text-teal-600">👥</span> Microsoft teams{' '}
                  <Info className="h-3.5 w-3.5 text-ink-400" />
                </h4>
                <p className="text-xs text-ink-500">
                  Connect Teams to generate a unique meeting link each time
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleToggleConnection('MICROSOFT_TEAMS', !isConnected('MICROSOFT_TEAMS'))
                }
                className={`btn text-xs py-1.5 px-4 ${
                  isConnected('MICROSOFT_TEAMS')
                    ? 'btn-secondary text-emerald-600 font-semibold'
                    : 'btn-primary'
                }`}
              >
                {isConnected('MICROSOFT_TEAMS') ? 'Connected' : 'Connect'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. GOOGLE ORGANIC BOOKING (conforme Capture 1) */}
      {subTab === 'ORGANIC' && (
        <div className="card p-6 sm:p-8 space-y-4 max-w-4xl">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-ink-900 flex items-center gap-2">
              <span className="text-blue-600">🌐</span> Google organic booking
            </h3>
            <button
              type="button"
              onClick={() =>
                alert('Instructions préalables avant de connecter Google Organic Booking.')
              }
              className="text-xs font-semibold text-ink-600 hover:text-ink-900 flex items-center gap-1 border border-ink-200 rounded-lg px-2.5 py-1"
            >
              <FileText className="h-3.5 w-3.5" /> Before you start
            </button>
          </div>

          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center justify-between gap-4 mt-2">
            <div className="flex items-start gap-3">
              <Info className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-ink-900">Google account not connected</p>
                <p className="text-xs text-ink-600 mt-0.5">
                  Link your Google account to begin managing your Google Business Profile, ensuring
                  you have full control over which profile and services are displayed on Google.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => alert('Redirection vers OAuth Google Business Profile...')}
              className="btn btn-primary text-xs py-1.5 px-4 flex items-center gap-1 shrink-0"
            >
              Connect <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
