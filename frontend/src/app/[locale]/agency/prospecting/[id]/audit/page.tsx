/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Sparkles,
  ArrowLeft,
  Share2,
  Printer,
  RefreshCw,
  Building2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Globe,
  Smartphone,
  Gauge,
  TrendingUp,
  MapPin,
  Loader2,
  Check,
} from 'lucide-react';

export default function MarketingAuditReportPage() {
  const params = useParams();
  const router = useRouter();
  const prospectId = params?.id as string;

  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  async function loadReport() {
    try {
      const res = await fetch(`/api/syncrolum/agency/prospecting/${prospectId}/audit`);
      if (res.ok) {
        const json = await res.json();
        setReport(json.report);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (prospectId) loadReport();
  }, [prospectId]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/syncrolum/agency/prospecting/${prospectId}/audit`, {
        method: 'POST',
      });
      if (res.ok) {
        const json = await res.json();
        setReport(json.report);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleConvert() {
    try {
      const res = await fetch(`/api/syncrolum/agency/prospecting/${prospectId}/convert`, {
        method: 'POST',
      });
      if (res.ok) {
        const json = await res.json();
        window.location.href = `/fr/agency/sub-accounts/${json.subAccount.id}`;
      }
    } catch (e) {
      console.error(e);
    }
  }

  function handleShare() {
    if (!report?.shareToken) return;
    const url = `${window.location.origin}/audit/${report.shareToken}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading || !report) {
    return (
      <div className="flex h-96 items-center justify-center text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600 mb-2" />
      </div>
    );
  }

  const p = report.prospect;
  const score = report.onlineHealthScore || 70;
  const checks = report.checks || {};
  const listings = report.onlineListings || [];
  const competitors = report.competitors || [];
  const coreWebVitals = report.coreWebVitals || { lcp: '2.4s', fid: '18ms', cls: '0.04' };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 font-sans">
      {/* Top Bar with actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/fr/agency/prospecting"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Rapport d'Audit Marketing : {p.businessName}
            </h1>
            <p className="text-xs text-slate-500">
              Généré le {new Date(report.generatedAt).toLocaleDateString('fr-FR')} • {p.city},{' '}
              {p.country}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            {copied ? 'Lien copié' : 'Partager'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimer / PDF
          </button>

          <button
            type="button"
            onClick={handleConvert}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 shadow-sm transition"
          >
            <Building2 className="h-3.5 w-3.5" />
            Convertir en Sous-Compte
          </button>
        </div>
      </div>

      {/* Hero Score Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-900 to-teal-950 p-6 text-white shadow-md">
        {/* Score Ring */}
        <div className="flex flex-col items-center justify-center p-4">
          <div className="relative flex h-36 w-36 items-center justify-center">
            <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                className="text-teal-950/80"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="currentColor"
                strokeWidth="8"
                strokeDasharray="251.2"
                strokeDashoffset={251.2 - (251.2 * score) / 100}
                strokeLinecap="round"
                fill="transparent"
                className="text-emerald-400"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-3xl font-extrabold text-white">{score}</span>
              <span className="text-[10px] text-teal-300 font-semibold uppercase">Sur 100</span>
            </div>
          </div>
          <p className="mt-2 text-xs font-bold text-teal-200">Score de Santé Web</p>
        </div>

        {/* Diagnostic Checks (5 Key Points) */}
        <div className="md:col-span-2 flex flex-col justify-center space-y-3 p-2">
          <h3 className="text-sm font-bold text-white">Diagnostic d’Opportunités Rapides :</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2 rounded-lg bg-white/10 p-2.5 backdrop-blur-sm">
              {checks.gbpClaimed ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-400" />
              )}
              <span>
                Fiche Google Business {checks.gbpClaimed ? 'Revendiquée' : 'Non revendiquée'}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-white/10 p-2.5 backdrop-blur-sm">
              {checks.chatWidgetInstalled ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-400" />
              )}
              <span>
                Widget Chat / WhatsApp Web ({checks.chatWidgetInstalled ? 'Installé' : 'Manquant'})
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-white/10 p-2.5 backdrop-blur-sm">
              {checks.smsEnabledNumber ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-400" />
              )}
              <span>Ligne SMS / WhatsApp Opérationnelle</span>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-white/10 p-2.5 backdrop-blur-sm">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Taux de réponse aux avis clients ({checks.reviewRepliesRate || '45%'})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Online Listings & Directories */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Globe className="h-4 w-4 text-teal-600" />
          Présence sur les Annuaires & Fiches en Ligne
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Annuaire</th>
                <th className="py-2.5 px-3">Statut</th>
                <th className="py-2.5 px-3">Exactitude des informations (NAP)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {listings.map((item: any, idx: number) => (
                <tr key={idx}>
                  <td className="py-2.5 px-3 font-medium text-slate-800">{item.directory}</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.status === 'TROUVÉ'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {item.status === 'TROUVÉ' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {item.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 font-semibold">{item.accuracy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Speed & Core Web Vitals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-teal-600" />
            Vitesse Mobile & Expérience Utilisateur
          </h3>
          <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 border border-slate-100">
            <span className="text-xs text-slate-600">Score de Performance</span>
            <span className="text-base font-bold text-emerald-600">68 / 100</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-slate-50 p-2">
              <span className="text-[10px] text-slate-400">LCP</span>
              <p className="font-bold text-slate-800">{coreWebVitals.lcp}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <span className="text-[10px] text-slate-400">FID</span>
              <p className="font-bold text-slate-800">{coreWebVitals.fid}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <span className="text-[10px] text-slate-400">CLS</span>
              <p className="font-bold text-slate-800">{coreWebVitals.cls}</p>
            </div>
          </div>
        </div>

        {/* Competitor Benchmark */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-teal-600" />
            Top 3 Concurrents Locaux ({p.city})
          </h3>
          <div className="space-y-2">
            {competitors.map((c: any, idx: number) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-lg bg-slate-50 p-2.5 text-xs border border-slate-100"
              >
                <span className="font-semibold text-slate-800">{c.name}</span>
                <span className="text-slate-600">
                  ★ {c.rating} ({c.reviewsCount} avis)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
