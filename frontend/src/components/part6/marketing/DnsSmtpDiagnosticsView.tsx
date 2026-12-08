/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Globe,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Terminal,
  Server,
  Plus,
  Copy,
  ExternalLink,
  ChevronRight,
  Filter,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { DnsDomainConfig, SmtpRawLog } from '@/types/part6';
import {
  MOCK_DNS_CONFIG,
  MOCK_SMTP_LOGS,
  MOCK_CLINICAL_LOCATION_PART6,
} from '@/lib/part6/mock-data';

export function DnsSmtpDiagnosticsView() {
  const [domain, setDomain] = useState<DnsDomainConfig>(MOCK_DNS_CONFIG);
  const [logs, setLogs] = useState<SmtpRawLog[]>(MOCK_SMTP_LOGS);
  const [logFilter, setLogFilter] = useState<'ALL' | 'SUCCESS_250' | 'ERROR_4XX_5XX'>('ALL');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const dnsRecords = [
    {
      type: domain.spfRecord.type,
      host: domain.spfRecord.host,
      value: domain.spfRecord.value,
      status: domain.spfRecord.verified ? 'Vérifié' : 'En attente',
    },
    {
      type: domain.dkimRecord.type,
      host: domain.dkimRecord.host,
      value: domain.dkimRecord.value,
      status: domain.dkimRecord.verified ? 'Vérifié' : 'En attente',
    },
    {
      type: domain.dmarcRecord.type,
      host: domain.dmarcRecord.host,
      value: domain.dmarcRecord.value,
      status: domain.dmarcRecord.verified ? 'Vérifié' : 'En attente',
    },
    {
      type: domain.cnameRecord.type,
      host: domain.cnameRecord.host,
      value: domain.cnameRecord.value,
      status: domain.cnameRecord.verified ? 'Vérifié' : 'En attente',
    },
    {
      type: domain.mxRecord.type,
      host: domain.mxRecord.host,
      value: domain.mxRecord.value,
      status: domain.mxRecord.verified ? 'Vérifié' : 'En attente',
    },
  ];

  const filteredLogs = logs.filter((l) => {
    if (logFilter === 'SUCCESS_250') return l.code === 250;
    if (logFilter === 'ERROR_4XX_5XX') return l.code >= 400;
    return true;
  });

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* 1. HEADER DU DOMAINE & STATUT DNS */}
      <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary px-2.5 py-0.5 bg-primary-surface rounded-full">
              Infrastructure DNS & Diagnostic SMTP
            </span>
            <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Score : {domain.deliverabilityScore}/100
            </span>
          </div>
          <h1 className="text-xl font-bold text-text-primary mt-1 flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary" />
            {domain.domain}
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            IP Dédiée : <strong className="font-mono text-text-primary">{domain.ipAddress}</strong>{' '}
            (Abidjan DC1) · Serveur :{' '}
            <strong className="font-mono text-text-primary">{domain.serverNode}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Vérifier la propagation DNS
          </button>
        </div>
      </div>

      {/* 2. TABLEAU DES 5 ENREGISTREMENTS CLÉS DNS (SPF, DKIM, DMARC, CNAME, MX) */}
      <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-border-subtle pb-3">
          <h2 className="text-sm font-bold text-text-primary">
            Enregistrements DNS d&apos;Authentification
          </h2>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            Tous les enregistrements sont valides (eIDAS Ready)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-border-subtle text-text-secondary font-semibold">
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Hôte / Clé</th>
                <th className="py-2.5 px-3">Valeur / Cible</th>
                <th className="py-2.5 px-3">Statut</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle font-mono text-[11px]">
              {dnsRecords.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded font-bold bg-slate-100 text-text-primary">
                      {r.type}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-text-primary">{r.host}</td>
                  <td className="py-3 px-3 text-text-secondary max-w-md truncate">{r.value}</td>
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleCopy(`rec_${i}`, r.value)}
                      className="px-2 py-1 rounded border border-border-subtle text-[10px] font-sans hover:bg-slate-100 inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedKey === `rec_${i}` ? 'Copié !' : 'Copier'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. CONSOLE D'INSPECTION DES LOGS BRUTS SMTP TLS 1.3 */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4 text-xs font-mono">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3 text-slate-300">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-white font-sans">
              Console de Télémétrie SMTP TLS 1.3 en Direct
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLogFilter('ALL')}
              className={`px-2.5 py-1 rounded text-[11px] font-sans font-semibold ${
                logFilter === 'ALL'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Tous ({logs.length})
            </button>
            <button
              type="button"
              onClick={() => setLogFilter('SUCCESS_250')}
              className={`px-2.5 py-1 rounded text-[11px] font-sans font-semibold ${
                logFilter === 'SUCCESS_250'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Code 250 OK
            </button>
            <button
              type="button"
              onClick={() => setLogFilter('ERROR_4XX_5XX')}
              className={`px-2.5 py-1 rounded text-[11px] font-sans font-semibold ${
                logFilter === 'ERROR_4XX_5XX'
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Erreurs 4xx / 5xx
            </button>
          </div>
        </div>

        {/* Lignes de logs brutes */}
        <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
          {filteredLogs.map((log, idx) => {
            const isSuccess = log.code === 250;
            return (
              <div
                key={idx}
                className="p-2.5 rounded bg-slate-950/80 border border-slate-800/80 flex items-start justify-between gap-3 text-[11px]"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">
                      {new Date(log.timestampIso).toLocaleTimeString('fr-FR')}
                    </span>
                    <span
                      className={`font-bold px-1.5 py-0.2 rounded text-[10px] ${
                        isSuccess
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-rose-950 text-rose-400 border border-rose-800'
                      }`}
                    >
                      {log.code} {log.level}
                    </span>
                    <span className="text-slate-400 truncate">&rarr; {log.clientIp}</span>
                  </div>
                  <div className="text-slate-300 pl-4">{log.message}</div>
                </div>

                <div className="text-right shrink-0 text-slate-400">
                  <span>{log.tlsVersion}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
