'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Boxes, Kanban, Check, Save, Loader2, ExternalLink, Users, Building } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export function ObjectsClient({ locale }: { locale: string }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [allowMultiple, setAllowMultiple] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await api<{ allowMultipleOpportunitiesPerContact: boolean }>(
          '/api/syncrolum/settings/objects/opportunities',
        );
        setAllowMultiple(res?.allowMultipleOpportunitiesPerContact ?? false);
      } catch {
        toast('Impossible de charger les paramètres d’objets', 'error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/api/syncrolum/settings/objects/opportunities', {
        method: 'PATCH',
        body: { allowMultipleOpportunitiesPerContact: allowMultiple },
      });
      toast('Paramètres des opportunités enregistrés avec succès !', 'success');
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de l’enregistrement', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Boxes className="w-5 h-5 text-teal-700" />
          <span>Objets Standard & Personnalisés</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configurez le comportement des entités principales du CRM : Contacts, Opportunités et
          Entreprises.
        </p>
      </div>

      {/* Object Cards Navigation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-teal-50 border-2 border-teal-600 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
              <Kanban className="w-4 h-4 text-teal-700" />
              <span>Opportunités</span>
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-teal-200 text-teal-900 rounded-full">
              Sélectionné
            </span>
          </div>
          <p className="text-[11px] text-teal-700">
            Cycles de vente, deals et règles de rattachement aux contacts.
          </p>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2 opacity-80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-slate-500" />
              <span>Contacts</span>
            </span>
            <span className="text-[10px] font-medium text-slate-400">Standard</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Prospects, clients et déduplication par email / téléphone.
          </p>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2 opacity-80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Building className="w-4 h-4 text-slate-500" />
              <span>Entreprises</span>
            </span>
            <span className="text-[10px] font-medium text-slate-400">Standard</span>
          </div>
          <p className="text-[11px] text-slate-500">Comptes B2B et regroupements de contacts.</p>
        </div>
      </div>

      {/* Details Box: Opportunités */}
      <form
        onSubmit={handleSave}
        className="p-6 bg-white border border-slate-200 rounded-xl space-y-5 shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Infos Opportunités (Détails)</h2>
            <p className="text-xs text-slate-500">
              Paramétrez les contraintes de création de deals multiples par contact.
            </p>
          </div>

          <Link
            href={`/${locale}/app/settings/custom-fields?objectType=OPPORTUNITY`}
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 transition"
          >
            <span>Ajouter des champs personnalisés</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center text-teal-700">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            <label className="flex items-start gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer hover:bg-teal-50/30 transition">
              <input
                type="checkbox"
                checked={allowMultiple}
                onChange={(e) => setAllowMultiple(e.target.checked)}
                className="w-4 h-4 mt-0.5 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">
                  Autoriser plusieurs opportunités par contact dans le même pipeline
                </span>
                <p className="text-xs text-slate-500 mt-1">
                  Si activé, un même contact peut posséder plusieurs transactions ouvertes
                  simultanément dans le même cycle de vente (ex: achats répétés, plusieurs biens
                  immobiliers en cours). Si désactivé, toute nouvelle opportunité pour un contact
                  existant mettra à jour son deal existant.
                </p>
              </div>
            </label>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Enregistrer</span>
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
