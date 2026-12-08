/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Code,
  Copy,
  ChevronRight,
  Filter,
  Search,
  X,
  FileText,
  AlertTriangle,
  Server,
  Building2,
  RefreshCw,
  Eye,
} from 'lucide-react';

interface AuditItem {
  id: string;
  timestamp: string;
  type: string;
  actor: string;
  target: string;
  severity: 'info' | 'warning' | 'critical';
  payload: Record<string, any>;
}

export default function FhirAuditPage() {
  const [selectedAudit, setSelectedAudit] = useState<AuditItem | null>(null);
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('ALL');

  const auditEvents: AuditItem[] = [
    {
      id: 'AUD-FHIR-10492',
      timestamp: '24/10/2024 · 18:22:15 GMT',
      type: 'MedicationRequest / eIDAS Seal',
      actor: 'Dr. Christian Yao (Ordre CI #10492)',
      target: 'Patient/PAT-2024-00892 (Moussa Touré)',
      severity: 'info',
      payload: {
        resourceType: 'AuditEvent',
        id: 'aud-10492',
        type: {
          system: 'http://dicom.nema.org/resources/ontology/DCM',
          code: '110100',
          display: 'Application Activity',
        },
        action: 'C',
        recorded: '2024-10-24T18:22:15Z',
        outcome: '0',
        agent: [{ who: { identifier: { value: 'DR-YAO-10492' } }, requestor: true }],
        entity: [{ what: { reference: 'MedicationRequest/ORD-2024-10492' } }],
      },
    },
    {
      id: 'AUD-FHIR-10491',
      timestamp: '24/10/2024 · 18:15:02 GMT',
      type: 'SecurityAlert / Pharmacovigilance Block',
      actor: 'Syncrolum Pharmacovigilance Engine',
      target: 'Patient/PAT-2024-00892 (Moussa Touré)',
      severity: 'warning',
      payload: {
        resourceType: 'AuditEvent',
        id: 'aud-10491',
        action: 'E',
        recorded: '2024-10-24T18:15:02Z',
        outcome: '8',
        outcomeDesc:
          'Action bloquée : Détection allergie pénicilline (Oedème de Quincke). Prescription amoxicilline interceptée.',
        entity: [{ what: { reference: 'AllergyIntolerance/allergy-penicillin' } }],
      },
    },
    {
      id: 'AUD-FHIR-10490',
      timestamp: '24/10/2024 · 17:58:40 GMT',
      type: 'Observation / ECG D2 Continuous Stream',
      actor: 'Box 2 Telemetry Monitor (InterSync Node #4)',
      target: 'Observation/ecg-d2-stream-892',
      severity: 'info',
      payload: {
        resourceType: 'Observation',
        id: 'ecg-d2-stream-892',
        status: 'final',
        code: { coding: [{ system: 'http://loinc.org', code: '8867-4', display: 'Heart rate' }] },
        valueQuantity: { value: 72, unit: 'bpm', system: 'http://unitsofmeasure.org' },
      },
    },
    {
      id: 'AUD-FHIR-10489',
      timestamp: '24/10/2024 · 17:30:10 GMT',
      type: 'PaymentNotice / Wave Settlement',
      actor: 'Wave Côte d’Ivoire Gateway Webhook',
      target: 'Invoice/FAC-2024-00892',
      severity: 'info',
      payload: {
        resourceType: 'PaymentNotice',
        id: 'pay-wav-90142',
        status: 'active',
        payment: { identifier: { value: 'WAV-90142' } },
        amount: { value: 6000, currency: 'XOF' },
      },
    },
    {
      id: 'AUD-FHIR-10488',
      timestamp: '24/10/2024 · 16:45:00 GMT',
      type: 'Encounter / CIMU Triage Admission',
      actor: 'Mme Aminata Bamba (Infirmière Triage)',
      target: 'Encounter/enc-cimu-892',
      severity: 'info',
      payload: {
        resourceType: 'Encounter',
        id: 'enc-cimu-892',
        status: 'in-progress',
        class: { code: 'EMER', display: 'emergency' },
        priority: { coding: [{ code: 'CIMU-2', display: 'Très Urgent' }] },
      },
    },
  ];

  const filteredEvents = auditEvents.filter((ev) => {
    if (filterType !== 'ALL' && !ev.type.toLowerCase().includes(filterType.toLowerCase()))
      return false;
    if (
      search &&
      !ev.actor.toLowerCase().includes(search.toLowerCase()) &&
      !ev.target.toLowerCase().includes(search.toLowerCase())
    )
      return false;
    return true;
  });

  const handleCopyJson = () => {
    if (!selectedAudit) return;
    navigator.clipboard.writeText(JSON.stringify(selectedAudit.payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-12">
      {/* 1. Bandeau Contextuel Sous-Compte */}
      <div className="bg-[#0B1320] text-slate-300 px-4 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-semibold text-white">Mode aperçu Sous-Compte :</span>
          <span className="text-teal-300 font-medium">Clinique Médicale Abidjan Nord</span>
          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono text-[11px] border border-slate-700">
            loc_abj_med_01
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/fr/app/clinical/pipeline"
            className="text-slate-300 hover:text-white transition flex items-center gap-1 font-medium"
          >
            <span>Pipeline Soins</span>
            <ChevronRight className="h-3 w-3" />
          </Link>
          <span className="text-slate-600">|</span>
          <Link
            href="/fr/agency/sub-accounts"
            className="text-teal-400 hover:text-teal-300 font-semibold transition"
          >
            Revenir à l&apos;Espace Agence &rarr;
          </Link>
        </div>
      </div>

      {/* 2. Topbar */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Registre d&apos;Audit Global · Flux HL7 FHIR R4
              </h1>
              <span className="bg-teal-50 text-teal-800 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-teal-200">
                InterSync Gateway v4.0.1
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Journal d&apos;audit probatoire certifié HDS, BCEAO et eIDAS · Rapprochement en temps
              réel
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Gateway Ping : 22 ms (Opérationnel)
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {/* 4 KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Événements d&apos;audit 24h
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                1 482
              </span>
              <span className="text-[11px] text-emerald-600 font-semibold">100% scellés</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Latence Passerelle FHIR
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-teal-700 tabular-nums">22 ms</span>
              <span className="text-[11px] text-slate-400 font-medium">Abidjan Nord</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Télétransmissions Ascoma
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold font-mono text-emerald-600 tabular-nums">
                100 %
              </span>
              <span className="text-[11px] text-slate-400 font-medium">Zéro rejet</span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <span className="text-slate-500 text-xs block font-medium">
              Conformité Réglementaire
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-base font-bold font-sans text-slate-900">HDS & eIDAS</span>
              <span className="text-[11px] text-emerald-600 font-bold">Certifié</span>
            </div>
          </div>
        </div>

        {/* Tableau d'Audit des Flux FHIR */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden space-y-4 p-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Filtrer par acteur, ressource..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-8 pl-9 pr-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="h-8 px-3 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 focus:border-teal-600 focus:outline-none"
              >
                <option value="ALL">Tous les types d&apos;événements</option>
                <option value="Medication">MedicationRequest</option>
                <option value="Observation">Observation</option>
                <option value="Payment">PaymentNotice</option>
                <option value="Security">SecurityAlert</option>
              </select>
            </div>
          </div>

          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-400 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Horodatage</th>
                <th className="py-3 px-4">Type d&apos;Événement</th>
                <th className="py-3 px-4">Acteur / Système</th>
                <th className="py-3 px-4">Ressource Cible</th>
                <th className="py-3 px-4">Sévérité</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {filteredEvents.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 text-slate-500 font-sans">{ev.timestamp}</td>
                  <td className="py-3 px-4 font-bold text-slate-900 font-sans">{ev.type}</td>
                  <td className="py-3 px-4 text-slate-700 font-sans font-medium">{ev.actor}</td>
                  <td className="py-3 px-4 text-teal-700 font-semibold">{ev.target}</td>
                  <td className="py-3 px-4 font-sans">
                    {ev.severity === 'warning' ? (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-bold border border-amber-200">
                        Avertissement
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                        Nominal
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedAudit(ev)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold font-sans transition"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Inspecter</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {/* Modal Inspecteur FHIR Event */}
      {selectedAudit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-[#08121E] text-slate-200 p-6 shadow-2xl border border-slate-800 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Code className="h-5 w-5 text-teal-400" />
                <h3 className="text-base font-bold text-white font-mono">
                  Inspecteur {selectedAudit.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAudit(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={handleCopyJson}
                className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-teal-300 font-semibold border border-slate-700 transition"
              >
                {copied ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? 'Copié !' : 'Copier JSON'}</span>
              </button>

              <pre className="max-h-[380px] overflow-y-auto p-4 rounded-xl bg-[#040910] border border-slate-800 font-mono text-[11px] text-teal-300 leading-relaxed">
                {JSON.stringify(selectedAudit.payload, null, 2)}
              </pre>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedAudit(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-white font-semibold text-xs hover:bg-slate-700"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
