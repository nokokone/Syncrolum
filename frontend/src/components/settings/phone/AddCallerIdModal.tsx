'use client';

import React, { useState } from 'react';
import { X, ShieldCheck, KeyRound, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface AddCallerIdModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddCallerIdModal({ isOpen, onClose, onSuccess }: AddCallerIdModalProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<1 | 2>(1);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [friendlyName, setFriendlyName] = useState('');
  const [callerIdRecord, setCallerIdRecord] = useState<any>(null);
  const [otpCode, setOtpCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber.trim()) {
      toast('Veuillez renseigner le numéro de téléphone', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api<{ callerId: any }>('/api/syncrolum/settings/phone/caller-ids', {
        method: 'POST',
        body: {
          phoneNumber: phoneNumber.trim(),
          friendlyName: friendlyName.trim() || undefined,
        },
      });

      setCallerIdRecord(res.callerId);
      setStep(2);
      toast('Code de vérification généré !', 'success');
      if (res.callerId?.devOtpCode) {
        // Dev assistance
        setOtpCode(res.callerId.devOtpCode);
      }
    } catch (err: any) {
      toast(err?.message || 'Erreur lors de l’envoi du code', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!callerIdRecord?.id || !otpCode.trim()) return;

    setSubmitting(true);
    try {
      await api(`/api/syncrolum/settings/phone/caller-ids/${callerIdRecord.id}/verify`, {
        method: 'POST',
        body: { code: otpCode.trim() },
      });

      toast('Identifiant d’appelant vérifié avec succès !', 'success');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast(err?.message || 'Code de vérification incorrect', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Caller ID vérifié</h3>
              <p className="text-xs text-slate-500">
                Affichez votre numéro professionnel réel lors de vos appels sortants.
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

        {/* Step 1: Input Phone */}
        {step === 1 ? (
          <form onSubmit={handleSendCode} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Numéro de téléphone à vérifier *
              </label>
              <input
                type="tel"
                required
                placeholder="+225 07 00 00 00 00"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nom convivial (Optionnel)
              </label>
              <input
                type="text"
                placeholder="Ex: Ligne Direction Principale"
                value={friendlyName}
                onChange={(e) => setFriendlyName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Envoi...</span>
                  </>
                ) : (
                  <span>Envoyer le code OTP</span>
                )}
              </button>
            </div>
          </form>
        ) : (
          /* Step 2: OTP Verification */
          <form onSubmit={handleVerifyOtp} className="p-6 space-y-4">
            <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 text-xs text-teal-800 flex items-start gap-2">
              <KeyRound className="h-4 w-4 shrink-0 text-teal-600 mt-0.5" />
              <span>
                Un code à 6 chiffres a été envoyé au <strong>{phoneNumber}</strong>.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Code de vérification (6 chiffres) *
              </label>
              <input
                type="text"
                maxLength={6}
                required
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                className="w-full text-center tracking-widest text-lg font-bold rounded-xl border border-slate-300 px-3 py-2.5 text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Modifier le numéro
              </button>
              <button
                type="submit"
                disabled={submitting || otpCode.length < 6}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 transition disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Validation...</span>
                  </>
                ) : (
                  <span>Valider et activer</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
