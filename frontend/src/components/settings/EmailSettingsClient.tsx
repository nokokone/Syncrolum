'use client';

import React, { useState } from 'react';
import { Mail, CheckCircle2, ShieldCheck, Key, Plus, Save } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';

export function EmailSettingsClient() {
  const { toast } = useToast();
  const [smtpHost, setSmtpHost] = useState('smtp.resend.com');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUser, setSmtpUser] = useState('resend');
  const [senderEmail, setSenderEmail] = useState('notifications@syncrolum.com');
  const [senderName, setSenderName] = useState('Équipe Syncrolum');

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Mail className="w-5 h-5 text-teal-700" />
          <span>Services Email & Délivrabilité</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configurez vos passerelles SMTP (Resend, SendGrid, Amazon SES) et vos adresses
          d'expédition authentifiées.
        </p>
      </div>

      <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Passerelle SMTP Principale</h3>
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Serveur SMTP (Hôte)</label>
            <input
              type="text"
              value={smtpHost}
              onChange={(e) => setSmtpHost(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Port SMTP</label>
            <input
              type="text"
              value={smtpPort}
              onChange={(e) => setSmtpPort(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Nom d'expéditeur par défaut
            </label>
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Email d'expéditeur par défaut
            </label>
            <input
              type="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div className="flex justify-end pt-3">
          <button
            type="button"
            onClick={() => toast('Paramètres SMTP enregistrés avec succès !', 'success')}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm"
          >
            Enregistrer la configuration SMTP
          </button>
        </div>
      </div>
    </div>
  );
}
