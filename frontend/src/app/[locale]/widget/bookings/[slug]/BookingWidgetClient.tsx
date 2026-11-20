'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  MapPin,
  Video,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CreditCard,
  User,
  Mail,
  Phone,
  AlertCircle,
  Loader2,
} from 'lucide-react';

interface CalendarPublicData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  orgName: string;
  color: string;
  type: string;
  durationsMinutes: number[];
  meetingIntervalMinutes: number;
  themeStyle: string; // NEO, CLASSIC
  primaryColor: string;
  backgroundColor: string;
  buttonText: string;
  stickyContactEnabled: boolean;
  consentBoxEnabled: boolean;
  consentText: string | null;
  guestPolicy: string;
  confirmationType: string;
  confirmationMessage: string | null;
  redirectUrl: string | null;
  paymentRequired: boolean;
  totalPriceCents: number;
  currency: string;
  depositType: string | null;
  depositValue: number | null;
  timezone: string;
}

interface Slot {
  slotStart: string;
  slotEnd: string;
  durationMinutes: number;
  staffMemberId?: string | null;
}

export function BookingWidgetClient({
  slug,
  oneTimeToken,
}: {
  slug: string;
  oneTimeToken: string | null;
}) {
  const [calendar, setCalendar] = useState<CalendarPublicData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedDuration, setSelectedDuration] = useState<number>(30);
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(''); // YYYY-MM-DD
  const [availableSlots, setAvailableSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);

  // Form step
  const [step, setStep] = useState<'SLOTS' | 'FORM' | 'SUCCESS'>('SLOTS');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [consentGiven, setConsentGiven] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingResult, setBookingResult] = useState<{
    appointmentId: string;
    status: string;
    paymentUrl?: string | null;
    message?: string;
  } | null>(null);

  // Charger le calendrier
  useEffect(() => {
    async function fetchCalendar() {
      try {
        setLoading(true);
        const res = await fetch(`/api/syncrolum/calendars/public/${slug}`);
        if (!res.ok) {
          setError('Calendrier introuvable ou inactif.');
          return;
        }
        const data = await res.json();
        setCalendar(data.calendar);
        if (data.calendar.durationsMinutes?.length > 0) {
          setSelectedDuration(data.calendar.durationsMinutes[0]);
        }

        // Sticky contact retrieval
        if (data.calendar.stickyContactEnabled && typeof window !== 'undefined') {
          const cached = localStorage.getItem('syncrolum_booking_contact');
          if (cached) {
            try {
              const c = JSON.parse(cached);
              if (c.firstName) setFirstName(c.firstName);
              if (c.lastName) setLastName(c.lastName);
              if (c.email) setEmail(c.email);
              if (c.phone) setPhone(c.phone);
            } catch {
              /* ignore */
            }
          }
        }

        // Sélectionner par défaut aujourd'hui ou demain
        const todayStr = new Date().toISOString().slice(0, 10);
        setSelectedDate(todayStr);
      } catch {
        setError('Impossible de charger les données du calendrier.');
      } finally {
        setLoading(false);
      }
    }
    void fetchCalendar();
  }, [slug]);

  // Charger les créneaux pour la date sélectionnée
  const fetchSlots = useCallback(
    async (date: string, duration: number) => {
      if (!date) return;
      try {
        setLoadingSlots(true);
        const res = await fetch(
          `/api/syncrolum/calendars/public/${slug}?date=${date}&duration=${duration}`,
        );
        if (res.ok) {
          const data = await res.json();
          setAvailableSlots(data.slots || []);
        }
      } catch {
        setAvailableSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    },
    [slug],
  );

  useEffect(() => {
    if (selectedDate && calendar) {
      void fetchSlots(selectedDate, selectedDuration);
    }
  }, [selectedDate, selectedDuration, calendar, fetchSlots]);

  // Génération des jours du mois
  const daysInMonth = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay(); // 0 is Sunday
    const totalDays = new Date(year, month + 1, 0).getDate();

    const days: Array<{ day: number; dateStr: string; isPast: boolean }> = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 1; i <= totalDays; i++) {
      const d = new Date(year, month, i);
      const dateStr = d.toISOString().slice(0, 10);
      days.push({
        day: i,
        dateStr,
        isPast: d < today,
      });
    }

    return { firstDay, days };
  };

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const handleSlotSelect = (slot: Slot) => {
    setSelectedSlot(slot);
    setStep('FORM');
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || !calendar) return;

    setBookingLoading(true);
    try {
      // Save sticky contact
      if (calendar.stickyContactEnabled && typeof window !== 'undefined') {
        localStorage.setItem(
          'syncrolum_booking_contact',
          JSON.stringify({ firstName, lastName, email, phone }),
        );
      }

      const res = await fetch(`/api/syncrolum/calendars/public/${slug}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: selectedDate,
          startTime: selectedSlot.slotStart,
          endTime: selectedSlot.slotEnd,
          durationMinutes: selectedDuration,
          firstName,
          lastName,
          email,
          phone: phone || null,
          notes: notes || null,
          consentGiven,
          oneTimeToken: oneTimeToken || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Erreur lors de la réservation.');
        return;
      }

      if (data.paymentUrl) {
        // Rediriger vers la passerelle Bictorys Mobile Money / Carte
        window.location.href = data.paymentUrl;
        return;
      }

      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return;
      }

      setBookingResult({
        appointmentId: data.appointmentId,
        status: data.status,
        message: data.confirmationMessage,
      });
      setStep('SUCCESS');
    } catch {
      alert('Une erreur réseau est survenue.');
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !calendar) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <AlertCircle className="mx-auto h-12 w-12 text-rose-500" />
          <h2 className="mt-4 text-xl font-bold text-slate-900">Calendrier non disponible</h2>
          <p className="mt-2 text-sm text-slate-600">{error || 'Introuvable'}</p>
        </div>
      </div>
    );
  }

  const isNeo = calendar.themeStyle === 'NEO';
  const { firstDay, days } = daysInMonth();

  return (
    <div
      className="min-h-screen py-10 px-4 sm:px-6 lg:px-8 flex items-center justify-center"
      style={{ backgroundColor: calendar.backgroundColor || '#F8FAFC' }}
    >
      <div
        className={`w-full max-w-4xl rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden ${
          isNeo ? 'md:grid md:grid-cols-12' : 'flex flex-col'
        }`}
      >
        {/* Volet gauche : Détails du Calendrier */}
        <div
          className={`${
            isNeo ? 'md:col-span-5' : 'w-full'
          } p-6 sm:p-8 border-b md:border-b-0 md:border-r border-slate-100 flex flex-col justify-between bg-gradient-to-b from-slate-50 to-white`}
        >
          <div>
            <div className="flex items-center gap-3">
              {calendar.logoUrl ? (
                <img
                  src={calendar.logoUrl}
                  alt={calendar.name}
                  className="h-12 w-12 rounded-2xl object-cover shadow"
                />
              ) : (
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl text-white font-bold text-lg shadow"
                  style={{ backgroundColor: calendar.primaryColor || '#2563EB' }}
                >
                  {calendar.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {calendar.orgName}
                </p>
                <h1 className="text-xl font-bold text-slate-900">{calendar.name}</h1>
              </div>
            </div>

            {calendar.description && (
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">{calendar.description}</p>
            )}

            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-2.5 text-sm text-slate-700">
                <Clock className="h-4 w-4 text-slate-400" />
                <span>
                  {selectedDuration} min (choix : {calendar.durationsMinutes.join(', ')} min)
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-slate-700">
                <Video className="h-4 w-4 text-slate-400" />
                <span>Visioconférence Google Meet / Zoom</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-slate-700">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span>Fuseau horaire : {calendar.timezone}</span>
              </div>
              {calendar.paymentRequired && (
                <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl w-fit">
                  <CreditCard className="h-4 w-4" />
                  <span>
                    {calendar.totalPriceCents.toLocaleString()} {calendar.currency}
                    {calendar.depositType && ' (Acompte requis)'}
                  </span>
                </div>
              )}
            </div>

            {/* Sélecteur de durée si multiple */}
            {calendar.durationsMinutes.length > 1 && step === 'SLOTS' && (
              <div className="mt-6">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Durée du rendez-vous
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {calendar.durationsMinutes.map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setSelectedDuration(dur)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition ${
                        selectedDuration === dur
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {dur} min
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
            <span>Propulsé par Syncrolum</span>
            <span className="flex items-center gap-1 text-emerald-600 font-medium">
              <ShieldCheck className="h-3.5 w-3.5" /> Réservation sécurisée
            </span>
          </div>
        </div>

        {/* Volet droit : Sélection ou Formulaire */}
        <div className={`${isNeo ? 'md:col-span-7' : 'w-full'} p-6 sm:p-8 flex flex-col`}>
          {step === 'SLOTS' && (
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Sélectionnez une date & heure
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-semibold text-slate-800 px-2">
                    {currentMonth.toLocaleDateString('fr-FR', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Calendrier Mini Grid */}
              <div className="mt-4">
                <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-400 mb-2">
                  <span>Dim</span>
                  <span>Lun</span>
                  <span>Mar</span>
                  <span>Mer</span>
                  <span>Jeu</span>
                  <span>Ven</span>
                  <span>Sam</span>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {/* Espaces vides avant le 1er jour */}
                  {Array.from({ length: firstDay }).map((_, idx) => (
                    <div key={`empty-${idx}`} />
                  ))}
                  {days.map(({ day, dateStr, isPast }) => {
                    const isSelected = selectedDate === dateStr;
                    return (
                      <button
                        key={dateStr}
                        type="button"
                        disabled={isPast}
                        onClick={() => setSelectedDate(dateStr)}
                        className={`h-9 rounded-xl text-sm font-semibold transition flex items-center justify-center ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-md'
                            : isPast
                              ? 'text-slate-300 cursor-not-allowed'
                              : 'text-slate-700 hover:bg-blue-50 hover:text-blue-600'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Liste des créneaux horaires */}
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Créneaux disponibles ({new Date(selectedDate).toLocaleDateString('fr-FR')})
                </h3>

                {loadingSlots ? (
                  <div className="flex py-8 justify-center items-center text-slate-400">
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600 mr-2" />
                    <span className="text-sm">Calcul des disponibilités...</span>
                  </div>
                ) : availableSlots.length === 0 ? (
                  <div className="py-6 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl">
                    Aucun créneau disponible pour cette date. Veuillez choisir un autre jour.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                    {availableSlots.map((slot) => {
                      const timeStr = new Date(slot.slotStart).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      return (
                        <button
                          key={slot.slotStart}
                          type="button"
                          onClick={() => handleSlotSelect(slot)}
                          className="py-2.5 px-3 rounded-xl border border-slate-200 text-center font-semibold text-sm text-blue-600 hover:border-blue-600 hover:bg-blue-50 transition"
                        >
                          {timeStr}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 'FORM' && selectedSlot && (
            <div>
              <div className="flex items-center gap-2 mb-6">
                <button
                  type="button"
                  onClick={() => setStep('SLOTS')}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Vos coordonnées</h2>
                  <p className="text-xs text-slate-500">
                    {new Date(selectedSlot.slotStart).toLocaleDateString('fr-FR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}{' '}
                    à{' '}
                    {new Date(selectedSlot.slotStart).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>

              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Prénom *</label>
                    <div className="mt-1 relative">
                      <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Kouassi"
                        className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Nom *</label>
                    <div className="mt-1 relative">
                      <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Jean"
                        className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">Email *</label>
                    <div className="mt-1 relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="jean@exemple.com"
                        className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700">
                      Numéro WhatsApp / Téléphone
                    </label>
                    <div className="mt-1 relative">
                      <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+225 07 00 00 00"
                        className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Remarques ou objectifs de l&apos;entretien (optionnel)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Précisez ici vos attentes particulières..."
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                {calendar.consentBoxEnabled && (
                  <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={consentGiven}
                      onChange={(e) => setConsentGiven(e.target.checked)}
                      required
                      className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>
                      {calendar.consentText ||
                        "J'accepte de recevoir les rappels de rendez-vous par email et WhatsApp/SMS conformément aux conditions de service."}
                    </span>
                  </label>
                )}

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={bookingLoading}
                    className="w-full py-3 px-4 rounded-xl font-bold text-white shadow-lg transition flex items-center justify-center gap-2 hover:opacity-95"
                    style={{ backgroundColor: calendar.primaryColor || '#2563EB' }}
                  >
                    {bookingLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Confirmation en cours...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        {calendar.paymentRequired
                          ? `Procéder au paiement (${calendar.totalPriceCents.toLocaleString()} ${calendar.currency})`
                          : calendar.buttonText || 'Confirmer le rendez-vous'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {step === 'SUCCESS' && (
            <div className="flex flex-col items-center justify-center text-center py-10 my-auto">
              <div className="h-16 w-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">Rendez-vous confirmé !</h2>
              <p className="mt-2 text-sm text-slate-600 max-w-sm">
                {bookingResult?.message ||
                  'Votre créneau a bien été réservé. Les détails et liens de visioconférence vous ont été envoyés par email.'}
              </p>

              <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-left text-xs text-slate-700 space-y-1.5 w-full max-w-xs">
                <p>
                  <strong>Date :</strong> {selectedDate}
                </p>
                <p>
                  <strong>Heure :</strong>{' '}
                  {selectedSlot &&
                    new Date(selectedSlot.slotStart).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                </p>
                <p>
                  <strong>Invité :</strong> {firstName} {lastName} ({email})
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('SLOTS');
                  setSelectedSlot(null);
                }}
                className="mt-6 text-sm font-semibold text-blue-600 hover:underline"
              >
                Réserver un autre créneau
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
