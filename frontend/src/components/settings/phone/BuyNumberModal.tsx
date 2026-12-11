'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingBag,
  Filter,
  RefreshCw,
  Search,
  Phone,
  MessageSquare,
  Image as ImageIcon,
  Check,
  AlertCircle,
  Loader2,
  Info,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface BuyNumberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface AvailableNumber {
  e164Number: string;
  nationalNumber: string;
  countryCode: string;
  region: string;
  capabilities: ('VOICE' | 'SMS' | 'MMS')[];
  numberType: 'LOCAL' | 'MOBILE' | 'TOLL_FREE';
  addressRequirement: 'NONE' | 'LOCAL_ANY' | 'LOCAL_STRICT';
  monthlyPriceCents: number;
  setupPriceCents: number;
  currency: string;
}

const COUNTRIES = [
  { code: 'CI', name: 'Côte d’Ivoire', flag: '🇨🇮', prefix: '+225' },
  { code: 'FR', name: 'France', flag: '🇫🇷', prefix: '+33' },
  { code: 'US', name: 'États-Unis', flag: '🇺🇸', prefix: '+1' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', prefix: '+1' },
  { code: 'GB', name: 'Royaume-Uni', flag: '🇬🇧', prefix: '+44' },
  { code: 'BE', name: 'Belgique', flag: '🇧🇪', prefix: '+32' },
  { code: 'CH', name: 'Suisse', flag: '🇨🇭', prefix: '+41' },
  { code: 'SN', name: 'Sénégal', flag: '🇸🇳', prefix: '+221' },
];

export function BuyNumberModal({ isOpen, onClose, onSuccess }: BuyNumberModalProps) {
  const { toast } = useToast();

  const [countryCode, setCountryCode] = useState('CI');
  const [showAdvice, setShowAdvice] = useState(true);
  const [showFilterPopover, setShowFilterPopover] = useState(false);

  // Filters
  const [query, setQuery] = useState('');
  const [matchTo, setMatchTo] = useState<'ANY' | 'START' | 'END'>('ANY');
  const [capsVoice, setCapsVoice] = useState(true);
  const [capsSms, setCapsSms] = useState(true);
  const [capsMms, setCapsMms] = useState(false);
  const [typeLocal, setTypeLocal] = useState(true);
  const [typeMobile, setTypeMobile] = useState(true);
  const [typeTollFree, setTypeTollFree] = useState(true);

  // Loading & Results
  const [loading, setLoading] = useState(false);
  const [numbers, setNumbers] = useState<AvailableNumber[]>([]);
  const [selectedNumber, setSelectedNumber] = useState<AvailableNumber | null>(null);
  const [purchasing, setPurchasing] = useState(false);

  const fetchAvailableNumbers = async () => {
    setLoading(true);
    try {
      const caps = [];
      if (capsVoice) caps.push('VOICE');
      if (capsSms) caps.push('SMS');
      if (capsMms) caps.push('MMS');

      const types = [];
      if (typeLocal) types.push('LOCAL');
      if (typeMobile) types.push('MOBILE');
      if (typeTollFree) types.push('TOLL_FREE');

      const params = new URLSearchParams({
        countryCode,
        matchTo,
      });
      if (query.trim()) params.set('query', query.trim());
      if (caps.length) params.set('capabilities', caps.join(','));
      if (types.length) params.set('types', types.join(','));

      const res = await api<{ numbers: AvailableNumber[] }>(
        `/api/syncrolum/settings/phone/numbers/search-available?${params.toString()}`,
      );
      setNumbers(res.numbers || []);
      if (res.numbers && res.numbers.length > 0) {
        setSelectedNumber(res.numbers[0] || null);
      } else {
        setSelectedNumber(null);
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la recherche', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchAvailableNumbers();
    }
  }, [isOpen, countryCode]);

  const handleResetFilters = () => {
    setQuery('');
    setMatchTo('ANY');
    setCapsVoice(true);
    setCapsSms(true);
    setCapsMms(false);
    setTypeLocal(true);
    setTypeMobile(true);
    setTypeTollFree(true);
  };

  const handleApplyFilters = () => {
    setShowFilterPopover(false);
    fetchAvailableNumbers();
  };

  const handlePurchase = async () => {
    if (!selectedNumber) return;
    setPurchasing(true);
    try {
      await api('/api/syncrolum/settings/phone/numbers', {
        method: 'POST',
        body: {
          e164Number: selectedNumber.e164Number,
          countryCode: selectedNumber.countryCode,
          friendlyName: `${selectedNumber.region} (${selectedNumber.numberType})`,
          numberType: selectedNumber.numberType,
          capabilities: selectedNumber.capabilities,
          callTimeoutSec: 20,
          callRecordingEnabled: false,
        },
      });

      toast(`Numéro ${selectedNumber.e164Number} activé avec succès !`, 'success');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de l’achat du numéro', 'error');
    } finally {
      setPurchasing(false);
    }
  };

  if (!isOpen) return null;

  const currentCountry = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Acheter votre numéro</h2>
              <p className="text-xs text-slate-500">
                Sélectionnez un numéro local, mobile ou numéro vert pour vos appels et SMS.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Advice Banner */}
          {showAdvice && (
            <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
              <div className="flex items-center gap-2.5">
                <Info className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Conseil pro :</strong> Commencez par acheter un numéro vert ou local pour
                  démarrer rapidement vos campagnes et automatisations !
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowAdvice(false)}
                className="text-amber-700 hover:text-amber-900 font-semibold text-xs ml-2"
              >
                Ignorer
              </button>
            </div>
          )}

          {/* Search & Country Bar */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Sélectionnez un pays et choisissez un numéro
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Country selector */}
              <div className="relative min-w-[200px]">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-8 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name} ({c.prefix})
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowFilterPopover(!showFilterPopover)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    showFilterPopover || query || matchTo !== 'ANY'
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Filter className="h-3.5 w-3.5 text-teal-600" />
                  <span>Filtrer</span>
                </button>

                {/* Filter Popover */}
                {showFilterPopover && (
                  <div className="absolute left-0 mt-2 z-20 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl text-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="font-bold text-slate-900">Filtrer les numéros</span>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="text-[11px] text-teal-600 hover:underline"
                      >
                        Réinitialiser
                      </button>
                    </div>

                    {/* Search query & MatchTo */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Rechercher par chiffres
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: 07, 800..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Correspondance
                      </label>
                      <select
                        value={matchTo}
                        onChange={(e) => setMatchTo(e.target.value as any)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
                      >
                        <option value="ANY">N’importe quelle partie</option>
                        <option value="START">Commence par</option>
                        <option value="END">Termine par</option>
                      </select>
                    </div>

                    {/* Capabilities (AND) */}
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Capacités (ET)
                      </span>
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={capsVoice}
                            onChange={(e) => setCapsVoice(e.target.checked)}
                            className="rounded border-slate-300 accent-teal-600"
                          />
                          <span>Voix (Appels)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={capsSms}
                            onChange={(e) => setCapsSms(e.target.checked)}
                            className="rounded border-slate-300 accent-teal-600"
                          />
                          <span>SMS</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={capsMms}
                            onChange={(e) => setCapsMms(e.target.checked)}
                            className="rounded border-slate-300 accent-teal-600"
                          />
                          <span>MMS</span>
                        </label>
                      </div>
                    </div>

                    {/* Number Type (OR) */}
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Type de numéro (OU)
                      </span>
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={typeLocal}
                            onChange={(e) => setTypeLocal(e.target.checked)}
                            className="rounded border-slate-300 accent-teal-600"
                          />
                          <span>Local</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={typeMobile}
                            onChange={(e) => setTypeMobile(e.target.checked)}
                            className="rounded border-slate-300 accent-teal-600"
                          />
                          <span>Mobile</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={typeTollFree}
                            onChange={(e) => setTypeTollFree(e.target.checked)}
                            className="rounded border-slate-300 accent-teal-600"
                          />
                          <span>Numéro vert (Toll-Free)</span>
                        </label>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex justify-end">
                      <button
                        type="button"
                        onClick={handleApplyFilters}
                        className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition"
                      >
                        Appliquer
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Refresh Button */}
              <button
                type="button"
                onClick={fetchAvailableNumbers}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`}
                />
                <span>Actualiser les résultats</span>
              </button>
            </div>
          </div>

          {/* Results Table */}
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
            <div className="max-h-[340px] overflow-y-auto">
              {loading ? (
                <div className="flex flex-col items-center justify-center p-12 text-slate-500 space-y-2">
                  <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
                  <span className="text-xs">Recherche des numéros disponibles en cours...</span>
                </div>
              ) : numbers.length === 0 ? (
                <div className="p-8 text-center text-slate-500 space-y-1">
                  <p className="text-xs font-semibold text-slate-700">
                    Aucun numéro correspondant trouvé
                  </p>
                  <p className="text-[11px]">
                    Essayez d’élargir vos filtres ou de changer de pays.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                    <tr className="text-slate-600 font-semibold">
                      <th className="py-2.5 px-3 w-10"></th>
                      <th className="py-2.5 px-3">Numéros</th>
                      <th className="py-2.5 px-3">Capacités</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Exigence d'adresse</th>
                      <th className="py-2.5 px-3 text-right">Prix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {numbers.map((num) => {
                      const isSelected = selectedNumber?.e164Number === num.e164Number;
                      return (
                        <tr
                          key={num.e164Number}
                          onClick={() => setSelectedNumber(num)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-teal-50/60 font-medium' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-3">
                            <input
                              type="radio"
                              name="selectedNumber"
                              checked={isSelected}
                              onChange={() => setSelectedNumber(num)}
                              className="h-3.5 w-3.5 text-teal-600 accent-teal-600"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900">{num.e164Number}</div>
                            <div className="text-[10px] text-slate-500">{num.region}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5">
                              {num.capabilities.includes('VOICE') && (
                                <span
                                  title="Voix (Appels)"
                                  className="p-1 rounded bg-teal-50 text-teal-700"
                                >
                                  <Phone className="h-3 w-3" />
                                </span>
                              )}
                              {num.capabilities.includes('SMS') && (
                                <span title="SMS" className="p-1 rounded bg-teal-50 text-teal-700">
                                  <MessageSquare className="h-3 w-3" />
                                </span>
                              )}
                              {num.capabilities.includes('MMS') && (
                                <span title="MMS" className="p-1 rounded bg-teal-50 text-teal-700">
                                  <ImageIcon className="h-3 w-3" />
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="inline-block rounded px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700">
                              {num.numberType === 'TOLL_FREE'
                                ? 'Numéro vert'
                                : num.numberType === 'MOBILE'
                                  ? 'Mobile'
                                  : 'Local'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-500">
                            {num.addressRequirement === 'NONE'
                              ? 'Aucune'
                              : num.addressRequirement === 'LOCAL_ANY'
                                ? 'Adresse nationale'
                                : 'Adresse locale requise'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                            ${(num.monthlyPriceCents / 100).toFixed(2)} / mois
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 px-6 border-t border-slate-200 bg-slate-50">
          <div className="text-xs text-slate-600">
            {selectedNumber ? (
              <span>
                <strong className="text-slate-900">1</strong> numéro sélectionné :{' '}
                <span className="font-semibold text-teal-700">{selectedNumber.e164Number}</span> ($
                {(selectedNumber.monthlyPriceCents / 100).toFixed(2)}/mois)
              </span>
            ) : (
              <span>0 numéro sélectionné</span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={!selectedNumber || purchasing}
              onClick={handlePurchase}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {purchasing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Activation en cours...</span>
                </>
              ) : (
                <span>Procéder à l'achat</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
