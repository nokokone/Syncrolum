'use client';

import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import {
  Settings,
  Users,
  Clock,
  Sliders,
  FileText,
  CreditCard,
  Bell,
  Palette,
  Check,
  Loader2,
} from 'lucide-react';
import { type CalendarItem, type CalendarGroupItem } from './CalendarsTab';

interface CalendarEditorModalProps {
  open: boolean;
  onClose: () => void;
  calendar: CalendarItem | null;
  groups: CalendarGroupItem[];
  onSaved: () => void;
}

export function CalendarEditorModal({
  open,
  onClose,
  calendar,
  groups,
  onSaved,
}: CalendarEditorModalProps) {
  const [activeSection, setActiveSection] = useState<number>(1);
  const [saving, setSaving] = useState(false);

  // Section 1: Basic Details
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#2563EB');
  const [type, setType] = useState('PERSONAL_BOOKING');
  const [groupId, setGroupId] = useState<string>('');

  // Section 4: Booking Rules
  const [meetingInterval, setMeetingInterval] = useState(30);
  const [durations, setDurations] = useState<number[]>([30]);
  const [minNoticeHours, setMinNoticeHours] = useState(2);
  const [dateRangeDays] = useState(14);
  const [preBuffer, setPreBuffer] = useState(0);
  const [postBuffer, setPostBuffer] = useState(0);
  const [maxPerDay] = useState<number | ''>('');
  const [lookBusy, setLookBusy] = useState(0);

  // Section 5: Form & Confirmation
  const [stickyContact, setStickyContact] = useState(true);
  const [consentBox, setConsentBox] = useState(true);
  const [consentText] = useState('');
  const [confirmationType, setConfirmationType] = useState<'THANK_YOU' | 'REDIRECT_URL'>(
    'THANK_YOU',
  );
  const [confirmationMessage, setConfirmationMessage] = useState(
    'Votre rendez-vous a bien été confirmé.',
  );
  const [redirectUrl, setRedirectUrl] = useState('');

  // Section 6: Payments
  const [paymentRequired, setPaymentRequired] = useState(false);
  const [totalPrice, setTotalPrice] = useState(0);
  const [currency, setCurrency] = useState('XOF');
  const [depositType] = useState<'NONE' | 'FIXED_AMOUNT' | 'PERCENTAGE'>('NONE');
  const [depositValue] = useState(0);

  // Section 8: Appearance
  const [themeStyle, setThemeStyle] = useState<'NEO' | 'CLASSIC'>('NEO');
  const [primaryColor] = useState('#2563EB');
  const [buttonText, setButtonText] = useState('Confirmer le rendez-vous');

  useEffect(() => {
    if (calendar) {
      setName(calendar.name);
      setSlug(calendar.slug);
      setDescription(calendar.description || '');
      setColor(calendar.color || '#2563EB');
      setType(calendar.type || 'PERSONAL_BOOKING');
      setGroupId(calendar.groupId || '');
      setMeetingInterval(calendar.meetingIntervalMinutes || 30);
      setDurations(
        Array.isArray(calendar.durationsMinutesJson) ? calendar.durationsMinutesJson : [30],
      );
      setTotalPrice(calendar.totalPriceCents || 0);
      setCurrency(calendar.currency || 'XOF');
      setPaymentRequired((calendar.totalPriceCents || 0) > 0);
    } else {
      setName('');
      setSlug('');
      setDescription('');
      setColor('#2563EB');
      setType('PERSONAL_BOOKING');
      setGroupId('');
      setMeetingInterval(30);
      setDurations([30]);
      setTotalPrice(0);
      setPaymentRequired(false);
    }
  }, [calendar]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        slug,
        description: description || null,
        color,
        type,
        groupId: groupId || null,
        meetingIntervalMinutes: meetingInterval,
        durationsMinutes: durations,
        minNoticeHours,
        dateRangeDays,
        preBufferMinutes: preBuffer,
        postBufferMinutes: postBuffer,
        maxBookingsPerDay: maxPerDay ? Number(maxPerDay) : null,
        lookBusyPercentage: lookBusy,
        stickyContactEnabled: stickyContact,
        consentBoxEnabled: consentBox,
        consentText: consentText || null,
        confirmationType,
        confirmationMessage,
        redirectUrl: redirectUrl || null,
        paymentRequired,
        totalPriceCents: totalPrice,
        currency,
        depositType: depositType === 'NONE' ? null : depositType,
        depositValue: depositType === 'NONE' ? null : depositValue,
        themeStyle,
        primaryColor,
        buttonText,
      };

      const url = calendar ? `/api/syncrolum/calendars/${calendar.id}` : '/api/syncrolum/calendars';
      const method = calendar ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        onSaved();
        onClose();
      } else {
        const err = await res.json();
        alert(err.error || 'Erreur lors de la sauvegarde');
      }
    } finally {
      setSaving(false);
    }
  };

  const sections = [
    { id: 1, label: 'Détails de base', icon: Settings },
    { id: 2, label: 'Équipe & Lieu', icon: Users },
    { id: 3, label: 'Disponibilité', icon: Clock },
    { id: 4, label: 'Règles de créneaux', icon: Sliders },
    { id: 5, label: 'Formulaire & Consentement', icon: FileText },
    { id: 6, label: 'Paiements (XOF / Stripe)', icon: CreditCard },
    { id: 7, label: 'Notifications', icon: Bell },
    { id: 8, label: 'Apparence (Neo / Classic)', icon: Palette },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={calendar ? `Éditer le calendrier — ${calendar.name}` : 'Créer un nouveau calendrier'}
      maxWidth="xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Navigation latérale des 9 sections */}
        <div className="md:col-span-4 space-y-1 pr-2 border-r border-ink-100">
          {sections.map((s) => {
            const Icon = s.icon;
            const isCurrent = activeSection === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSection(s.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2.5 ${
                  isCurrent
                    ? 'bg-brand-50 text-brand-700 shadow-xs'
                    : 'text-ink-600 hover:bg-ink-50'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Contenu de la section active */}
        <div className="md:col-span-8 space-y-5">
          <form onSubmit={handleSave} className="space-y-4">
            {/* Section 1 : Basic Details */}
            {activeSection === 1 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-ink-900">Détails de base</h3>
                <div>
                  <label className="text-xs font-semibold text-ink-700">Nom du calendrier *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!slug) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                    }}
                    placeholder="Ex: Entretien Découverte MLM"
                    className="mt-1 input text-sm w-full"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-ink-700">
                    Slug public de réservation *
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="entretien-decouverte"
                    className="mt-1 input text-sm w-full font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-ink-700">Type de calendrier</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="mt-1 select text-sm w-full"
                  >
                    <option value="PERSONAL_BOOKING">Personal Booking (1 prospect → 1 hôte)</option>
                    <option value="ROUND_ROBIN">
                      Round Robin (Rotation d&apos;équipe équitable)
                    </option>
                    <option value="CLASS_BOOKING">
                      Class Booking (Webinaire MLM multi-inscrits)
                    </option>
                    <option value="COLLECTIVE_BOOKING">
                      Collective Booking (Plusieurs hôtes requis)
                    </option>
                    <option value="EVENT_CALENDAR">Événement physique / Séminaire</option>
                    <option value="SERVICE_BOOKING">Prestation de service</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-ink-700">Groupe associé</label>
                  <select
                    value={groupId}
                    onChange={(e) => setGroupId(e.target.value)}
                    className="mt-1 select text-sm w-full"
                  >
                    <option value="">Aucun groupe (Indépendant)</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-ink-700">Description</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Expliquez à votre prospect ce qui sera abordé durant la séance..."
                    className="mt-1 input text-sm w-full"
                  />
                </div>
              </div>
            )}

            {/* Section 2 : Staff & Location */}
            {activeSection === 2 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-ink-900">Équipe & Lieu de réunion</h3>
                <p className="text-xs text-ink-500">
                  Déterminez les membres de l&apos;équipe assignés et l&apos;outil de
                  visioconférence utilisé.
                </p>
                <div className="p-4 rounded-xl bg-ink-50 border border-ink-100 text-xs text-ink-700 space-y-2">
                  <div className="flex items-center justify-between font-bold">
                    <span>Hôte principal (Vous)</span>
                    <span className="text-brand-600">Priorité Haute (1)</span>
                  </div>
                  <p className="text-ink-500">
                    Lieu par défaut : Google Meet / Zoom automatique (selon vos préférences
                    connectées).
                  </p>
                </div>
              </div>
            )}

            {/* Section 3 : Availability */}
            {activeSection === 3 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-ink-900">Plage horaire liée</h3>
                <p className="text-xs text-ink-500">
                  Ce calendrier utilise la plage horaire centralisée de votre compte. Vous pouvez la
                  modifier dans l&apos;onglet <strong>Disponibilité</strong>.
                </p>
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 text-xs text-blue-900">
                  ✓ Lié à la plage par défaut (08:00 - 17:00, Lun - Ven).
                </div>
              </div>
            )}

            {/* Section 4 : Booking Rules */}
            {activeSection === 4 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-ink-900">Règles de créneaux & Look Busy</h3>

                <div>
                  <label className="text-xs font-semibold text-ink-700">Durées proposées</label>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {[15, 30, 45, 60, 90].map((d) => {
                      const isSelected = durations.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              if (durations.length > 1) {
                                setDurations(durations.filter((x) => x !== d));
                              }
                            } else {
                              setDurations([...durations, d].sort((a, b) => a - b));
                            }
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
                            isSelected
                              ? 'bg-brand-50 border-brand-500 text-brand-700'
                              : 'bg-white border-ink-200 text-ink-600 hover:bg-ink-50'
                          }`}
                        >
                          {d} min
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-ink-700">
                      Intervalle de créneau (min)
                    </label>
                    <input
                      type="number"
                      min={5}
                      value={meetingInterval}
                      onChange={(e) => setMeetingInterval(parseInt(e.target.value, 10))}
                      className="mt-1 input text-sm w-full"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-ink-700">
                      Préavis minimum (heures)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={minNoticeHours}
                      onChange={(e) => setMinNoticeHours(parseInt(e.target.value, 10))}
                      className="mt-1 input text-sm w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-ink-700">Tampon avant (min)</label>
                    <input
                      type="number"
                      min={0}
                      value={preBuffer}
                      onChange={(e) => setPreBuffer(parseInt(e.target.value, 10))}
                      className="mt-1 input text-sm w-full"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-ink-700">Tampon après (min)</label>
                    <input
                      type="number"
                      min={0}
                      value={postBuffer}
                      onChange={(e) => setPostBuffer(parseInt(e.target.value, 10))}
                      className="mt-1 input text-sm w-full"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-ink-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-xs font-bold text-brand-700">
                        Effet &quot;Look Busy&quot; ({lookBusy}% masqués)
                      </label>
                      <p className="text-[11px] text-ink-500">
                        Masque aléatoirement mais de façon déterministe un pourcentage de vos
                        créneaux libres pour donner l&apos;impression d&apos;un agenda très demandé.
                      </p>
                    </div>
                    <span className="text-sm font-bold text-brand-600">{lookBusy}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={5}
                    value={lookBusy}
                    onChange={(e) => setLookBusy(parseInt(e.target.value, 10))}
                    className="mt-2 w-full accent-brand-600"
                  />
                </div>
              </div>
            )}

            {/* Section 5 : Form & Confirmation */}
            {activeSection === 5 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-ink-900">Formulaire & Confirmation</h3>

                <label className="flex items-center justify-between p-3 rounded-xl border border-ink-100 hover:bg-ink-50/50 cursor-pointer">
                  <div>
                    <span className="text-xs font-bold text-ink-800">
                      Sticky Contacts (Mémoire du prospect)
                    </span>
                    <p className="text-[11px] text-ink-500">
                      Pré-remplit les coordonnées si le prospect a déjà réservé
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={stickyContact}
                    onChange={(e) => setStickyContact(e.target.checked)}
                    className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl border border-ink-100 hover:bg-ink-50/50 cursor-pointer">
                  <div>
                    <span className="text-xs font-bold text-ink-800">
                      Case de consentement RGPD / WhatsApp
                    </span>
                    <p className="text-[11px] text-ink-500">
                      Exige l&apos;accord pour les rappels automatiques
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={consentBox}
                    onChange={(e) => setConsentBox(e.target.checked)}
                    className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
                  />
                </label>

                <div>
                  <label className="text-xs font-semibold text-ink-700">Type de confirmation</label>
                  <select
                    value={confirmationType}
                    onChange={(e) =>
                      setConfirmationType(e.target.value as 'THANK_YOU' | 'REDIRECT_URL')
                    }
                    className="mt-1 select text-sm w-full"
                  >
                    <option value="THANK_YOU">Afficher un message de remerciement</option>
                    <option value="REDIRECT_URL">Rediriger vers une URL personnalisée</option>
                  </select>
                </div>

                {confirmationType === 'THANK_YOU' ? (
                  <div>
                    <label className="text-xs font-semibold text-ink-700">
                      Message de confirmation
                    </label>
                    <textarea
                      rows={2}
                      value={confirmationMessage}
                      onChange={(e) => setConfirmationMessage(e.target.value)}
                      className="mt-1 input text-sm w-full"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-semibold text-ink-700">
                      URL de redirection *
                    </label>
                    <input
                      type="url"
                      value={redirectUrl}
                      onChange={(e) => setRedirectUrl(e.target.value)}
                      placeholder="https://monsite.com/merci"
                      className="mt-1 input text-sm w-full font-mono"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Section 6 : Payments */}
            {activeSection === 6 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-ink-900">
                  Paiements (Bictorys Mobile Money XOF & Stripe)
                </h3>

                <label className="flex items-center justify-between p-3 rounded-xl border border-ink-100 hover:bg-ink-50/50 cursor-pointer">
                  <div>
                    <span className="text-xs font-bold text-ink-800">Rendez-vous payant</span>
                    <p className="text-[11px] text-ink-500">
                      Exige un règlement avant la confirmation définitive du créneau
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={paymentRequired}
                    onChange={(e) => setPaymentRequired(e.target.checked)}
                    className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
                  />
                </label>

                {paymentRequired && (
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-ink-700">
                          Montant total *
                        </label>
                        <input
                          type="number"
                          min={100}
                          value={totalPrice}
                          onChange={(e) => setTotalPrice(parseInt(e.target.value, 10))}
                          className="mt-1 input text-sm w-full"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-ink-700">Devise</label>
                        <select
                          value={currency}
                          onChange={(e) => setCurrency(e.target.value)}
                          className="mt-1 select text-sm w-full"
                        >
                          <option value="XOF">XOF (FCFA - Wave, Orange Money, MTN)</option>
                          <option value="EUR">EUR (€ - Stripe Carte)</option>
                          <option value="USD">USD ($)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Section 7 : Notifications */}
            {activeSection === 7 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-ink-900">
                  Rappels automatiques multi-canaux
                </h3>
                <p className="text-xs text-ink-500">
                  Les emails et messages WhatsApp/SMS sont automatiquement envoyés aux étapes clés.
                </p>
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-ink-50 border border-ink-100 flex items-center justify-between">
                    <span>Confirmation immédiate</span>
                    <span className="font-bold text-emerald-600">Email + WhatsApp</span>
                  </div>
                  <div className="p-3 rounded-xl bg-ink-50 border border-ink-100 flex items-center justify-between">
                    <span>Rappel 24h avant</span>
                    <span className="font-bold text-emerald-600">WhatsApp / SMS</span>
                  </div>
                  <div className="p-3 rounded-xl bg-ink-50 border border-ink-100 flex items-center justify-between">
                    <span>Rappel 2h avant</span>
                    <span className="font-bold text-emerald-600">SMS Express</span>
                  </div>
                </div>
              </div>
            )}

            {/* Section 8 : Appearance */}
            {activeSection === 8 && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-ink-900">Apparence du Widget public</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setThemeStyle('NEO')}
                    className={`p-4 rounded-2xl border text-left transition ${
                      themeStyle === 'NEO'
                        ? 'border-brand-600 bg-brand-50/30 shadow-xs'
                        : 'border-ink-200 hover:border-ink-300'
                    }`}
                  >
                    <span className="text-xs font-bold text-ink-900">Style NEO (Recommandé)</span>
                    <p className="text-[11px] text-ink-500 mt-1">
                      Mise en page split-screen ultra-moderne avec récapitulatif à gauche.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setThemeStyle('CLASSIC')}
                    className={`p-4 rounded-2xl border text-left transition ${
                      themeStyle === 'CLASSIC'
                        ? 'border-brand-600 bg-brand-50/30 shadow-xs'
                        : 'border-ink-200 hover:border-ink-300'
                    }`}
                  >
                    <span className="text-xs font-bold text-ink-900">Style CLASSIC</span>
                    <p className="text-[11px] text-ink-500 mt-1">
                      Vue verticale compacte adaptée aux petits conteneurs et mobiles.
                    </p>
                  </button>
                </div>

                <div>
                  <label className="text-xs font-semibold text-ink-700">
                    Texte du bouton d&apos;action
                  </label>
                  <input
                    type="text"
                    value={buttonText}
                    onChange={(e) => setButtonText(e.target.value)}
                    className="mt-1 input text-sm w-full"
                  />
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-ink-100 flex items-center justify-between">
              <button type="button" onClick={onClose} className="btn btn-secondary text-xs">
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn btn-primary text-xs py-2 px-5 flex items-center gap-1.5"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {calendar ? 'Enregistrer les modifications' : 'Créer le calendrier'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Modal>
  );
}
