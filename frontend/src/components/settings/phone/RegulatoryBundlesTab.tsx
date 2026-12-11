'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Trash2,
  Shield,
  Loader2,
  Info,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { CreateRegulatoryBundleModal } from './CreateRegulatoryBundleModal';

export function RegulatoryBundlesTab() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [bundles, setBundles] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);

  const fetchBundles = async () => {
    setLoading(true);
    try {
      const res = await api<{ bundles: any[] }>('/api/syncrolum/settings/phone/regulatory');
      setBundles(res.bundles || []);
    } catch (err: any) {
      toast(err?.message || 'Erreur lors du chargement', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBundles();
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Supprimer le dossier réglementaire "${name}" ?`)) return;
    try {
      await api(`/api/syncrolum/settings/phone/regulatory/${id}`, { method: 'DELETE' });
      toast('Dossier supprimé', 'success');
      fetchBundles();
    } catch (err: any) {
      toast(err?.message || 'Erreur', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Dossiers réglementaires & Adresses KYC
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Fournissez les justificatifs d’identité et de domiciliation exigés par les régulateurs
            télécoms locaux (ARTCI, ARCEP, FCC).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
        >
          <Plus className="h-4 w-4" />
          <span>Créer un dossier</span>
        </button>
      </div>

      {/* Info notice */}
      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-xs text-teal-900 flex items-start gap-3">
        <Info className="h-4 w-4 shrink-0 text-teal-700 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold">Pourquoi un dossier réglementaire ?</span>
          <p className="text-teal-800 leading-relaxed text-[11px]">
            Certains pays (comme la Côte d’Ivoire, la France ou le Royaume-Uni) imposent la
            validation d'une adresse physique d'entreprise avant d'attribuer des numéros locaux
            géographiques ou mobiles. Une fois validé, ce dossier permet d'acheter instantanément
            plusieurs numéros du même pays.
          </p>
        </div>
      </div>

      {/* Bundles Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
          </div>
        ) : bundles.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Aucun dossier réglementaire</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Si vous envisagez d'acheter des numéros soumis à restriction géographique, créez votre
              dossier KYC dès maintenant.
            </p>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Créer un dossier KYC</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-slate-600 font-semibold">
                  <th className="py-3 px-4">Dossier</th>
                  <th className="py-3 px-4">Pays</th>
                  <th className="py-3 px-4">Entreprise légale</th>
                  <th className="py-3 px-4">Adresse</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bundles.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{b.friendlyName}</div>
                      <div className="text-[10px] text-slate-400">Type : {b.numberType}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{b.countryCode}</td>
                    <td className="py-3 px-4 text-slate-800">{b.businessName}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {b.addressLine}, {b.city}
                    </td>
                    <td className="py-3 px-4">
                      {b.status === 'APPROVED' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Approuvé
                        </span>
                      ) : b.status === 'REJECTED' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Rejeté
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                          <Clock className="h-2.5 w-2.5" />
                          En cours de revue
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(b.id, b.friendlyName)}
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

      <CreateRegulatoryBundleModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={fetchBundles}
      />
    </div>
  );
}
