'use client';

import { useState, useEffect } from 'react';
import {
  Settings,
  ShieldCheck,
  Mail,
  Type,
  Link as LinkIcon,
  X,
  Loader2,
  Check,
  Send,
  AlertCircle,
} from 'lucide-react';

interface EmailSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SettingsState {
  attributionWindowDays: number;
  attributionScope: string;
  verifiedSendersJson: Array<{ email: string; verifiedAt: string }>;
  testSenderEmail: string | null;
  testRecipientsJson: string[];
  customFontsJson: string[];
  clickTrackingDefault: boolean;
  utmTrackingDefault: boolean;
  utmDefaultsJson: { source?: string; medium?: string; campaign?: string };
}

export function EmailSettingsModal({ isOpen, onClose }: EmailSettingsModalProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<SettingsState>({
    attributionWindowDays: 5,
    attributionScope: 'ALL_CAMPAIGNS',
    verifiedSendersJson: [],
    testSenderEmail: '',
    testRecipientsJson: [],
    customFontsJson: ['Roboto', 'Open Sans', 'Montserrat', 'Lato', 'Poppins'],
    clickTrackingDefault: true,
    utmTrackingDefault: false,
    utmDefaultsJson: { source: 'syncrolum', medium: 'email', campaign: '{{campaign_name}}' },
  });

  // OTP Verification state
  const [verifyEmailInput, setVerifyEmailInput] = useState('');
  const [otpStep, setOtpStep] = useState<'IDLE' | 'CODE_SENT' | 'VERIFIED'>('IDLE');
  const [otpCode, setOtpCode] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    async function loadSettings() {
      try {
        setLoading(true);
        const res = await fetch('/api/syncrolum/marketing/emails/settings');
        if (res.ok) {
          const data = await res.json();
          if (data.settings) {
            setSettings({
              attributionWindowDays: data.settings.attributionWindowDays ?? 5,
              attributionScope: data.settings.attributionScope ?? 'ALL_CAMPAIGNS',
              verifiedSendersJson: Array.isArray(data.settings.verifiedSendersJson)
                ? data.settings.verifiedSendersJson
                : [],
              testSenderEmail: data.settings.testSenderEmail || '',
              testRecipientsJson: Array.isArray(data.settings.testRecipientsJson)
                ? data.settings.testRecipientsJson
                : [],
              customFontsJson: Array.isArray(data.settings.customFontsJson)
                ? data.settings.customFontsJson
                : ['Roboto', 'Inter'],
              clickTrackingDefault: data.settings.clickTrackingDefault ?? true,
              utmTrackingDefault: data.settings.utmTrackingDefault ?? false,
              utmDefaultsJson: data.settings.utmDefaultsJson || {},
            });
          }
        }
      } finally {
        setLoading(false);
      }
    }
    void loadSettings();
  }, [isOpen]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch('/api/syncrolum/marketing/emails/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attributionWindowDays: settings.attributionWindowDays,
          attributionScope: settings.attributionScope,
          testSenderEmail: settings.testSenderEmail || null,
          testRecipientsJson: settings.testRecipientsJson,
          customFontsJson: settings.customFontsJson,
          clickTrackingDefault: settings.clickTrackingDefault,
          utmTrackingDefault: settings.utmTrackingDefault,
          utmDefaultsJson: settings.utmDefaultsJson,
        }),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleSendOtp = async () => {
    if (!verifyEmailInput.trim()) return;
    setOtpLoading(true);
    setOtpMessage(null);
    try {
      const res = await fetch('/api/syncrolum/marketing/emails/settings/verify-sender', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'SEND_CODE', email: verifyEmailInput.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setOtpStep('CODE_SENT');
        setOtpMessage(`Code envoyé à ${verifyEmailInput}.`);
        if (data.devOtpCode) {
          // Dev hint for easy verification
          setOtpCode(data.devOtpCode);
        }
      } else {
        setOtpMessage(data.message || 'Erreur lors de l’envoi du code.');
      }
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode.trim() || otpCode.length !== 6) return;
    setOtpLoading(true);
    setOtpMessage(null);
    try {
      const res = await fetch('/api/syncrolum/marketing/emails/settings/verify-sender', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'VERIFY_CODE',
          email: verifyEmailInput.trim(),
          code: otpCode.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.verified) {
        setOtpStep('VERIFIED');
        setSettings((prev) => ({
          ...prev,
          verifiedSendersJson: [
            ...prev.verifiedSendersJson.filter((s) => s.email !== verifyEmailInput),
            { email: verifyEmailInput, verifiedAt: new Date().toISOString() },
          ],
        }));
        setOtpMessage('Expéditeur vérifié avec succès !');
        setVerifyEmailInput('');
        setOtpCode('');
        setTimeout(() => setOtpStep('IDLE'), 2500);
      } else {
        setOtpMessage(data.message || 'Code incorrect.');
      }
    } finally {
      setOtpLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="w-full max-w-3xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Paramètres Email Marketing</h2>
              <p className="text-xs text-slate-500">
                Configurez l&apos;attribution, la vérification OTP et le tracking.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {loading ? (
            <div className="py-12 text-center text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin mx-auto text-teal-600 mb-2" />
              Chargement des paramètres...
            </div>
          ) : (
            <>
              {/* Section 1 : Vérification d'Expéditeurs (OTP 6 chiffres) */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                    <ShieldCheck className="h-4 w-4 text-teal-600" />
                    Expéditeurs Vérifiés (OTP)
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    {settings.verifiedSendersJson.length} adresse(s) vérifiée(s)
                  </span>
                </div>

                <p className="text-slate-600 leading-relaxed">
                  Pour garantir une délivrabilité maximale et lutter contre le spoofing, vérifiez
                  vos adresses d&apos;envoi par code OTP.
                </p>

                {/* Formulaire OTP */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="email"
                    value={verifyEmailInput}
                    onChange={(e) => setVerifyEmailInput(e.target.value)}
                    placeholder="contact@votre-domaine.com"
                    className="flex-1 min-w-[200px] p-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                  {otpStep !== 'CODE_SENT' ? (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={otpLoading || !verifyEmailInput}
                      className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold transition flex items-center gap-1.5"
                    >
                      {otpLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                      Envoyer code OTP
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        className="w-24 p-2 rounded-xl border border-teal-300 text-xs font-bold text-center tracking-widest"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={otpLoading || otpCode.length !== 6}
                        className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold transition"
                      >
                        Valider
                      </button>
                    </div>
                  )}
                </div>

                {otpMessage && (
                  <p className="text-[11px] font-semibold text-teal-700">{otpMessage}</p>
                )}

                {/* Liste des adresses vérifiées */}
                {settings.verifiedSendersJson.length > 0 && (
                  <div className="pt-2 flex flex-wrap gap-2">
                    {settings.verifiedSendersJson.map((s) => (
                      <span
                        key={s.email}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 font-medium"
                      >
                        <Check className="h-3 w-3 text-teal-600" />
                        {s.email}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 2 : Attribution & Revenus */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Attribution des Ventes & Revenus
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-slate-700 font-semibold block mb-1">
                      Fenêtre d&apos;attribution (jours)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={settings.attributionWindowDays}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          attributionWindowDays: parseInt(e.target.value, 10) || 5,
                        })
                      }
                      className="w-full p-2 rounded-xl border border-slate-200 font-medium"
                    />
                  </div>
                  <div>
                    <label className="text-slate-700 font-semibold block mb-1">
                      Périmètre d&apos;attribution
                    </label>
                    <select
                      value={settings.attributionScope}
                      onChange={(e) =>
                        setSettings({ ...settings, attributionScope: e.target.value })
                      }
                      className="w-full p-2 rounded-xl border border-slate-200 font-medium"
                    >
                      <option value="ALL_CAMPAIGNS">Toutes les campagnes</option>
                      <option value="WITH_PRODUCTS">Uniquement campagnes avec produits</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 3 : Préférences de Test */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-teal-600" />
                  Préférences de Test
                </h3>
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">
                    Adresse d&apos;envoi par défaut pour les tests
                  </label>
                  <input
                    type="email"
                    value={settings.testSenderEmail || ''}
                    onChange={(e) => setSettings({ ...settings, testSenderEmail: e.target.value })}
                    placeholder="test@syncrolum.com"
                    className="w-full p-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              {/* Section 4 : Tracking & Paramètres UTM */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <LinkIcon className="h-4 w-4 text-teal-600" />
                  Tracking & Balises UTM Automatiques
                </h3>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={settings.clickTrackingDefault}
                      onChange={(e) =>
                        setSettings({ ...settings, clickTrackingDefault: e.target.checked })
                      }
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <span>Activer le suivi des clics par défaut sur tous les liens</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={settings.utmTrackingDefault}
                      onChange={(e) =>
                        setSettings({ ...settings, utmTrackingDefault: e.target.checked })
                      }
                      className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <span>Ajouter automatiquement les balises UTM aux liens sortants</span>
                  </label>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 flex justify-end gap-2 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white transition"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-xs font-semibold text-white shadow-md shadow-teal-600/20 transition flex items-center gap-1.5"
          >
            {saving && <Loader2 className="h-3 w-3 animate-spin" />}
            Enregistrer les paramètres
          </button>
        </div>
      </div>
    </div>
  );
}
