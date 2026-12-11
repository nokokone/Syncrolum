'use client';

import { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  Sliders,
  Check,
  Save,
  Loader2,
  ShieldCheck,
  Zap,
} from 'lucide-react';

export default function AgencyResellingPage() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  async function loadServices() {
    setLoading(true);
    try {
      const res = await fetch('/api/syncrolum/agency/reselling');
      if (res.ok) {
        const json = await res.json();
        setServices(json.services || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadServices();
  }, []);

  function handleMultiplierChange(serviceKey: string, mult: number) {
    setServices((prev) =>
      prev.map((s) => {
        if (s.serviceKey === serviceKey) {
          const resellPriceCents = Math.round(s.wholesalePriceCents * mult);
          return { ...s, markupMultiplier: mult, resellPriceCents };
        }
        return s;
      }),
    );
  }

  function handleToggle(serviceKey: string, enabled: boolean) {
    setServices((prev) => prev.map((s) => (s.serviceKey === serviceKey ? { ...s, enabled } : s)));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch('/api/syncrolum/agency/reselling', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configs: services }),
      });
      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2500);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Revente de Services & Refacturation (Rebilling)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Définissez vos marges sur les services à la consommation (WhatsApp, IA, prospection,
            hébergement).
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50 transition"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Enregistrer les tarifs
        </button>
      </div>

      {savedSuccess && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <Check className="h-4 w-4 text-emerald-600" />
          Les nouvelles marges ont été appliquées à tous les sous-comptes avec succès !
        </div>
      )}

      {/* Services List */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-teal-600 mr-2" />
            <span className="text-xs">Chargement des grilles tarifaires...</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {services.map((srv) => {
              const profit = srv.resellPriceCents - srv.wholesalePriceCents;
              const marginPercent = Math.round((profit / (srv.resellPriceCents || 1)) * 100);

              return (
                <div
                  key={srv.serviceKey}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={srv.enabled}
                        onChange={(e) => handleToggle(srv.serviceKey, e.target.checked)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 h-4 w-4"
                      />
                      <h3 className="text-sm font-bold text-slate-900">{srv.name}</h3>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500 font-medium">
                        {srv.unit}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
                      <span>
                        Coût de gros Syncrolum : <strong>{srv.wholesalePriceCents} FCFA</strong>
                      </span>
                      <span>•</span>
                      <span>
                        Prix client facturé :{' '}
                        <strong className="text-teal-700">{srv.resellPriceCents} FCFA</strong>
                      </span>
                      <span>•</span>
                      <span className="text-emerald-700 font-bold">
                        Votre profit : +{profit} FCFA ({marginPercent}%)
                      </span>
                    </div>
                  </div>

                  {/* Multiplier Slider */}
                  <div className="flex items-center gap-3 w-full md:w-64">
                    <span className="text-xs text-slate-400 font-medium">1x</span>
                    <input
                      type="range"
                      min="1.0"
                      max="5.0"
                      step="0.1"
                      value={srv.markupMultiplier}
                      onChange={(e) =>
                        handleMultiplierChange(srv.serviceKey, parseFloat(e.target.value))
                      }
                      className="w-full accent-teal-600 cursor-pointer"
                    />
                    <span className="rounded-lg bg-teal-50 border border-teal-200 px-2.5 py-1 text-xs font-bold text-teal-800 min-w-12 text-center">
                      x{srv.markupMultiplier.toFixed(1)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
