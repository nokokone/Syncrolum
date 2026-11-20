'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, CheckCircle2, ArrowRight, Loader2, User, Phone, Sparkles } from 'lucide-react';

export interface BookingEmbedBlockProps {
  calendarId: string;
  durationMin?: number | undefined;
  confirmStepId?: string | undefined;
  title?: string | undefined;
  subtitle?: string | undefined;
  redirectUrl?: string | undefined;
}

const DEFAULT_DAYS = [
  { label: 'Aujourd’hui', date: 'Lun 24 Nov' },
  { label: 'Demain', date: 'Mar 25 Nov' },
  { label: 'Après-demain', date: 'Mer 26 Nov' },
  { label: 'Jeudi', date: 'Jeu 27 Nov' },
  { label: 'Vendredi', date: 'Ven 28 Nov' },
];

const DEFAULT_SLOTS = ['10:00', '11:30', '14:00', '15:30', '17:00', '18:30'];

export function BookingEmbedBlock({
  calendarId: _calendarId,
  durationMin = 30,
  confirmStepId: _confirmStepId,
  title = 'Réservez votre Session Stratégique Offerte',
  subtitle = 'Échangez 30 minutes en direct avec un Closer Senior pour valider votre plan d’action MLM.',
  redirectUrl,
}: BookingEmbedBlockProps) {
  const router = useRouter();
  const [selectedDay, setSelectedDay] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState(false);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || !userName || !userPhone) return;

    setSubmitting(true);
    // Simule la création de réservation dans le calendrier Syncrolum
    setTimeout(() => {
      setSubmitting(false);
      setBooked(true);
      if (redirectUrl) {
        router.push(redirectUrl);
      }
    }, 800);
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
      <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white p-6 sm:p-8 text-center">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-400 text-slate-950 mb-2">
          <Sparkles className="w-3.5 h-3.5 fill-slate-950" /> Session 100% Individuelle
        </span>
        <h3 className="text-2xl sm:text-3xl font-extrabold">{title}</h3>
        {subtitle && (
          <p className="text-xs sm:text-sm text-indigo-200 mt-2 max-w-lg mx-auto">{subtitle}</p>
        )}
      </div>

      <div className="p-6 sm:p-8">
        {booked ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h4 className="text-2xl font-black text-slate-900">Rendez-vous Confirmé !</h4>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Votre créneau du{' '}
              <span className="font-bold text-slate-900">{DEFAULT_DAYS[selectedDay]?.date}</span> à{' '}
              <span className="font-bold text-slate-900">{selectedSlot}</span> est verrouillé. Un
              lien WhatsApp et Google Meet vous a été envoyé.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* 1. Date selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                1. Choisissez un jour :
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {DEFAULT_DAYS.map((d, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedDay(idx);
                      setSelectedSlot(null);
                    }}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                      selectedDay === idx
                        ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-2 ring-indigo-500/20 font-bold'
                        : 'border-slate-200 hover:border-slate-300 bg-white text-slate-600'
                    }`}
                  >
                    <div className="text-[10px] font-semibold text-slate-400 uppercase">
                      {d.label}
                    </div>
                    <div className="text-xs font-bold mt-0.5">{d.date}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Slot selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  2. Choisissez une heure ({durationMin} min) :
                </label>
                <span className="text-[11px] text-slate-400 flex items-center gap-1 font-medium">
                  <Clock className="w-3.5 h-3.5" /> Fuseau : GMT (Abidjan / Dakar)
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {DEFAULT_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      selectedSlot === slot
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-md'
                        : 'border-slate-200 hover:border-indigo-300 text-slate-700 bg-white'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Contact Details */}
            {selectedSlot && (
              <form
                onSubmit={handleConfirm}
                className="pt-4 border-t border-slate-100 space-y-4 animate-in fade-in duration-200"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Votre Nom complet *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="ex: Marcel Akoto"
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Votre WhatsApp *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        placeholder="+225 07 12 34 56 78"
                        value={userPhone}
                        onChange={(e) => setUserPhone(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-base shadow-xl shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Verrouillage de votre créneau...</span>
                    </>
                  ) : (
                    <>
                      <span>Confirmer mon appel ({selectedSlot} GMT)</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
