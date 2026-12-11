'use client';

import React, { useState } from 'react';
import { PhoneCall, CheckCircle2, MessageSquare, Save } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';

export function WhatsAppSettingsClient() {
  const { toast } = useToast();
  const [waSenderKey, setWaSenderKey] = useState('ws_prod_9921820491823');
  const [phonePrefix, setPhonePrefix] = useState('+225');
  const [autoGreeting, setAutoGreeting] = useState(true);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <PhoneCall className="w-5 h-5 text-teal-700" />
          <span>Téléphonie & WhatsApp (WaSender)</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Connectez votre passerelle WhatsApp WaSender et définissez le routage des messages
          clients.
        </p>
      </div>

      <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4 text-xs">
        <h3 className="text-sm font-bold text-slate-900">Passerelle WhatsApp (WaSender API)</h3>
        <div>
          <label className="block font-medium text-slate-700 mb-1">
            Clé API WaSender (Session Active)
          </label>
          <input
            type="password"
            value={waSenderKey}
            onChange={(e) => setWaSenderKey(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Indicatif pays par défaut
            </label>
            <input
              type="text"
              value={phonePrefix}
              onChange={(e) => setPhonePrefix(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={autoGreeting}
                onChange={(e) => setAutoGreeting(e.target.checked)}
                className="w-4 h-4 text-teal-600 rounded"
              />
              <span>Message de bienvenue automatique aux nouveaux contacts</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-3">
          <button
            type="button"
            onClick={() => toast('Paramètres WhatsApp enregistrés avec succès !', 'success')}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm"
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}
