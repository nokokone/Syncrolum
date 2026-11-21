'use client';

import { useState, useEffect, useCallback } from 'react';
import { Modal } from '@/components/ui/Modal';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { type CalendarItem } from './CalendarsTab';

interface TroubleshootingModalProps {
  open: boolean;
  onClose: () => void;
  calendar: CalendarItem | null;
}

interface DiagnosticSlot {
  slotStart: string;
  slotEnd: string;
  timeLabel: string;
  status:
    | 'AVAILABLE'
    | 'BLOCKED_MIN_NOTICE'
    | 'BLOCKED_APPOINTMENT_COLLISION'
    | 'BLOCKED_BUFFER_COLLISION'
    | 'BLOCKED_THIRD_PARTY_BUSY'
    | 'BLOCKED_SLOT_CAPACITY'
    | 'BLOCKED_DAILY_LIMIT'
    | 'BLOCKED_NO_STAFF_AVAILABLE'
    | 'HIDDEN_LOOK_BUSY';
  reason: string;
  staffMemberId?: string | null;
  attendeesCount?: number;
  maxCapacity?: number;
}

interface DiagnosticsData {
  date: string;
  isWorkDay: boolean;
  workIntervals: Array<{ start: string; end: string }>;
  slots: DiagnosticSlot[];
  summary: {
    totalScanned: number;
    availableCount: number;
    blockedCount: number;
    hiddenLookBusyCount: number;
  };
}

export function TroubleshootingModal({ open, onClose, calendar }: TroubleshootingModalProps) {
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().substring(0, 10);
  });
  const [loading, setLoading] = useState(false);
  const [diagnostics, setDiagnostics] = useState<DiagnosticsData | null>(null);

  const fetchDiagnostics = useCallback(async () => {
    if (!calendar) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/syncrolum/calendars/${calendar.id}/troubleshoot?date=${selectedDate}`,
      );
      if (res.ok) {
        const data = await res.json();
        setDiagnostics(data.diagnostics);
      }
    } finally {
      setLoading(false);
    }
  }, [calendar, selectedDate]);

  useEffect(() => {
    if (open && calendar) {
      void fetchDiagnostics();
    }
  }, [open, calendar, fetchDiagnostics]);

  if (!calendar) return null;

  const handlePrevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d.toISOString().substring(0, 10));
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().substring(0, 10));
  };

  const getStatusBadge = (status: DiagnosticSlot['status']) => {
    switch (status) {
      case 'AVAILABLE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Disponible
          </span>
        );
      case 'BLOCKED_MIN_NOTICE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            <Clock className="h-3.5 w-3.5 text-amber-600" /> Préavis insuffisant
          </span>
        );
      case 'BLOCKED_APPOINTMENT_COLLISION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
            <XCircle className="h-3.5 w-3.5 text-rose-600" /> Conflit rendez-vous
          </span>
        );
      case 'BLOCKED_BUFFER_COLLISION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
            <AlertTriangle className="h-3.5 w-3.5 text-orange-600" /> Conflit buffer
          </span>
        );
      case 'BLOCKED_THIRD_PARTY_BUSY':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">
            <XCircle className="h-3.5 w-3.5 text-slate-600" /> Calendrier tiers
          </span>
        );
      case 'BLOCKED_SLOT_CAPACITY':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
            <AlertTriangle className="h-3.5 w-3.5 text-purple-600" /> Capacité max
          </span>
        );
      case 'BLOCKED_DAILY_LIMIT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">
            <XCircle className="h-3.5 w-3.5 text-red-600" /> Plafond jour
          </span>
        );
      case 'BLOCKED_NO_STAFF_AVAILABLE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
            <XCircle className="h-3.5 w-3.5 text-rose-600" /> Équipe indisponible
          </span>
        );
      case 'HIDDEN_LOOK_BUSY':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
            <EyeOff className="h-3.5 w-3.5 text-indigo-600" /> Masqué Look Busy
          </span>
        );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Troubleshooting View — ${calendar.name}`}
      maxWidth="xl"
    >
      <div className="space-y-6">
        {/* En-tête Date picker & Contrôles */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-3 bg-ink-50/60 rounded-xl border border-ink-100">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevDay}
              className="p-1.5 rounded-lg border border-ink-200 bg-white hover:bg-ink-100 text-ink-700 transition"
              title="Jour précédent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input text-xs font-semibold py-1.5 px-3 bg-white"
            />
            <button
              type="button"
              onClick={handleNextDay}
              className="p-1.5 rounded-lg border border-ink-200 bg-white hover:bg-ink-100 text-ink-700 transition"
              title="Jour suivant"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(new Date().toISOString().substring(0, 10))}
              className="btn btn-secondary text-xs py-1 px-2.5"
            >
              Aujourd&apos;hui
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchDiagnostics}
              disabled={loading}
              className="btn btn-secondary text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
            <a
              href={`/widget/bookings/${calendar.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
            >
              Vue publique <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Résumé des diagnostics */}
        {diagnostics?.summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-xl bg-ink-50 border border-ink-100">
              <span className="text-[11px] font-semibold text-ink-500 block">Créneaux scannés</span>
              <span className="text-lg font-bold text-ink-900">
                {diagnostics.summary.totalScanned}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
              <span className="text-[11px] font-semibold text-emerald-700 block">Disponibles</span>
              <span className="text-lg font-bold text-emerald-800">
                {diagnostics.summary.availableCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
              <span className="text-[11px] font-semibold text-rose-700 block">Bloqués</span>
              <span className="text-lg font-bold text-rose-800">
                {diagnostics.summary.blockedCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100">
              <span className="text-[11px] font-semibold text-indigo-700 block">Look Busy</span>
              <span className="text-lg font-bold text-indigo-800">
                {diagnostics.summary.hiddenLookBusyCount}
              </span>
            </div>
          </div>
        )}

        {/* Liste détaillée des créneaux */}
        {loading ? (
          <div className="py-12 text-center text-ink-500">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-brand-600 mb-2" />
            Analyse des créneaux et contraintes en cours...
          </div>
        ) : !diagnostics?.isWorkDay ? (
          <div className="p-8 text-center bg-ink-50/60 rounded-xl border border-dashed border-ink-200">
            <AlertTriangle className="mx-auto h-8 w-8 text-amber-500 mb-2" />
            <p className="text-sm font-bold text-ink-900">Journée non travaillée / Indisponible</p>
            <p className="text-xs text-ink-500 mt-1">
              Cette journée est marquée comme inactive dans le planning ou par une exception de
              date.
            </p>
          </div>
        ) : diagnostics?.slots.length === 0 ? (
          <div className="p-8 text-center text-ink-500">Aucun créneau analysé.</div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {diagnostics.slots.map((s, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl border border-ink-100 bg-white flex flex-wrap items-center justify-between gap-3 text-xs hover:border-ink-200 transition shadow-2xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-ink-900 w-28 shrink-0">
                    {s.timeLabel}
                  </span>
                  <div>
                    {getStatusBadge(s.status)}
                    <p className="text-[11px] text-ink-500 mt-1">{s.reason}</p>
                  </div>
                </div>

                {s.attendeesCount !== undefined && s.maxCapacity !== undefined && (
                  <span className="text-[11px] font-medium text-ink-600 bg-ink-100 px-2 py-0.5 rounded-md">
                    {s.attendeesCount} / {s.maxCapacity} inscrits
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="pt-3 border-t border-ink-100 flex justify-end">
          <button type="button" onClick={onClose} className="btn btn-secondary text-xs">
            Fermer
          </button>
        </div>
      </div>
    </Modal>
  );
}
