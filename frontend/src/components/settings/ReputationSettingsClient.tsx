'use client';

import React, { useState } from 'react';
import { Star, Link2, CheckCircle2, MessageSquare, Copy, Save } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';

export function ReputationSettingsClient() {
  const { toast } = useToast();
  const [minRating, setMinRating] = useState('4');
  const [autoRequestEnabled, setAutoRequestEnabled] = useState(true);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Star className="w-5 h-5 text-teal-700" />
          <span>Paramètres de la Réputation & Avis</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Générez votre lien de collecte d'avis clients et configurez les filtres d'affichage
          automatique.
        </p>
      </div>

      <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4 text-xs">
        <h3 className="text-sm font-bold text-slate-900">Lien Public de Collecte d'Avis</h3>
        <div className="flex items-center gap-3">
          <input
            type="text"
            disabled
            value="https://syncrolum.com/t/mon-entreprise"
            className="flex-1 px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 font-mono text-xs text-slate-700"
          />
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText('https://syncrolum.com/t/mon-entreprise');
              toast('Lien de collecte copié !', 'success');
            }}
            className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold inline-flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copier</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Note minimale pour publication automatique
            </label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="5">5 Étoiles uniquement</option>
              <option value="4">4 Étoiles et plus (Recommandé)</option>
              <option value="3">3 Étoiles et plus</option>
            </select>
          </div>

          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={autoRequestEnabled}
                onChange={(e) => setAutoRequestEnabled(e.target.checked)}
                className="w-4 h-4 text-teal-600 rounded"
              />
              <span>Demande d'avis automatique après un rendez-vous honoré</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-3">
          <button
            type="button"
            onClick={() => toast('Paramètres de réputation enregistrés !', 'success')}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm"
          >
            Enregistrer les paramètres
          </button>
        </div>
      </div>
    </div>
  );
}
