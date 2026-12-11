'use client';

import React, { useState, useEffect } from 'react';
import {
  PhoneCall,
  MessageSquare,
  DollarSign,
  TrendingUp,
  Calendar,
  Loader2,
  Clock,
  Layers,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export function UsageSummaryTab() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  const fetchUsage = async () => {
    setLoading(true);
    try {
      const res = await api<any>('/api/syncrolum/settings/phone/usage?days=30');
      setData(res);
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la récupération des statistiques', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsage();
  }, []);

  if (loading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center text-slate-400 gap-2">
        <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
        <span className="text-xs">Calcul de votre consommation téléphonique...</span>
      </div>
    );
  }

  const calls = data?.calls || {
    totalMinutes: 0,
    inboundMinutes: 0,
    outboundMinutes: 0,
    costCents: 0,
  };
  const sms = data?.sms || { total: 0, sent: 0, received: 0, mmsSent: 0, costCents: 0 };
  const daily = data?.dailyHistory || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Résumé d’utilisation téléphonique
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Consommation consolidée des 30 derniers jours pour vos appels, SMS, MMS et numéros loués.
        </p>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Calls KPI */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Appels Téléphoniques
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <PhoneCall className="h-4 w-4" />
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-2xl font-extrabold text-slate-900">
              {calls.totalMinutes} <span className="text-xs font-semibold text-slate-500">min</span>
            </div>
            <div className="text-xs font-semibold text-teal-700">
              Coût estimé : ${(calls.costCents / 100).toFixed(2)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-[11px] text-slate-600">
            <div className="flex items-center gap-1.5">
              <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600" />
              <span>
                Entrants : <strong>{calls.inboundMinutes} min</strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <ArrowUpRight className="h-3.5 w-3.5 text-teal-600" />
              <span>
                Sortants : <strong>{calls.outboundMinutes} min</strong>
              </span>
            </div>
          </div>
        </div>

        {/* SMS & MMS KPI */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              SMS & MMS
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <MessageSquare className="h-4 w-4" />
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-2xl font-extrabold text-slate-900">
              {sms.total} <span className="text-xs font-semibold text-slate-500">messages</span>
            </div>
            <div className="text-xs font-semibold text-teal-700">
              Coût estimé : ${(sms.costCents / 100).toFixed(2)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-[11px] text-slate-600">
            <div>
              Envoyés : <strong>{sms.sent}</strong>
            </div>
            <div>
              Reçus : <strong>{sms.received}</strong>
            </div>
          </div>
        </div>

        {/* Total Cost KPI */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Coût Total Consolidé
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-2xl font-extrabold text-teal-700">
              ${(data?.totalCostCents / 100).toFixed(2)}
            </div>
            <div className="text-xs text-slate-500">
              Facturé au débit du portefeuille d'organisation
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-600 flex justify-between">
            <span>{data?.activeNumbersCount || 0} numéros actifs</span>
            <span>
              Abonnements : <strong>${((data?.numbersCostCents || 0) / 100).toFixed(2)}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Daily Usage History (7 days) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-teal-600" />
            <h3 className="text-sm font-bold text-slate-900">Historique des 7 derniers jours</h3>
          </div>
          <span className="text-xs text-slate-400">Ventilation quotidienne</span>
        </div>

        <div className="space-y-2.5">
          {daily.map((day: any) => (
            <div
              key={day.date}
              className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs text-slate-700 hover:bg-slate-100/70 transition"
            >
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-slate-400" />
                <span className="font-semibold text-slate-900">
                  {new Date(day.date).toLocaleDateString('fr-FR', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
              </div>

              <div className="flex items-center gap-6">
                <span className="text-slate-600">
                  <strong className="text-slate-900">{day.callsMinutes}</strong> min d'appels
                </span>
                <span className="text-slate-600">
                  <strong className="text-slate-900">{day.smsCount}</strong> SMS
                </span>
                <span className="font-bold text-teal-700 w-16 text-right">
                  ${(day.costCents / 100).toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Numbers Cost Breakdown */}
      {data?.numbersList?.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Abonnements mensuels par numéro</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {data.numbersList.map((num: any) => (
              <div key={num.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900">{num.e164Number}</span>
                  <span className="text-slate-500 ml-2">
                    ({num.friendlyName || num.numberType})
                  </span>
                </div>
                <div className="font-semibold text-slate-800">
                  ${(num.monthlyPriceCents / 100).toFixed(2)} / mois
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
