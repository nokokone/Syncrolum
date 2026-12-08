/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { ClinicalEncounterDTO, PrescriptionDTO } from '@/types/lot5';

export interface ClinicalConsultationCockpitProps {
  locationId?: string;
  initialEncounter?: ClinicalEncounterDTO | null;
  initialPrescription?: PrescriptionDTO | null;
  onCloseSuccess?: (updated: ClinicalEncounterDTO) => void;
}

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

function formatXof(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(Math.round(amount))} XOF`;
}

export function ClinicalConsultationCockpit({
  locationId = 'loc_abj_med_01',
  initialEncounter = null,
  initialPrescription = null,
  onCloseSuccess,
}: ClinicalConsultationCockpitProps) {
  const [encounter, setEncounter] = useState<ClinicalEncounterDTO | null>(initialEncounter);
  const [prescription, setPrescription] = useState<PrescriptionDTO | null>(initialPrescription);
  const [loading, setLoading] = useState<boolean>(!initialEncounter);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Chronomètre & état Box
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(
    initialEncounter?.elapsedSeconds ?? 0,
  );
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [emergencyActive, setEmergencyActive] = useState<boolean>(false);
  const [ecgCaptured, setEcgCaptured] = useState<boolean>(false);
  const [isClosing, setIsClosing] = useState<boolean>(false);

  // Formulaire observations cliniques
  const [chiefComplaint, setChiefComplaint] = useState<string>(
    initialEncounter?.chiefComplaint ?? '',
  );
  const [cardiacExam, setCardiacExam] = useState<string>(
    'B1 et B2 bien audibles et réguliers. Pas de souffle cardiaque surajouté.',
  );
  const [pulmonaryExam, setPulmonaryExam] = useState<string>(
    'Murmure vésiculaire physiologique bilatéral et symétrique.',
  );
  const [vascularExam, setVascularExam] = useState<string>(
    "Pas d'œdème des membres inférieurs (OMI). Signe du godet négatif bilatéral.",
  );
  const [toleranceNote, setToleranceNote] = useState<string>(
    'Bonne tolérance thérapeutique. Pas de vertiges orthostatiques déclarés.',
  );

  const notify = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    if (initialEncounter) return;
    let cancelled = false;

    async function loadActiveEncounter() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/lot5/clinical/admissions?locationId=${encodeURIComponent(locationId)}`,
          { headers: { 'x-location-id': locationId } },
        );
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json?.error?.message || 'Impossible de charger la consultation active.');
        }

        const list: ClinicalEncounterDTO[] = Array.isArray(json.data) ? json.data : [];
        const active = list.find((item) => item.stage === 'IN_CONSULTATION') || list[0] || null;

        if (!cancelled) {
          setEncounter(active);
          if (active) {
            setElapsedSeconds(active.elapsedSeconds ?? 0);
            setChiefComplaint(active.chiefComplaint ?? '');
          }
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Erreur réseau lors du chargement du dossier.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadActiveEncounter();
    return () => {
      cancelled = true;
    };
  }, [locationId, initialEncounter]);

  useEffect(() => {
    if (isPaused || !encounter) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPaused, encounter]);

  const vitals = encounter?.latestVitals ?? null;

  const initials = useMemo(() => {
    if (!encounter?.patientName) return 'PT';
    return encounter.patientName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }, [encounter?.patientName]);

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(`${label} copié dans le presse-papier.`);
    } catch {
      notify(`Impossible de copier ${label}.`);
    }
  };

  const handleCaptureEcg = async () => {
    setEcgCaptured(true);
    notify('Bandelette ECG D2 archivée dans le dossier clinique.');
    if (encounter) {
      await fetch(`/api/lot5/clinical/encounters/${encounter.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-location-id': locationId,
        },
        body: JSON.stringify({
          elapsedSeconds,
          clinicalNotes: {
            chiefComplaint,
            cardiacExam,
            pulmonaryExam,
            vascularExam,
            toleranceNote,
            ecgCapturedAt: new Date().toISOString(),
          },
        }),
      }).catch(() => null);
    }
    window.setTimeout(() => setEcgCaptured(false), 2400);
  };

  const handleCloseConsultation = async () => {
    if (!encounter || isClosing) return;
    setIsClosing(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/lot5/clinical/encounters/${encounter.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-location-id': locationId,
        },
        body: JSON.stringify({
          closeConsultation: true,
          elapsedSeconds,
          chiefComplaint,
          clinicalNotes: {
            chiefComplaint,
            cardiacExam,
            pulmonaryExam,
            vascularExam,
            toleranceNote,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || 'Échec de la clôture de consultation.');
      }

      const updated: ClinicalEncounterDTO = json.data;
      setEncounter(updated);
      setIsPaused(true);
      notify(`Consultation ${updated.dossierRef} clôturée et transmise au guichet facturation.`);
      onCloseSuccess?.(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la clôture.');
    } finally {
      setIsClosing(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full rounded-xl bg-card-bg border border-border-subtle p-6 text-text-secondary font-body-compact">
        Chargement du cockpit de consultation clinique ({locationId})...
      </div>
    );
  }

  if (errorMsg && !encounter) {
    return (
      <div className="w-full rounded-xl bg-error-surface border border-red-200 p-5 text-error-base font-body-compact">
        {errorMsg}
      </div>
    );
  }

  if (!encounter) {
    return (
      <div className="w-full rounded-xl bg-card-bg border border-border-subtle p-6 text-text-secondary font-body-compact">
        Aucune consultation active dans la file du sous-compte ({locationId}).
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full gap-5">
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 end-6 z-50 bg-sidebar-agency text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2.5 text-body-compact"
        >
          <span className="material-symbols-outlined text-primary-accent text-lg">
            check_circle
          </span>
          <span>{toastMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-error-surface border border-red-200 p-3.5 text-error-base text-body-compact font-medium"
        >
          {errorMsg}
        </div>
      )}

      {/* Top Broadcast & Live State Banner */}
      <section className="w-full bg-card-bg rounded-xl border border-border-subtle shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-success-surface flex items-center justify-center shrink-0 text-success-text">
              <span className="material-symbols-outlined text-xl">campaign</span>
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-caption font-semibold bg-success-surface text-success-text">
                  <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                  Consultation en cours • {encounter.boxCode || 'Box 04'}
                </span>
                <span className="font-code-snippet text-code-snippet text-text-muted bg-surface-muted px-2 py-0.5 rounded">
                  {locationId} / {encounter.dossierRef}
                </span>
              </div>
              <p className="font-form-label text-on-surface font-semibold truncate">
                {encounter.patientName} orienté vers {encounter.boxCode || 'Box 04'} (
                {encounter.specialty})
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-0.5 text-caption text-text-muted">
                <span className="inline-flex items-center gap-1 text-secondary">
                  <span className="material-symbols-outlined text-xs">volume_up</span>
                  Audio hall central diffusé
                </span>
                <span className="inline-flex items-center gap-1 text-secondary">
                  <span className="material-symbols-outlined text-xs">tv</span>
                  Affichage borne active
                </span>
                <span className="inline-flex items-center gap-1 text-secondary">
                  <span className="material-symbols-outlined text-xs">send</span>
                  WhatsApp &amp; SMS synchronisés
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-5 pt-2 lg:pt-0">
            <div className="flex flex-col items-end">
              <span className="font-table-header text-text-muted uppercase tracking-wider">
                Durée Actuelle
              </span>
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    emergencyActive
                      ? 'bg-error animate-ping'
                      : isPaused
                        ? 'bg-tertiary'
                        : 'bg-secondary animate-pulse'
                  }`}
                />
                <span
                  id="consultation-timer"
                  className="font-kpi-metric font-code-snippet tabular-nums text-on-surface"
                >
                  {formatDuration(elapsedSeconds)}
                </span>
              </div>
              <span className="font-caption text-text-muted">Étape : {encounter.stage}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="h-9 px-3.5 rounded-lg bg-surface-muted hover:bg-slate-200 text-text-secondary font-form-label flex items-center gap-1.5 transition-colors"
              >
                <span className="material-symbols-outlined text-base">
                  {isPaused ? 'play_arrow' : 'pause'}
                </span>
                <span className="hidden sm:inline">{isPaused ? 'Reprendre' : 'Pause'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmergencyActive((v) => !v);
                  notify(
                    !emergencyActive
                      ? `Alerte d'urgence médicale déclenchée sur ${encounter.boxCode || 'Box 04'}.`
                      : "Alerte d'urgence levée.",
                  );
                }}
                className={`h-9 px-3.5 rounded-lg font-form-label flex items-center gap-1.5 transition-colors ${
                  emergencyActive
                    ? 'bg-error text-white'
                    : 'bg-error-surface hover:bg-red-100 text-error-base'
                }`}
              >
                <span className="material-symbols-outlined text-base">emergency</span>
                <span>Urgence Box</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Patient Identity & Critical Biometrics */}
      <section className="w-full bg-card-bg rounded-xl border border-border-subtle shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="relative w-14 h-14 rounded-xl bg-surface-container-high flex items-center justify-center font-kpi-metric text-primary shrink-0">
              {initials}
              <span className="absolute -bottom-1 -end-1 w-4 h-4 bg-secondary rounded-full" />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline-h1 text-on-surface">{encounter.patientName}</h1>
                {typeof encounter.patientAge === 'number' && (
                  <span className="font-caption px-2 py-0.5 rounded bg-surface-muted text-text-secondary font-medium">
                    {encounter.patientAge} ans
                  </span>
                )}
                {encounter.patientGender && (
                  <span className="font-caption px-2 py-0.5 rounded bg-surface-muted text-text-secondary font-medium">
                    Sexe : {encounter.patientGender}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 font-caption text-text-muted">
                <span className="flex items-center gap-1">
                  <span className="text-text-secondary font-medium">N° Dossier :</span>
                  <span className="font-code-snippet text-on-surface font-semibold">
                    {encounter.dossierRef}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(encounter.dossierRef, 'N° Dossier')}
                    className="text-text-muted hover:text-primary"
                    title="Copier identifiant"
                  >
                    <span className="material-symbols-outlined text-xs">content_copy</span>
                  </button>
                </span>
                {encounter.insuranceLabel && (
                  <span className="text-text-secondary font-medium">
                    Couverture : {encounter.insuranceLabel}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-surface-muted px-3.5 py-2 rounded-lg self-start lg:self-auto">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary font-bold text-xs">
              {encounter.practitionerName
                .split(/\s+/)
                .slice(-2)
                .map((s) => s[0])
                .join('')}
            </div>
            <div className="flex flex-col">
              <span className="font-form-label text-on-surface font-semibold leading-tight">
                {encounter.practitionerName}
              </span>
              <span className="font-caption text-text-muted leading-tight">
                {encounter.specialty}
              </span>
            </div>
          </div>
        </div>

        {encounter.criticalAllergies.length > 0 && (
          <div className="my-3 p-3.5 rounded-lg bg-error-surface flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <span className="material-symbols-outlined text-error-base text-xl shrink-0 mt-0.5">
                warning
              </span>
              <div>
                <span className="font-section-h2 text-error-base uppercase tracking-wider block">
                  Contre-indication / Allergie : {encounter.criticalAllergies.join(' & ')}
                </span>
                <p className="font-body-compact text-error-base mt-0.5">
                  Vérification systématique activée avant toute prescription ou acte.
                </p>
              </div>
            </div>
            <span className="font-caption bg-card-bg text-error-base font-semibold px-2.5 py-1 rounded shadow-sm self-start sm:self-center shrink-0">
              Alerte Clinique Validée
            </span>
          </div>
        )}

        {/* 6 Constantes Vitales */}
        <div className="pt-3">
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-table-header text-text-muted uppercase tracking-wider">
              Constantes d&apos;Entrée Triage
              {vitals?.measuredBy ? ` (${vitals.measuredBy})` : ''}
            </span>
            <span className="font-caption text-secondary flex items-center gap-1 font-medium">
              <span className="material-symbols-outlined text-xs">verified</span>
              Données synchronisées
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div className="bg-surface-muted rounded-lg p-2.5 flex flex-col">
              <span className="font-caption text-text-secondary">Tension Artérielle</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-kpi-metric-mobile text-on-surface font-code-snippet font-bold tabular-nums">
                  {vitals?.bloodPressure ?? '—'}
                </span>
                <span className="font-caption text-text-muted">mmHg</span>
              </div>
            </div>

            <div className="bg-surface-muted rounded-lg p-2.5 flex flex-col">
              <span className="font-caption text-text-secondary">Fréquence Cardiaque</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-kpi-metric-mobile text-on-surface font-code-snippet font-bold tabular-nums">
                  {vitals?.heartRateBpm ?? '—'}
                </span>
                <span className="font-caption text-text-muted">bpm</span>
              </div>
            </div>

            <div className="bg-surface-muted rounded-lg p-2.5 flex flex-col">
              <span className="font-caption text-text-secondary">Saturation SpO2</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-kpi-metric-mobile text-on-surface font-code-snippet font-bold tabular-nums">
                  {vitals?.spo2Pct ?? '—'}
                </span>
                <span className="font-caption text-text-muted">%</span>
              </div>
            </div>

            <div className="bg-surface-muted rounded-lg p-2.5 flex flex-col">
              <span className="font-caption text-text-secondary">Glycémie à jeun</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-kpi-metric-mobile text-on-surface font-code-snippet font-bold tabular-nums">
                  {vitals?.glycemiaGL ?? '—'}
                </span>
                <span className="font-caption text-text-muted">g/L</span>
              </div>
            </div>

            <div className="bg-surface-muted rounded-lg p-2.5 flex flex-col">
              <span className="font-caption text-text-secondary">Poids corporel</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-kpi-metric-mobile text-on-surface font-code-snippet font-bold tabular-nums">
                  {vitals?.weightKg ?? '—'}
                </span>
                <span className="font-caption text-text-muted">kg</span>
              </div>
            </div>

            <div className="bg-surface-muted rounded-lg p-2.5 flex flex-col">
              <span className="font-caption text-text-secondary">Indice de Masse (IMC)</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-kpi-metric-mobile text-on-surface font-code-snippet font-bold tabular-nums">
                  {vitals?.bmi ?? '—'}
                </span>
                <span className="font-caption text-text-muted">kg/m²</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workspace 2 colonnes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 w-full items-start">
        <div className="lg:col-span-8 flex flex-col gap-5 w-full">
          {/* Télémétrie ECG */}
          <section className="w-full bg-card-bg rounded-xl border border-border-subtle shadow-sm p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <h2 className="font-section-h2 text-on-surface">
                  Télémétrie Dérivée {encounter.boxCode || 'Box 04'} — Tracé D2 en Continu
                </h2>
                <span className="font-caption text-text-muted">Débit 25 mm/s • Gain 10 mm/mV</span>
              </div>
              <button
                type="button"
                id="btn-capture-ecg"
                onClick={handleCaptureEcg}
                className={`h-8 px-3 rounded font-body-compact flex items-center gap-1.5 transition-colors ${
                  ecgCaptured
                    ? 'bg-success-surface text-success-text'
                    : 'bg-surface-muted hover:bg-slate-200 text-text-secondary'
                }`}
              >
                <span className="material-symbols-outlined text-sm">
                  {ecgCaptured ? 'check' : 'screenshot_region'}
                </span>
                <span>{ecgCaptured ? 'Bandelette D2 Archivée' : 'Capturer bandelette ECG'}</span>
              </button>
            </div>

            <div className="relative w-full h-40 rounded-lg bg-sidebar-agency overflow-hidden flex flex-col justify-between p-3.5">
              <div className="relative z-10 flex items-center justify-between text-white/90 font-code-snippet text-code-snippet">
                <div className="flex items-center gap-4">
                  <span className="text-primary-accent font-bold">
                    {vitals?.ecgLead ?? 'DII SYNCHRONE'}
                  </span>
                  <span>
                    FC:{' '}
                    <strong className="text-white font-bold">
                      {vitals?.heartRateBpm ?? 74} BPM
                    </strong>
                  </span>
                  <span>PR: {vitals?.prMs ?? 148} ms</span>
                  <span>QRS: {vitals?.qrsMs ?? 82} ms</span>
                  <span>QTc: {vitals?.qtcMs ?? 412} ms</span>
                </div>
                <span className="text-xs text-sidebar-agency-text uppercase tracking-widest">
                  Signal Stable
                </span>
              </div>

              <div className="relative z-10 w-full h-20 my-auto flex items-center">
                <svg
                  className="w-full h-full text-primary-accent"
                  fill="none"
                  preserveAspectRatio="none"
                  viewBox="0 0 1000 100"
                >
                  <path
                    d="M 0 50 L 80 50 L 90 45 L 95 50 L 100 58 L 105 10 L 112 85 L 118 50 L 145 42 L 155 50 L 280 50 L 290 45 L 295 50 L 300 58 L 305 10 L 312 85 L 318 50 L 345 42 L 355 50 L 480 50 L 490 45 L 495 50 L 500 58 L 505 10 L 512 85 L 518 50 L 545 42 L 555 50 L 680 50 L 690 45 L 695 50 L 700 58 L 705 10 L 712 85 L 718 50 L 745 42 L 755 50 L 880 50 L 890 45 L 895 50 L 900 58 L 905 10 L 912 85 L 918 50 L 945 42 L 955 50 L 1000 50"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                  />
                </svg>
              </div>

              <div className="relative z-10 flex items-center justify-between text-xs font-code-snippet text-sidebar-agency-text">
                <span>Rythme sinusal régulier</span>
                <span>Électrodes connectées</span>
              </div>
            </div>
          </section>

          {/* Formulaire observations cliniques */}
          <section className="w-full bg-card-bg rounded-xl border border-border-subtle shadow-sm p-5">
            <div className="flex items-center justify-between pb-3">
              <h2 className="font-section-h2 text-on-surface">
                Observations Cliniques du {encounter.boxCode || 'Box 04'}
              </h2>
              <span className="font-caption text-text-muted">Horodatage continu</span>
            </div>

            <div className="flex flex-col gap-3.5">
              <div>
                <label className="block font-form-label text-on-surface mb-1">
                  Motif de consultation &amp; Anamnèse
                </label>
                <input
                  type="text"
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-surface-muted border border-border-subtle font-body-compact text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-form-label text-on-surface mb-1">
                    Auscultation Cardiaque
                  </label>
                  <textarea
                    rows={2}
                    value={cardiacExam}
                    onChange={(e) => setCardiacExam(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-surface-muted border border-border-subtle font-body-compact text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  />
                </div>
                <div>
                  <label className="block font-form-label text-on-surface mb-1">
                    Auscultation Pulmonaire &amp; Respiratoire
                  </label>
                  <textarea
                    rows={2}
                    value={pulmonaryExam}
                    onChange={(e) => setPulmonaryExam(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-surface-muted border border-border-subtle font-body-compact text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-form-label text-on-surface mb-1">
                    Examen Vasculaire &amp; Membres Inférieurs
                  </label>
                  <input
                    type="text"
                    value={vascularExam}
                    onChange={(e) => setVascularExam(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-surface-muted border border-border-subtle font-body-compact text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label className="block font-form-label text-on-surface mb-1">
                    Tolérance au traitement antérieur
                  </label>
                  <input
                    type="text"
                    value={toleranceNote}
                    onChange={(e) => setToleranceNote(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-surface-muted border border-border-subtle font-body-compact text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Ordonnance associée */}
          {prescription && (
            <section className="w-full bg-card-bg rounded-xl border border-border-subtle shadow-sm p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <div>
                  <h2 className="font-section-h2 text-on-surface">
                    Décision Thérapeutique &amp; Ordonnance Associée
                  </h2>
                  <span className="font-caption text-text-muted">
                    Ordonnance {prescription.prescriptionRef} • {prescription.eidasStandard}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded text-caption font-semibold bg-success-surface text-success-text">
                  {prescription.status}
                </span>
              </div>

              <div className="w-full overflow-x-auto rounded-lg bg-surface-muted">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="text-table-header text-text-muted uppercase tracking-wider text-start">
                      <th className="p-2.5 ps-4">Molécule &amp; Posologie</th>
                      <th className="p-2.5">Durée</th>
                      <th className="p-2.5 pe-4 text-end">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle/40 font-body-compact">
                    {prescription.items.map((item) => (
                      <tr key={item.id}>
                        <td className="p-2.5 ps-4">
                          <div className="font-semibold text-on-surface">{item.drugName}</div>
                          <div className="font-caption text-text-muted">{item.dosageSchedule}</div>
                        </td>
                        <td className="p-2.5 font-code-snippet text-on-surface">
                          {item.durationLabel || '—'}
                        </td>
                        <td className="p-2.5 pe-4 text-end">
                          <span className="px-2 py-0.5 rounded text-caption bg-card-bg text-secondary font-medium">
                            {item.safetyStatusLabel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        {/* Colonne droite : Tiers-payant & clôture */}
        <div className="lg:col-span-4 flex flex-col gap-5 w-full">
          <section className="w-full bg-card-bg rounded-xl border border-border-subtle shadow-sm p-5">
            <div className="flex items-center justify-between pb-3">
              <span className="font-table-header text-text-muted uppercase tracking-wider">
                Prise en Charge &amp; Tiers-Payant
              </span>
              <span className="font-caption px-2 py-0.5 rounded bg-success-surface text-success-text font-semibold">
                Actif
              </span>
            </div>

            <div className="space-y-2 pt-1 font-body-compact">
              <div className="flex justify-between py-1 border-b border-border-subtle/40">
                <span className="text-text-muted">Tarif acte :</span>
                <span className="font-code-snippet font-semibold text-on-surface tabular-nums">
                  {formatXof(encounter.feeTotalXof)}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-border-subtle/40">
                <span className="text-text-muted">Part Assureur :</span>
                <span className="font-code-snippet font-semibold text-secondary tabular-nums">
                  {formatXof(encounter.insurerShareXof)}
                </span>
              </div>
              <div className="flex justify-between py-1 items-baseline">
                <span className="font-medium text-on-surface">Ticket modérateur :</span>
                <span className="font-kpi-metric-mobile font-code-snippet text-on-surface font-bold tabular-nums">
                  {formatXof(encounter.patientCopayXof)}
                </span>
              </div>
            </div>
          </section>

          <section className="w-full bg-card-bg rounded-xl border border-border-subtle shadow-sm p-5 flex flex-col gap-3">
            <span className="font-table-header text-text-muted uppercase tracking-wider">
              Actions d&apos;Achèvement de Consultation
            </span>

            <button
              type="button"
              id="btn-close-consultation"
              disabled={isClosing || encounter.stage === 'CLOSED_INVOICED'}
              onClick={handleCloseConsultation}
              className="w-full h-11 px-4 rounded-lg bg-primary hover:bg-primary-hover disabled:opacity-60 text-on-primary font-form-label font-semibold flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <span className="material-symbols-outlined text-lg">
                {encounter.stage === 'CLOSED_INVOICED' ? 'done' : 'check_circle'}
              </span>
              <span>
                {isClosing
                  ? 'Clôture en cours...'
                  : encounter.stage === 'CLOSED_INVOICED'
                    ? 'Consultation Clôturée'
                    : 'Clôturer la Consultation & Mettre à jour le CRM'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full h-9 px-3 rounded-lg bg-surface-muted hover:bg-slate-200 text-text-secondary font-form-label flex items-center justify-center gap-2 transition-colors"
            >
              <span className="material-symbols-outlined text-base">print</span>
              <span>Imprimer la Fiche d&apos;Observation</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
