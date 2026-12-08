/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useState, useEffect } from 'react';
import {
  Plus,
  ChevronDown,
  Search,
  RefreshCw,
  MoreVertical,
  Phone,
  Layers,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Trash2,
  Settings,
  Star,
  Loader2,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { BrandButton } from '@/components/brand/BrandButton';
import { BuyNumberModal } from './BuyNumberModal';
import { CreatePoolModal } from './CreatePoolModal';
import { AddCallerIdModal } from './AddCallerIdModal';

export function ManageNumbersTab() {
  const { toast } = useToast();

  const [subTab, setSubTab] = useState<'NUMBERS' | 'POOLS' | 'CALLER_IDS'>('NUMBERS');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Data states
  const [numbers, setNumbers] = useState<any[]>([]);
  const [pools, setPools] = useState<any[]>([]);
  const [callerIds, setCallerIds] = useState<any[]>([]);

  // Modals state
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [showPoolModal, setShowPoolModal] = useState(false);
  const [showCallerIdModal, setShowCallerIdModal] = useState(false);

  // Active action menu
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  // Edit config modal
  const [editingNumber, setEditingNumber] = useState<any | null>(null);
  const [editFriendlyName, setEditFriendlyName] = useState('');
  const [editForwardingNumber, setEditForwardingNumber] = useState('');
  const [editCallTimeout, setEditCallTimeout] = useState(20);
  const [editWhisper, setEditWhisper] = useState('');
  const [editRecording, setEditRecording] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (subTab === 'NUMBERS') {
        const queryParam = search.trim() ? `?query=${encodeURIComponent(search.trim())}` : '';
        const res = await api<{ numbers: any[] }>(
          `/api/syncrolum/settings/phone/numbers${queryParam}`,
        );
        setNumbers(res.numbers || []);
      } else if (subTab === 'POOLS') {
        const res = await api<{ pools: any[] }>('/api/syncrolum/settings/phone/pools');
        setPools(res.pools || []);
      } else if (subTab === 'CALLER_IDS') {
        const res = await api<{ callerIds: any[] }>('/api/syncrolum/settings/phone/caller-ids');
        setCallerIds(res.callerIds || []);
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors du chargement des données', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [subTab, search]);

  const handleSetDefault = async (numberId: string) => {
    setMenuOpenId(null);
    try {
      await api(`/api/syncrolum/settings/phone/numbers/${numberId}`, {
        method: 'PATCH',
        body: { isDefault: true },
      });
      toast('Numéro défini par défaut', 'success');
      fetchData();
    } catch (err: any) {
      toast(err?.message || 'Erreur', 'error');
    }
  };

  const handleDeleteNumber = async (numberId: string, numberStr: string) => {
    setMenuOpenId(null);
    if (!window.confirm(`Êtes-vous sûr de vouloir libérer et supprimer le numéro ${numberStr} ?`)) {
      return;
    }
    try {
      await api(`/api/syncrolum/settings/phone/numbers/${numberId}`, {
        method: 'DELETE',
      });
      toast(`Numéro ${numberStr} supprimé`, 'success');
      fetchData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la suppression', 'error');
    }
  };

  const handleOpenEdit = (num: any) => {
    setMenuOpenId(null);
    setEditingNumber(num);
    setEditFriendlyName(num.friendlyName || '');
    setEditForwardingNumber(num.forwardingNumber || '');
    setEditCallTimeout(num.callTimeoutSec || 20);
    setEditWhisper(num.whisperMessage || '');
    setEditRecording(Boolean(num.callRecordingEnabled));
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNumber) return;
    setSavingConfig(true);
    try {
      await api(`/api/syncrolum/settings/phone/numbers/${editingNumber.id}`, {
        method: 'PATCH',
        body: {
          friendlyName: editFriendlyName.trim(),
          forwardingNumber: editForwardingNumber.trim() || null,
          callTimeoutSec: editCallTimeout,
          whisperMessage: editWhisper.trim() || null,
          callRecordingEnabled: editRecording,
        },
      });
      toast('Configuration mise à jour avec succès', 'success');
      setEditingNumber(null);
      fetchData();
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de la sauvegarde', 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleDeletePool = async (poolId: string) => {
    if (!window.confirm('Supprimer ce pool de numéros ?')) return;
    try {
      await api(`/api/syncrolum/settings/phone/pools/${poolId}`, { method: 'DELETE' });
      toast('Pool supprimé', 'success');
      fetchData();
    } catch (err: any) {
      toast(err?.message || 'Erreur', 'error');
    }
  };

  const handleDeleteCallerId = async (id: string) => {
    if (!window.confirm('Supprimer cet identifiant d’appelant ?')) return;
    try {
      await api(`/api/syncrolum/settings/phone/caller-ids/${id}`, { method: 'DELETE' });
      toast('Caller ID supprimé', 'success');
      fetchData();
    } catch (err: any) {
      toast(err?.message || 'Erreur', 'error');
    }
  };

  // Helper flags
  const getFlag = (code: string) => {
    switch (code?.toUpperCase()) {
      case 'CI':
        return '🇨🇮';
      case 'FR':
        return '🇫🇷';
      case 'US':
        return '🇺🇸';
      case 'CA':
        return '🇨🇦';
      case 'SN':
        return '🇸🇳';
      case 'BE':
        return '🇧🇪';
      case 'CH':
        return '🇨🇭';
      case 'GB':
        return '🇬🇧';
      default:
        return '🌐';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top action row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Gérer les numéros</h2>
            <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 border border-teal-200">
              {numbers.length} numéro{numbers.length > 1 ? 's' : ''}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Gérez vos numéros de téléphone pour les appels, SMS, pools de tracking et Caller IDs
            vérifiés.
          </p>
        </div>

        {/* Dropdown Menu "+ Ajouter un numéro" */}
        <div className="relative">
          <BrandButton
            variant="primary"
            size="md"
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter un numéro</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${showAddMenu ? 'rotate-180' : ''}`}
            />
          </BrandButton>

          {showAddMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowAddMenu(false)} />
              <div className="absolute right-0 mt-2 z-50 w-80 rounded-[16px] border border-[#E3DDD2] bg-white p-2 shadow-2xl space-y-1 animate-in fade-in zoom-in-95 duration-150">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddMenu(false);
                    setShowBuyModal(true);
                  }}
                  className="w-full flex items-start gap-3 rounded-xl p-3 text-left hover:bg-[#FAF8F4] transition group cursor-pointer"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1FD67A]/15 text-[#0B5D35] group-hover:bg-[#1FD67A]/25 transition">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#0E1512]">
                      Ajouter un numéro de téléphone
                    </div>
                    <div className="text-[11px] text-[#6E7A74]">
                      Utilisé pour les SMS et les appels entrants / sortants
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowAddMenu(false);
                    setShowPoolModal(true);
                  }}
                  className="w-full flex items-start gap-3 rounded-xl p-3 text-left hover:bg-[#FAF8F4] transition group cursor-pointer"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1FD67A]/15 text-[#0B5D35] group-hover:bg-[#1FD67A]/25 transition">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#0E1512]">
                      Ajouter un pool de numéros
                    </div>
                    <div className="text-[11px] text-[#6E7A74]">
                      Utilisé pour le suivi dynamique des leads et campagnes
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowAddMenu(false);
                    setShowCallerIdModal(true);
                  }}
                  className="w-full flex items-start gap-3 rounded-xl p-3 text-left hover:bg-[#FAF8F4] transition group cursor-pointer"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1FD67A]/15 text-[#0B5D35] group-hover:bg-[#1FD67A]/25 transition">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#0E1512]">
                      Ajouter un Caller ID vérifié
                    </div>
                    <div className="text-[11px] text-[#6E7A74]">
                      Utilisé pour le masquage et l'affichage d'un identifiant réel
                    </div>
                  </div>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sub-Tabs & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        {/* Sub-tabs buttons */}
        <div className="flex items-center gap-2 bg-slate-100/80 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('NUMBERS')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              subTab === 'NUMBERS'
                ? 'bg-white text-teal-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Numéros de téléphone ({numbers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('POOLS')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              subTab === 'POOLS'
                ? 'bg-white text-teal-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pools de numéros ({pools.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('CALLER_IDS')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              subTab === 'CALLER_IDS'
                ? 'bg-white text-teal-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Identifiants vérifiés ({callerIds.length})
          </button>
        </div>

        {/* Search bar & Refresh */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={fetchData}
            title="Actualiser"
            className="p-2 rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: NUMBERS TABLE */}
      {subTab === 'NUMBERS' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
              <span className="text-xs">Chargement des numéros...</span>
            </div>
          ) : numbers.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                <Phone className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Aucun numéro de téléphone configuré
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Achetez votre premier numéro local ou mobile pour commencer à envoyer des SMS et
                  recevoir des appels.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBuyModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Acheter un numéro</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="text-slate-600 font-semibold">
                    <th className="py-3 px-4">Numéro</th>
                    <th className="py-3 px-4">Nom convivial</th>
                    <th className="py-3 px-4">Numéro de transfert</th>
                    <th className="py-3 px-4">Délai d'appel</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {numbers.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm">{getFlag(item.countryCode)}</span>
                          <span className="font-bold text-slate-900">{item.e164Number}</span>
                          {item.isDefault && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              Numéro par défaut
                            </span>
                          )}
                          {item.verificationStatus === 'VERIFICATION_REQUIRED' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              Vérification requise
                            </span>
                          )}
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                            {item.numberType === 'TOLL_FREE'
                              ? 'Numéro vert'
                              : item.numberType === 'MOBILE'
                                ? 'Mobile'
                                : 'Local'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-700 font-medium">
                        {item.friendlyName || '—'}
                      </td>

                      <td className="py-3 px-4 text-slate-600">
                        {item.forwardingNumber ? (
                          <span className="inline-flex items-center gap-1 text-slate-900 font-medium">
                            <Phone className="h-3 w-3 text-teal-600" />
                            {item.forwardingNumber}
                          </span>
                        ) : (
                          <span className="text-slate-400">Non configuré</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" />
                          {item.callTimeoutSec || 20} secondes
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right relative">
                        <button
                          type="button"
                          onClick={() => setMenuOpenId(menuOpenId === item.id ? null : item.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>

                        {/* Action Menu Dropdown */}
                        {menuOpenId === item.id && (
                          <>
                            <div
                              className="fixed inset-0 z-40"
                              onClick={() => setMenuOpenId(null)}
                            />
                            <div className="absolute right-4 mt-1 z-50 w-52 rounded-[14px] border border-[#E3DDD2] bg-white py-1.5 shadow-2xl text-left text-xs animate-in fade-in zoom-in-95 duration-150">
                              <button
                                type="button"
                                onClick={() => {
                                  setMenuOpenId(null);
                                  handleOpenEdit(item);
                                }}
                                className="w-full px-3.5 py-2 flex items-center gap-2 text-[#0E1512] hover:bg-[#FAF8F4] transition cursor-pointer"
                              >
                                <Settings className="h-3.5 w-3.5 text-[#6E7A74]" />
                                <span>Modifier la configuration</span>
                              </button>

                              {!item.isDefault && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMenuOpenId(null);
                                    handleSetDefault(item.id);
                                  }}
                                  className="w-full px-3.5 py-2 flex items-center gap-2 text-[#0E1512] hover:bg-[#FAF8F4] transition cursor-pointer"
                                >
                                  <Star className="h-3.5 w-3.5 text-amber-500" />
                                  <span>Définir par défaut</span>
                                </button>
                              )}

                              <div className="h-px bg-[#E3DDD2]/60 my-1" />

                              <button
                                type="button"
                                onClick={() => {
                                  setMenuOpenId(null);
                                  handleDeleteNumber(item.id, item.e164Number);
                                }}
                                className="w-full px-3.5 py-2 flex items-center gap-2 text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Libérer et supprimer</span>
                              </button>
                            </div>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: NUMBER POOLS TABLE */}
      {subTab === 'POOLS' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 flex justify-center text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
            </div>
          ) : pools.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                <Layers className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Aucun pool de numéros actif</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Créez un pool pour suivre les appels provenant de campagnes publicitaires
                spécifiques (Google Ads, Meta).
              </p>
              <button
                type="button"
                onClick={() => setShowPoolModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Créer un pool</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="text-slate-600 font-semibold">
                    <th className="py-3 px-4">Nom du pool</th>
                    <th className="py-3 px-4">Option de suivi</th>
                    <th className="py-3 px-4">Taille</th>
                    <th className="py-3 px-4">Transfert vers</th>
                    <th className="py-3 px-4">Numéros assignés</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pools.map((p) => {
                    const poolNums = Array.isArray(p.numbers) ? p.numbers : [];
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">{p.name}</td>
                        <td className="py-3 px-4 text-slate-600">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                            {p.trackingOption === 'ALL_VISITORS'
                              ? 'Tous les visiteurs'
                              : p.trackingOption === 'PPC_SEARCH'
                                ? 'Google / Meta Ads'
                                : 'Direct'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-semibold">
                          {p.poolSize} numéros
                        </td>
                        <td className="py-3 px-4 text-slate-900 font-medium">
                          {p.forwardingNumber}
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11px]">
                          {poolNums.slice(0, 2).join(', ')}
                          {poolNums.length > 2 && ` (+${poolNums.length - 2})`}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeletePool(p.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Supprimer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: VERIFIED CALLER IDS */}
      {subTab === 'CALLER_IDS' && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 flex justify-center text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
            </div>
          ) : callerIds.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Aucun identifiant d'appelant vérifié
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Ajoutez et validez par SMS votre numéro professionnel pour l'afficher lors de vos
                appels sortants.
              </p>
              <button
                type="button"
                onClick={() => setShowCallerIdModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Ajouter un Caller ID</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="text-slate-600 font-semibold">
                    <th className="py-3 px-4">Numéro</th>
                    <th className="py-3 px-4">Nom convivial</th>
                    <th className="py-3 px-4">Statut</th>
                    <th className="py-3 px-4">Date de vérification</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {callerIds.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">{c.phoneNumber}</td>
                      <td className="py-3 px-4 text-slate-700">{c.friendlyName || '—'}</td>
                      <td className="py-3 px-4">
                        {c.status === 'VERIFIED' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            Vérifié
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            En attente de code
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {c.verifiedAt ? new Date(c.verifiedAt).toLocaleDateString('fr-FR') : '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteCallerId(c.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Edit Configuration Modal */}
      {editingNumber && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-start justify-between p-6 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
                  <Settings className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Configuration : {editingNumber.e164Number}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Personnalisez les règles d'acheminement et de notification d'appel.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingNumber(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveConfig} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nom convivial
                </label>
                <input
                  type="text"
                  value={editFriendlyName}
                  onChange={(e) => setEditFriendlyName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Numéro de transfert (Appels entrants)
                </label>
                <input
                  type="tel"
                  placeholder="+225 07..."
                  value={editForwardingNumber}
                  onChange={(e) => setEditForwardingNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Les appels entrants reçus sur ce numéro seront automatiquement redirigés vers
                  cette ligne.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Délai avant renvoi vers messagerie (Secondes)
                </label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={editCallTimeout}
                  onChange={(e) => setEditCallTimeout(parseInt(e.target.value, 10))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Message chuchoté (Whisper Message)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Appel prospect Syncrolum"
                  value={editWhisper}
                  onChange={(e) => setEditWhisper(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editRecording}
                    onChange={(e) => setEditRecording(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-teal-600"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    Activer l'enregistrement des appels entrants et sortants
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingNumber(null)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingConfig}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
                >
                  {savingConfig ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Enregistrement...</span>
                    </>
                  ) : (
                    <span>Enregistrer</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modals */}
      <BuyNumberModal
        isOpen={showBuyModal}
        onClose={() => setShowBuyModal(false)}
        onSuccess={fetchData}
      />
      <CreatePoolModal
        isOpen={showPoolModal}
        onClose={() => setShowPoolModal(false)}
        onSuccess={fetchData}
      />
      <AddCallerIdModal
        isOpen={showCallerIdModal}
        onClose={() => setShowCallerIdModal(false)}
        onSuccess={fetchData}
      />
    </div>
  );
}
